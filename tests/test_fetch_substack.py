"""Test dello script che aggiorna l'anteprima Substack. Nessuna richiesta di rete."""

import contextlib
import importlib.util
import io
import json
import os
import tempfile
import unittest
from datetime import date
from unittest import mock

SCRIPT = os.path.join(os.path.dirname(os.path.abspath(__file__)),
                      "..", ".github", "scripts", "fetch-substack.py")
spec = importlib.util.spec_from_file_location("fetch_substack", SCRIPT)
fs = importlib.util.module_from_spec(spec)
spec.loader.exec_module(fs)

OGGI = date(2026, 12, 31)


def post(data, slug="x"):
    return {"title": "T", "link": fs.BASE + "/p/" + slug, "date": data, "desc": ""}


class Feed(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.out = os.path.join(tmp.name, "substack.json")
        for p in (mock.patch.object(fs, "OUT", self.out),
                  mock.patch.object(fs, "oggi", lambda: OGGI)):
            p.start()
            self.addCleanup(p.stop)

    def scrivi(self, verificato, posts):
        with open(self.out, "w", encoding="utf-8") as f:
            json.dump({"verificato": verificato, "posts": posts}, f)

    def lancia(self, f, rss=None, terza=None):
        def fonte(voci):
            return mock.Mock(return_value=voci) if voci else mock.Mock(side_effect=OSError("403"))
        with mock.patch.object(fs, "da_rss", fonte(rss)), \
             mock.patch.object(fs, "da_api", fonte(None)), \
             mock.patch.object(fs, "da_rss2json", fonte(terza)), \
             contextlib.redirect_stdout(io.StringIO()):
            return f()

    def test_giro_a_vuoto_non_tocca_il_file(self):
        self.scrivi("2026-12-28", [post("26 dicembre 2026")])
        self.assertEqual(self.lancia(fs.main), 0)
        self.assertEqual(fs.leggi()["verificato"], "2026-12-28")

    def test_lettura_senza_novita_rinnova_solo_ogni_due_giorni(self):
        p = [post("26 dicembre 2026")]
        for prima, dopo in (("2026-12-30", "2026-12-30"), ("2026-12-29", "2026-12-31")):
            self.scrivi(prima, p)
            self.lancia(fs.main, terza=p)
            self.assertEqual(fs.leggi()["verificato"], dopo)

    def test_post_nuovo_scritto_subito(self):
        self.scrivi("2026-12-31", [post("26 dicembre 2026")])
        self.lancia(fs.main, terza=[post("31 dicembre 2026", "nuovo")])
        self.assertEqual(fs.leggi()["posts"][0]["date"], "31 dicembre 2026")

    def test_copia_vecchia_scartata_da_terzi_ma_non_da_substack(self):
        vecchio = [post("12 dicembre 2026")]
        self.scrivi("2026-12-28", [post("26 dicembre 2026")])
        self.lancia(fs.main, terza=vecchio)
        self.assertEqual(fs.leggi()["verificato"], "2026-12-28")
        self.lancia(fs.main, rss=vecchio)
        self.assertEqual(fs.leggi()["posts"], vecchio)

    def test_controllo(self):
        for verificato, data, esito in (
                ("2026-12-26", "26 dicembre 2026", 0),
                ("2026-12-25", "26 dicembre 2026", 1),   # non si legge da 6 giorni
                ("2026-12-31", "1 dicembre 2026", 0),
                ("2026-12-31", "30 novembre 2026", 1),   # fonte congelata
                ("", "26 dicembre 2026", 1)):
            self.scrivi(verificato, [post(data)])
            self.assertEqual(self.lancia(fs.controlla), esito, (verificato, data))
        os.remove(self.out)
        self.assertEqual(self.lancia(fs.controlla), 1)

    def test_link_solo_verso_la_newsletter(self):
        self.assertEqual(fs.url_sicuro(fs.BASE + "/p/a"), fs.BASE + "/p/a")
        for u in ("javascript:alert(1)", "https://evil.example/p/a",
                  fs.BASE + ".evil.example/p/a"):
            self.assertEqual(fs.url_sicuro(u), "")


if __name__ == "__main__":
    unittest.main()
