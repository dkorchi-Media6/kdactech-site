#!/usr/bin/env python3
"""Fil d'infos de l'accueil : contrôle assets/data/infos.json avant publication.

Règles : 5 à 10 brèves rédigées par KDAC TECH (jamais un titre de presse recopié),
lien vers l'annonce officielle de l'entreprise ou de l'institution, moins de 21 jours.
Usage : python3 outils/infos.py [--dater]   (--dater inscrit l'heure de mise à jour)
"""
import json, sys
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import urlsplit

F = Path(__file__).resolve().parent.parent / "assets" / "data" / "infos.json"
d = json.loads(F.read_text(encoding="utf-8"))
now = datetime.now(timezone.utc)
if "--dater" in sys.argv:
    d["maj"] = now.strftime("%Y-%m-%dT%H:%MZ")
err = []
infos = d["infos"]
if not 5 <= len(infos) <= 10:
    err.append(f"{len(infos)} brèves au lieu de 5 à 10")
for n, i in enumerate(infos, 1):
    if set(i) != {"titre", "url", "source", "date"}:
        err.append(f"{n} : champs attendus titre, url, source, date")
        continue
    if not 20 <= len(i["titre"]) <= 110 or "<" in i["titre"]:
        err.append(f"{n} : titre de 20 à 110 caractères, sans balise")
    if urlsplit(i["url"]).scheme != "https" or not urlsplit(i["url"]).hostname:
        err.append(f"{n} : lien https obligatoire")
    jour = datetime.strptime(i["date"], "%Y-%m-%d").replace(tzinfo=timezone.utc)
    if not now - timedelta(days=21) <= jour <= now:
        err.append(f"{n} : date de plus de 21 jours ou future")
if len({i.get("url") for i in infos}) != len(infos):
    err.append("lien en double")
if err:
    sys.exit("REFUSÉ\n" + "\n".join(err))
infos.sort(key=lambda i: i["date"], reverse=True)
F.write_text(json.dumps(d, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
print(f"OK : {len(infos)} brèves, mise à jour {d['maj']}")
