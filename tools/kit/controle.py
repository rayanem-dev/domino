# -*- coding: utf-8 -*-
"""Contrôle du kit par EXTRACTION DE TEXTE (pdftotext, python-pptx, HTML, Markdown). Échoue (code 1) à la moindre violation :
aucun téléphone, WhatsApp, gmail, github.io ; seule adresse e-mail = domino@jawladev.com ; seules adresses web = domino.jawladev.com / jawladev.com ;
signature « JawlaDev » dans chaque document ; mention « gratuit ». Usage : python3 tools/kit/controle.py"""
import re, subprocess, sys, html
from pathlib import Path
from pptx import Presentation

KIT = Path(__file__).resolve().parents[2] / "kit"
def texte_pdf(p): return subprocess.run(["pdftotext", "-layout", str(p), "-"], capture_output=True, text=True).stdout
def texte_pptx(p):
    out = []
    for s in Presentation(str(p)).slides:
        for sh in s.shapes:
            if sh.has_text_frame: out.append(sh.text_frame.text)
    return "\n".join(out)
def texte_html(p):
    h = Path(p).read_text(encoding="utf-8"); h = re.sub(r"<(script|style)[\s\S]*?</\1>", " ", h)
    attrs = " ".join(re.findall(r'(?:href|src)="([^"]*)"', h)); return html.unescape(re.sub(r"<[^>]+>", " ", h)) + " " + attrs + " " + " ".join(re.findall(r"<!--(.*?)-->", h))
def texte_md(p): return Path(p).read_text(encoding="utf-8")

docs = []
for f in sorted(KIT.rglob("*")):
    if f.suffix == ".pdf": docs.append((f, texte_pdf(f)))
    elif f.suffix == ".pptx": docs.append((f, texte_pptx(f)))
    elif f.suffix == ".html": docs.append((f, texte_html(f)))
    elif f.suffix == ".md": docs.append((f, texte_md(f)))
erreurs = []; NB = 0
INTERDITS = [("WhatsApp", r"whats\s*app|wa\.me|\bwhatsapp"), ("gmail", r"gmail"), ("github.io", r"github\.io|raw\.githubusercontent"),
             ("nom réel du propriétaire", r"rayane\s*(redha)?\s*madani|rayanem|madani"), ("numéro 0670…", r"0670\s?77")]
TEL = re.compile(r"(?<![\d.])(?:\+|00)?\d(?:[\s.\-]?\d){8,}(?![\d])")
for f, t in docs:
    NB += 1; rel = f.relative_to(KIT)
    t = re.sub(r"[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]", "", t)   # marques invisibles de direction (PDF arabes)
    for nom, rx in INTERDITS:
        if re.search(rx, t, re.I): erreurs.append(f"{rel} : « {nom} » trouvé")
    for m in TEL.findall(t):
        if not re.fullmatch(r"\d{4}\.\d{2}\.\d{2}\.\d+", m.strip()): erreurs.append(f"{rel} : numéro de téléphone possible : {m!r}")
    for mail in set(re.findall(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+", t)):
        if mail.lower() != "domino@jawladev.com": erreurs.append(f"{rel} : adresse e-mail non autorisée {mail}")
    for url in set(re.findall(r"https?://[^\s\"'<>)»]+", t)):
        host = re.sub(r"^https?://", "", url).split("/")[0].lower()
        if host not in ("domino.jawladev.com", "jawladev.com"): erreurs.append(f"{rel} : adresse web non autorisée {url}")
    if "pdf" in f.suffix or f.suffix in (".pptx", ".html") or f.name == "fiche-vitrine.md":
        if "jawladev" not in t.lower(): erreurs.append(f"{rel} : signature JawlaDev absente")
    if f.suffix in (".pdf", ".pptx") and not re.search(r"gratuit|free|مجان", t, re.I): erreurs.append(f"{rel} : mention « gratuit » absente")
    if len(t.strip()) < 40: erreurs.append(f"{rel} : texte vide ou illisible")
print(f"{NB} documents contrôlés (PDF, PowerPoint, e-mails HTML, fiche)")
if erreurs:
    print(f"{len(erreurs)} violation(s) :"); [print("  ✗", e) for e in erreurs]; sys.exit(1)
print("✓ aucun téléphone, aucun WhatsApp, aucun gmail, aucun github.io ; seule adresse : domino@jawladev.com ; signature JawlaDev et mention « gratuit » partout")
