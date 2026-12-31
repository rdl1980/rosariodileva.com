#!/usr/bin/env python3
"""Scarica il feed Substack e lo riduce al minimo che serve alla home.

Gira in CI, non nel browser: il sito legge il JSON risultante dal proprio
dominio, senza proxy di terze parti. Tutto quello che finisce nel JSON e' testo
gia' ripulito, cosi' la pagina non deve interpretare markup che non controlla.

Uso:
    python .github/scripts/fetch-substack.py              # aggiorna il JSON
    python .github/scripts/fetch-substack.py --controlla  # esce con 1 se e' vecchio

Il campo "verificato" del JSON e' il giorno dell'ultima lettura riuscita. Serve a
distinguere "nessun post nuovo" da "non riesco piu' a leggere Substack".
"""

import html
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from datetime import date, datetime, timezone

BASE = "https://rosariodileva.substack.com"
FEED = BASE + "/feed"
# Substack risponde 403 agli IP dei runner se la richiesta non somiglia a un
# browser: servono User-Agent e Accept credibili, e qualche tentativo.
API = BASE + "/api/v1/archive?sort=new&limit=%d"
# Quando Substack rifiuta anche l'archivio, passiamo da rss2json, che scarica il
# feed dai suoi server. Gira solo qui in CI: il browser non lo vede mai, quello
# che restituisce viene spogliato a testo puro e i link fuori da BASE scartati.
RSS2JSON = "https://api.rss2json.com/v1/api.json?rss_url=" + urllib.parse.quote(FEED, safe="")
OUT = os.path.join("assets", "substack.json")
QUANTI = 3
MAX_DESC = 140
TENTATIVI = 4
# "verificato" si riscrive al massimo ogni RINNOVO giorni, per non fare un commit
# a ogni giro. L'allarme scatta quindi dopo 3-5 giorni reali senza letture.
RINNOVO = 2
MAX_GIORNI_LETTURA = 5
# Una fonte che risponde ma resta congelata si riconosce solo dall'eta' dei post.
MAX_GIORNI_POST = 30

HEADERS = {
    "User-Agent": ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
                   "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"),
    "Accept": "application/rss+xml, application/xml, text/xml, application/json;q=0.9, */*;q=0.8",
    "Accept-Language": "it-IT,it;q=0.9,en;q=0.8",
    "Cache-Control": "no-cache",
}

MESI = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno",
        "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"]


def testo(node):
    return (node.text or "").strip() if node is not None else ""


def spoglia(markup):
    """Via i tag, via le entita', via gli spazi doppi. Resta testo puro."""
    senza_tag = re.sub(r"<[^>]+>", " ", markup or "")
    return re.sub(r"\s+", " ", html.unescape(senza_tag)).strip()


def data_italiana(pub_date):
    for fmt in ("%a, %d %b %Y %H:%M:%S %z", "%a, %d %b %Y %H:%M:%S %Z"):
        try:
            d = datetime.strptime(pub_date.strip(), fmt)
            return "%d %s %d" % (d.day, MESI[d.month - 1], d.year)
        except ValueError:
            continue
    return ""


def url_sicuro(link):
    """Solo link alla newsletter: una fonte terza non puo' mandarci altrove."""
    return link if link.startswith(BASE + "/") else ""


def giorno(data):
    """'26 dicembre 2026' -> date, oppure None."""
    try:
        g, m, a = data.split()
        return date(int(a), MESI.index(m) + 1, int(g))
    except (ValueError, AttributeError):
        return None


def piu_recente(voci):
    return max((d for d in (giorno(v.get("date")) for v in voci) if d), default=None)


def oggi():
    return datetime.now(timezone.utc).date()


def leggi():
    try:
        with open(OUT, encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return {}


def verificato(dati):
    try:
        return date.fromisoformat(dati.get("verificato") or "")
    except ValueError:
        return None


def scarica(url):
    """Un GET con qualche tentativo: i 403 di Substack sono spesso transitori."""
    ultimo = None
    for n in range(TENTATIVI):
        try:
            req = urllib.request.Request(url, headers=HEADERS)
            with urllib.request.urlopen(req, timeout=30) as r:
                return r.read()
        except Exception as e:
            ultimo = e
            print("  tentativo %d fallito: %s" % (n + 1, e))
            time.sleep(3 * (n + 1))
    raise ultimo


def taglia(desc):
    return desc[:MAX_DESC].rstrip() + "…" if len(desc) > MAX_DESC else desc


def da_rss():
    root = ET.fromstring(scarica(FEED))
    voci = []
    for item in root.iter("item"):
        link = url_sicuro(testo(item.find("link")))
        if not link:
            continue
        voci.append({
            "title": spoglia(testo(item.find("title"))),
            "link": link,
            "date": data_italiana(testo(item.find("pubDate"))),
            "desc": taglia(spoglia(testo(item.find("description")))),
        })
        if len(voci) == QUANTI:
            break
    return voci


def da_api():
    """Rete di scorta: l'archivio pubblico, che a volte passa quando l'RSS no."""
    dati = json.loads(scarica(API % QUANTI).decode("utf-8"))
    voci = []
    for p in dati:
        link = url_sicuro(p.get("canonical_url") or "")
        if not link:
            continue
        d = ""
        stamp = (p.get("post_date") or "")[:10]
        if len(stamp) == 10:
            a, m, g = stamp.split("-")
            d = "%d %s %s" % (int(g), MESI[int(m) - 1], a)
        voci.append({
            "title": spoglia(p.get("title") or ""),
            "link": link,
            "date": d,
            "desc": taglia(spoglia(p.get("subtitle") or p.get("description") or "")),
        })
    return voci


def da_rss2json():
    """Il feed convertito in JSON da rss2json, scaricato dai loro server."""
    dati = json.loads(scarica(RSS2JSON).decode("utf-8"))
    if dati.get("status") != "ok":
        raise ValueError("rss2json: %s" % dati.get("message", "risposta non valida"))
    voci = []
    for p in dati.get("items", []):
        link = url_sicuro(p.get("link") or "")
        if not link:
            continue
        d = ""
        stamp = (p.get("pubDate") or "")[:10]
        if len(stamp) == 10:
            a, m, g = stamp.split("-")
            d = "%d %s %s" % (int(g), MESI[int(m) - 1], a)
        voci.append({
            "title": spoglia(p.get("title") or ""),
            "link": link,
            "date": d,
            "desc": taglia(spoglia(p.get("description") or "")),
        })
        if len(voci) == QUANTI:
            break
    return voci


def controlla():
    """Rosso se il JSON e' vecchio: GitHub avvisa per email, il verde no."""
    dati = leggi()
    problemi = []
    letto = verificato(dati)
    if letto is None or (oggi() - letto).days > MAX_GIORNI_LETTURA:
        problemi.append("ultima lettura riuscita di Substack: %s (limite %d giorni)"
                        % (letto or "mai", MAX_GIORNI_LETTURA))
    ultimo = piu_recente(dati.get("posts") or [])
    if ultimo is None or (oggi() - ultimo).days > MAX_GIORNI_POST:
        problemi.append("ultimo post in home: %s (limite %d giorni). Se non ne hai "
                        "pubblicati altri e' normale, altrimenti la fonte e' ferma"
                        % (ultimo or "nessuno", MAX_GIORNI_POST))
    for p in problemi:
        print("::error title=Feed Substack vecchio::" + p)
    if problemi:
        print("Per aggiornarlo a mano, da un computer di casa, poi commit e push:")
        print("    python .github/scripts/fetch-substack.py")
        return 1
    print("Feed a posto: letto il %s, ultimo post del %s." % (letto, ultimo))
    return 0


def main():
    attuale = leggi()
    ultimo = piu_recente(attuale.get("posts") or [])
    voci = []
    for nome, fonte, terza in (("RSS", da_rss, False), ("archivio", da_api, False),
                               ("rss2json", da_rss2json, True)):
        try:
            print("Provo il feed via %s..." % nome)
            trovate = fonte()
        except Exception as e:
            print("  %s non disponibile: %s" % (nome, e))
            continue
        if not trovate:
            print("  %s non ha restituito post" % nome)
            continue
        # Un intermediario puo' servire una copia vecchia: non torniamo indietro.
        recente = piu_recente(trovate)
        if terza and ultimo and (recente is None or recente < ultimo):
            print("  %s ha una copia vecchia (%s), la scarto" % (nome, recente))
            continue
        voci = trovate
        break

    if not voci:
        # Un giro a vuoto capita spesso e non e' un guaio: decide --controlla,
        # che diventa rosso solo quando i giri a vuoto durano da giorni.
        print("::warning::Nessuna fonte Substack raggiungibile, anteprima non aggiornata")
        return 0

    letto = verificato(attuale)
    if voci == attuale.get("posts") and letto and (oggi() - letto).days < RINNOVO:
        print("Nessun post nuovo, %s resta com'e'." % OUT)
        return 0

    os.makedirs("assets", exist_ok=True)
    with open(OUT, "w", encoding="utf-8", newline="\n") as f:
        json.dump({"verificato": oggi().isoformat(), "posts": voci},
                  f, ensure_ascii=False, indent=2)
        f.write("\n")
    print("Scritti %d post in %s" % (len(voci), OUT))
    return 0


if __name__ == "__main__":
    sys.exit(controlla() if "--controlla" in sys.argv[1:] else main())
