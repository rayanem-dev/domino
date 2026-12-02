# -*- coding: utf-8 -*-
"""Génère le kit vitrine de Domino dans kit/ (à lancer depuis la racine du dépôt) :
     NODE_PATH=$(npm root -g) python3 tools/kit/generer.py
Prérequis : captures (node tools/kit/captures.js), python-pptx, qrcode, Chromium (Playwright), polices Inter / Amiri / Noto Naskh Arabic."""
import html as H, json, os, shutil, subprocess, sys
from pathlib import Path
from PIL import Image
import qrcode
sys.path.insert(0, str(Path(__file__).parent))
from contenu import *

ROOT = Path(__file__).resolve().parents[2]
KIT = ROOT / "kit"; BUILD = Path(__file__).parent / "_build"
CAP = KIT / "captures"; LOGO = KIT / "logo"
for d in (KIT, BUILD, LOGO, KIT / "emails", KIT / "visuels", KIT / "manuels", KIT / "presentations", KIT / "flyers", KIT / "depliants"):
    d.mkdir(parents=True, exist_ok=True)
e = H.escape
GOLD, BROWN, DARK, CREAM = "#d3a24f", "#2a1b11", "#140c07", "#f1e6d0"

def uri(p): return "file://" + str(Path(p).resolve())
def cap(lang, n):
    """Capture en JPEG (qualité 86) pour les documents : PDF 3 fois plus légers. Les PNG d'origine restent dans kit/captures."""
    src = CAP / f"{lang}-{n}.png"; d = BUILD / "jpg"; d.mkdir(parents=True, exist_ok=True); out = d / f"{lang}-{n}.jpg"
    if not out.exists() or out.stat().st_mtime < src.stat().st_mtime: Image.open(src).convert("RGB").save(out, quality=86, optimize=True)
    return out
def ratio(p):
    w, h = Image.open(p).size; return h / w

# ───────────────────────── QR code et logos
def faire_logos():
    qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_Q, box_size=14, border=2)
    qr.add_data(URL); qr.make(fit=True)
    qr.make_image(fill_color="#2a1b11", back_color="#fffaf0").save(LOGO / "qr-domino.png")
    shutil.copy(ROOT / "icon-512.png", LOGO / "domino-icone-512.png")
    shutil.copy(ROOT / "icon-192.png", LOGO / "domino-icone-192.png")
    shutil.copy(ROOT / "icon-maskable-512.png", LOGO / "domino-icone-maskable-512.png")
    shutil.copy(ROOT / "assets" / "icone-domino.svg", LOGO / "domino-icone.svg")
    shutil.copy(ROOT / "assets" / "icone-domino-simple.svg", LOGO / "domino-icone-simple.svg")
faire_logos()
QR = uri(LOGO / "qr-domino.png"); ICON = uri(LOGO / "domino-icone-512.png")

# ───────────────────────── CSS commun
def base_css(lang):
    ar = lang == "ar"
    body = "'Noto Naskh Arabic','Amiri','DejaVu Sans',serif" if ar else "'Inter','DejaVu Sans',sans-serif"
    head = "'Noto Kufi Arabic','Amiri',serif" if ar else "'Inter',sans-serif"
    return f"""*{{box-sizing:border-box;margin:0;padding:0}}
body{{font-family:{body};color:{BROWN};line-height:{1.75 if ar else 1.5};-webkit-print-color-adjust:exact;print-color-adjust:exact}}
h1,h2,h3,.h{{font-family:{head};line-height:1.25}}
img{{display:block}} a{{color:inherit}}
.gold{{color:{GOLD}}} .badge{{display:inline-block;background:{GOLD};color:#2a1808;font-weight:700;border-radius:999px;padding:.25em .9em}}
"""

def page_html(lang, css, body, title="Domino"):
    return f'<!doctype html><html lang="{lang}" dir="{"rtl" if RTL[lang] else "ltr"}"><head><meta charset="utf-8"><title>{e(title)}</title><style>{base_css(lang)}{css}</style></head><body>{body}</body></html>'

def save(name, content):
    p = BUILD / name; p.write_text(content, encoding="utf-8"); return p

# ───────────────────────── MANUEL (A4)
def manuel(lang):
    t = T[lang]; ar = RTL[lang]
    css = f"""@page{{size:A4;margin:16mm 0 20mm;@bottom-center{{content:counter(page);font:9pt Inter;color:#8a7a5a}}}}
@page:first{{margin:0}}
.cover{{width:210mm;height:297mm;background:radial-gradient(circle at 70% 20%,#4a2f17,{DARK} 70%);color:{CREAM};padding:28mm 22mm;display:flex;flex-direction:column;justify-content:space-between;page-break-after:always}}
.cover img.ic{{width:46mm;border-radius:10mm}} .cover h1{{font-size:46pt;margin:10mm 0 3mm}} .cover .sub{{font-size:15pt;opacity:.9;max-width:130mm}}
.cover .bas{{display:flex;align-items:flex-end;justify-content:space-between;gap:10mm}} .cover .qr{{width:36mm;border-radius:3mm}}
.cover .meta{{font-size:10pt;opacity:.8}}
.wrap{{padding:0 20mm}} h2{{font-size:17pt;color:#4a2c12;margin:0 0 3mm;border-{'right' if ar else 'left'}:3mm solid {GOLD};padding-{'right' if ar else 'left'}:4mm}}
.sec{{break-inside:avoid;margin:0 0 9mm}} .sec p.lead{{font-weight:600;margin-bottom:2mm}} .sec ul{{padding-{'right' if ar else 'left'}:5mm;margin:0}} .sec li{{margin:1.2mm 0;font-size:10.5pt}}
.grid{{display:grid;grid-template-columns:1fr 70mm;gap:7mm;align-items:start}} figure img{{width:100%;border-radius:3mm;box-shadow:0 2mm 6mm #0004;border:.3mm solid #c9964a}}
.full figure{{margin-top:3mm}} .full figure img{{width:100%}}
.regles{{background:#fff6e4;border:.3mm solid #c9964a;border-radius:3mm;padding:5mm 6mm;margin:0 0 9mm;break-inside:avoid}} .regles h3{{margin-bottom:2mm;color:#4a2c12;font-size:13pt}}
.toc{{margin:0 0 9mm}} .toc ol{{padding-{'right' if ar else 'left'}:6mm}} .toc li{{margin:1mm 0}}
.foot{{margin-top:6mm;font-size:9pt;color:#8a7a5a;border-top:.3mm solid #d9c39a;padding-top:3mm}}"""
    cover = f"""<section class="cover"><div><img class="ic" src="{ICON}"><h1>{e(t['nom'])}</h1><div class="sub">{e(t['manuel_titre'])} — {e(t['manuel_sous'])}</div></div>
<div class="bas"><div class="meta"><div class="badge">{e(t['gratuit'])}</div><p style="margin-top:4mm">{URL_COURT}</p><p>{e(t['version'])} {VERSION} · JawlaDev</p><p>{MAIL}</p></div><img class="qr" src="{QR}"></div></section>"""
    toc = f"<div class='toc'><h2>{e(t['sommaire'])}</h2><ol>" + "".join(f"<li>{e(s[0])}</li>" for s in t["sections"]) + "</ol></div>"
    regles = f"<div class='regles'><h3>{e(t['regles_titre'])}</h3><ul>" + "".join(f"<li>{e(r)}</li>" for r in t["regles"]) + "</ul></div>"
    secs = ""
    for i, (titre, lead, img, pts) in enumerate(t["sections"], 1):
        ul = "<ul>" + "".join(f"<li>{e(p)}</li>" for p in pts) + "</ul>"
        txt = f"<h2>{i}. {e(titre)}</h2><p class='lead'>{e(lead)}</p>{ul}"
        if img:
            p = cap(lang, img); tall = ratio(p) > 1.1
            fig = f"<figure><img src='{uri(p)}'></figure>"
            secs += f"<div class='sec {'grid' if tall else 'full'}'>" + (f"<div>{txt}</div>{fig}" if tall else f"<div>{txt}</div>{fig}") + "</div>"
        else:
            secs += f"<div class='sec'>{txt}</div>"
        if i == 1: secs += regles
    foot = f"<div class='foot'>{e(t['contact'])} : {MAIL} · {VITRINE} — JawlaDev</div>"
    return page_html(lang, css, cover + f"<div class='wrap'>{toc}{secs}{foot}</div>", t["manuel_titre"] + " — Domino")

# ───────────────────────── FLYER A5 recto-verso
def premiere_phrase(s): return s.split(". ")[0].rstrip(".")
ICONES = ["🎲", "👥", "🪵", "🏆", "▶️", "🌍"]
def flyer(lang):
    t = T[lang]; ar = RTL[lang]
    css = f"""@page{{size:148mm 210mm;margin:0}} .p{{width:148mm;height:210mm;position:relative;overflow:hidden;page-break-after:always}}
.recto{{background:{DARK};color:{CREAM}}} .hero{{height:112mm;background:url('{uri(cap(lang,'02-table-seule'))}') center/cover}}
.hero::after{{content:'';position:absolute;left:0;right:0;top:50mm;height:64mm;background:linear-gradient(transparent,{DARK})}}
.titre{{position:absolute;top:84mm;left:0;right:0;padding:0 12mm}} .titre h1{{font-size:40pt;color:{GOLD};text-shadow:0 1mm 3mm #000}} .titre p{{font-size:14pt;margin-top:2mm;max-width:110mm}}
.bas{{position:absolute;bottom:0;left:0;right:0;padding:0 12mm 11mm;display:flex;align-items:center;gap:7mm;justify-content:space-between}}
.bas .qr{{width:34mm;border-radius:2.5mm}} .bas .txt{{font-size:11pt}} .bas .badge{{font-size:12pt;margin-bottom:3mm}} .bas .u{{font-weight:700;font-size:12.5pt;color:{GOLD}}}
.logo{{position:absolute;top:9mm;{'right' if ar else 'left'}:12mm;width:20mm;border-radius:4mm;z-index:2}}
.verso{{background:#f6efe0;padding:12mm}} .verso h2{{font-size:19pt;color:#4a2c12;margin-bottom:5mm}} .f{{display:grid;grid-template-columns:1fr 1fr;gap:4mm 5mm}}
.f div{{background:#fffaf0;border:.25mm solid #d9b97a;border-radius:2.5mm;padding:3mm 3.4mm;height:31mm}} .f b{{display:block;font-size:10.5pt;color:#4a2c12;margin-bottom:.8mm}} .f span{{font-size:8.6pt;line-height:1.35;display:block}}
.verso .bas2{{position:absolute;bottom:11mm;left:12mm;right:12mm;display:flex;align-items:center;gap:6mm;border-top:.3mm solid #c9964a;padding-top:5mm}} .bas2 img{{width:30mm;border-radius:2mm}} .bas2 p{{font-size:9.5pt}} .bas2 .u{{font-weight:700;font-size:12pt}}"""
    fonc = "".join(f"<div><b>{ICONES[i]} {e(a)}</b><span>{e(premiere_phrase(b))}.</span></div>" for i, (a, b) in enumerate(t["fonctions"]))
    recto = f"""<section class="p recto"><img class="logo" src="{ICON}"><div class="hero"></div><div class="titre"><h1>{e(t['nom'])}</h1><p>{e(t['accroche'])}</p></div>
<div class="bas"><div class="txt"><div class="badge">{e(t['gratuit'])}</div><p>{e(t['essai'])}</p><p class="u">{URL_COURT}</p></div><img class="qr" src="{QR}"></div></section>"""
    verso = f"""<section class="p verso"><h2>{e(t['nom'])} — {e(t['cta'])}</h2><div class="f">{fonc}</div>
<div class="bas2"><img src="{QR}"><div><p class="u">{URL_COURT}</p><p>{e(t['scan'])} · {e(t['gratuit'])}</p><p>{e(t['contact'])} : {MAIL}</p><p>{VITRINE} · <b>JawlaDev</b> · {e(t['version'])} {VERSION}</p></div></div></section>"""
    return page_html(lang, css, recto + verso, "Flyer A5 — Domino")

# ───────────────────────── DÉPLIANT A4 à 2 plis (3 volets)
def depliant(lang):
    t = T[lang]; ar = RTL[lang]
    css = f"""@page{{size:297mm 210mm;margin:0}} .page{{width:297mm;height:210mm;display:flex;page-break-after:always;direction:{'rtl' if ar else 'ltr'}}}
.v{{width:99mm;height:210mm;padding:11mm 9mm;position:relative;overflow:hidden}} .dark{{background:{DARK};color:{CREAM}}} .light{{background:#f6efe0}}
.v h2{{font-size:15pt;color:#4a2c12;margin-bottom:3mm}} .dark h2{{color:{GOLD}}} .v p,.v li{{font-size:9.5pt}} .v ul{{padding-{'right' if ar else 'left'}:5mm}} .v li{{margin:1.6mm 0}}
.fi{{margin-bottom:4mm}} .fi b{{display:block;font-size:11pt;color:#4a2c12}} .fi span{{font-size:9.2pt;display:block}}
.shot{{width:100%;border-radius:2.5mm;border:.3mm solid #c9964a;box-shadow:0 1.5mm 4mm #0003;margin-top:2mm}}
.cov h1{{font-size:38pt;color:{GOLD};margin:6mm 0 2mm}} .cov p.a{{font-size:13pt}} .cov .ic{{width:26mm;border-radius:5mm}} .cov .hero{{height:78mm;background:url('{uri(cap(lang,'02-table-seule'))}') center/cover;border-radius:3mm;margin-top:6mm;border:.3mm solid #c9964a}}
.back .qr{{width:44mm;border-radius:3mm;margin:5mm 0}} .back p{{margin:1.5mm 0}} .big{{font-size:13pt;font-weight:700;color:{GOLD}}}"""
    f = t["fonctions"]
    def fi(i): return f"<div class='fi'><b>{ICONES[i]} {e(f[i][0])}</b><span>{e(f[i][1])}</span></div>"
    flap = f"<div class='v light'><h2>{e(t['regles_titre'])}</h2><ul>" + "".join(f"<li>{e(r)}</li>" for r in t["regles"]) + f"</ul><img class='shot' src='{uri(cap(lang,'03-equipes'))}' style='height:70mm;object-fit:cover;object-position:top'></div>"
    back = f"<div class='v dark back'><h2>{e(t['nom'])} — {e(t['cta'])}</h2><p>{e(t['essai'])}</p><img class='qr' src='{QR}'><p class='big'>{URL_COURT}</p><p>{e(t['gratuit'])}</p><p style='margin-top:6mm'>{e(t['contact'])} : {MAIL}</p><p>{VITRINE}</p><p style='margin-top:8mm'><b class='gold'>JawlaDev</b> · {e(t['version'])} {VERSION}</p></div>"
    front = f"<div class='v dark cov'><img class='ic' src='{ICON}'><h1>{e(t['nom'])}</h1><p class='a'>{e(t['accroche'])}</p><div class='hero'></div><p style='margin-top:6mm'><span class='badge'>{e(t['gratuit'])}</span></p><p style='margin-top:3mm'>{URL_COURT}</p></div>"
    inside = "".join(f"<div class='v light'><h2>{e(t['nom'])}</h2>{fi(2*k)}{fi(2*k+1)}<img class='shot' src='{uri(cap(lang, ['01-accueil','05-classement','06-replay'][k]))}' style='height:{58 if k==0 else 58}mm;object-fit:cover;object-position:top'></div>" for k in range(3))
    return page_html(lang, css, f"<section class='page'>{flap}{back}{front}</section><section class='page'>{inside}</section>", "Dépliant A4 — Domino")

# ───────────────────────── VISUELS réseaux sociaux
def visuel(lang, fmt):
    v = VISUEL[lang]; ar = RTL[lang]
    W, Hh = {"carre": (1080, 1080), "story": (1080, 1920), "paysage": (1200, 630)}[fmt]
    img = uri(cap(lang, "02-table-seule"))
    if fmt == "paysage":
        css = f"""body{{width:{W}px;height:{Hh}px;background:radial-gradient(circle at 80% 30%,#4a2f17,{DARK} 70%);color:{CREAM};position:relative;overflow:hidden}}
.t{{position:absolute;top:70px;{'right' if ar else 'left'}:70px;width:560px}} .t img{{width:110px;border-radius:24px}} .t h1{{font-size:84px;color:{GOLD};margin:18px 0 6px}} .t p{{font-size:30px}} .t .b{{margin-top:26px;font-size:26px}}
.s{{position:absolute;top:65px;{'left' if ar else 'right'}:60px;width:500px;height:500px;background:url('{img}') center/cover;border-radius:26px;border:3px solid {GOLD};box-shadow:0 10px 40px #000a}}
.q{{position:absolute;bottom:34px;{'right' if ar else 'left'}:70px;display:flex;align-items:center;gap:18px;font-size:24px}} .q img{{width:104px;border-radius:10px}}"""
        body = f"<div class='t'><img src='{ICON}'><h1>{e(v['titre'])}</h1><p>{e(v['ligne1'])}</p><p style='opacity:.85;font-size:25px;margin-top:6px'>{e(v['ligne2'])}</p><p class='b'><span class='badge'>{e(v['badge'])}</span></p></div><div class='s'></div><div class='q'><img src='{QR}'><div><b class='gold'>{URL_COURT}</b><br>JawlaDev</div></div>"
    else:
        story = fmt == "story"; sh = 820 if story else 360
        css = f"""body{{width:{W}px;height:{Hh}px;background:radial-gradient(circle at 70% 15%,#4a2f17,{DARK} 72%);color:{CREAM};position:relative;overflow:hidden;text-align:center}}
.top{{padding-top:{120 if story else 60}px}} .top img{{width:{150 if story else 110}px;border-radius:30px;margin:0 auto}} h1{{font-size:{130 if story else 96}px;color:{GOLD};margin:20px 0 6px}} .l1{{font-size:{46 if story else 38}px;font-weight:600}} .l2{{font-size:{34 if story else 28}px;opacity:.85;margin-top:8px}}
.s{{margin:{50 if story else 22}px auto 0;width:{820 if story else 560}px;height:{sh}px;background:url('{img}') center/cover;border-radius:30px;border:3px solid {GOLD};box-shadow:0 14px 50px #000a}}
.cta{{position:absolute;left:0;right:0;bottom:{150 if story else 56}px;display:flex;justify-content:center;align-items:center;gap:30px}} .cta img{{width:{170 if story else 120}px;border-radius:14px}} .btn{{background:{GOLD};color:#2a1808;font-weight:800;font-size:{44 if story else 34}px;border-radius:999px;padding:18px 44px}} .u{{font-size:{34 if story else 26}px;margin-top:12px}}"""
        body = f"<div class='top'><img src='{ICON}'><h1>{e(v['titre'])}</h1><p class='l1'>{e(v['ligne1'])}</p><p class='l2'>{e(v['ligne2'])}</p></div><div class='s'></div><div class='cta'><img src='{QR}'><div><div class='btn'>{e(v['bouton'])}</div><p class='u gold'>{URL_COURT}</p><p style='font-size:{26 if story else 22}px;opacity:.8'>{e(v['badge'])} · JawlaDev</p></div></div>"
    return page_html(lang, css, body, "Visuel — Domino"), W, Hh

# ───────────────────────── E-MAILS HTML
def email(lang, kind):
    t = T[lang]; ar = RTL[lang]; sujet, salut, intro, pts, essai, cta = t["emails"][kind]
    d = "rtl" if ar else "ltr"; al = "right" if ar else "left"
    ff = "'Noto Naskh Arabic',Arial,sans-serif" if ar else "Inter,Arial,Helvetica,sans-serif"
    if kind == "court":
        corps = f"<p style='margin:0 0 12px'>{e(intro[0])}<a href='{URL}' style='color:#8a5a1a;font-weight:700'>{URL}</a></p><p style='margin:0'>— JawlaDev</p>"
        btn = ""
    else:
        lis = "".join(f"<li style='margin:6px 0'>{e(p)}</li>" for p in pts)
        corps = f"<p style='margin:0 0 14px'>{e(salut)}</p>" + "".join(f"<p style='margin:0 0 14px'>{e(p)}</p>" for p in intro) + f"<ul style='margin:0 0 14px;padding-{al}:22px'>{lis}</ul><p style='margin:0 0 18px'>{e(essai)}</p>"
        btn = f"<table role='presentation' cellspacing='0' cellpadding='0' style='margin:0 0 20px'><tr><td style='background:{GOLD};border-radius:999px'><a href='{URL}' style='display:inline-block;padding:13px 30px;color:#2a1808;font-weight:800;font-size:16px;text-decoration:none'>{e(cta)}</a></td></tr></table>"
    sig = f"<p style='margin:0'>{e(t['cordialement'])}</p><p style='margin:4px 0 0'><b>JawlaDev</b></p><p style='margin:2px 0 0;font-size:14px'>{e(t['ps'])}<a href='mailto:{MAIL}' style='color:#8a5a1a'>{MAIL}</a> · <a href='{VITRINE}' style='color:#8a5a1a'>{VITRINE}</a></p>" if kind != "court" else ""
    return f"""<!doctype html>
<html lang="{lang}" dir="{d}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{e(sujet)}</title></head>
<!-- Objet / Subject / الموضوع : {e(sujet)} -->
<body style="margin:0;background:#efe6d2;font-family:{ff};color:#2a1b11">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#efe6d2"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background:#fffaf0;border-radius:14px;overflow:hidden;border:1px solid #d9b97a" dir="{d}">
<tr><td style="background:#140c07;padding:18px 26px;text-align:{al}"><img src="{URL}icon-192.png" width="52" height="52" alt="Domino" style="vertical-align:middle;border-radius:12px;border:0"> <span style="color:{GOLD};font-size:26px;font-weight:800;vertical-align:middle;margin:0 10px">{e(t['nom'])}</span> <span style="color:#f1e6d0;font-size:14px;vertical-align:middle">{e(t['gratuit'])}</span></td></tr>
<tr><td style="padding:26px;font-size:16px;line-height:{1.8 if ar else 1.6};text-align:{al}">{corps}{btn}{sig}</td></tr>
<tr><td style="background:#f1e6d0;padding:12px 26px;font-size:12px;color:#6f5a3f;text-align:{al}">{URL_COURT} · JawlaDev · {e(t['version'])} {VERSION}</td></tr>
</table></td></tr></table></body></html>
"""

# ───────────────────────── Travaux de rendu
jobs = []
for lang in LANGS:
    p = save(f"manuel-{lang}.html", manuel(lang)); jobs.append({"html": str(p), "pdf": str(KIT / "manuels" / f"Domino-manuel-{lang}.pdf"), "width": "210mm", "height": "297mm"})
    p = save(f"flyer-{lang}.html", flyer(lang)); jobs.append({"html": str(p), "pdf": str(KIT / "flyers" / f"Domino-flyer-A5-recto-verso-{lang}.pdf"), "width": "148mm", "height": "210mm"})
    p = save(f"depliant-{lang}.html", depliant(lang)); jobs.append({"html": str(p), "pdf": str(KIT / "depliants" / f"Domino-depliant-A4-2-plis-{lang}.pdf"), "width": "297mm", "height": "210mm"})
    for fmt in ("carre", "story", "paysage"):
        h, W, Hh = visuel(lang, fmt); p = save(f"visuel-{fmt}-{lang}.html", h)
        jobs.append({"html": str(p), "png": str(KIT / "visuels" / f"Domino-visuel-{fmt}-{lang}.png"), "w": W, "h": Hh, "scale": 1})
    for kind, nom in (("premier", "01-premier-contact"), ("direction", "02-direction"), ("relance", "03-relance"), ("court", "04-message-court")):
        (KIT / "emails" / f"Domino-email-{nom}-{lang}.html").write_text(email(lang, kind), encoding="utf-8")
(BUILD / "travaux.json").write_text(json.dumps(jobs), encoding="utf-8")
subprocess.run(["node", str(Path(__file__).parent / "rendu.js"), str(BUILD / "travaux.json")], check=True)

# ───────────────────────── Logo horizontal (PNG, fond transparent)
for lang in LANGS:
    t = T[lang]
    css = f"body{{width:1100px;height:360px;background:transparent;display:flex;align-items:center;gap:40px;padding:30px;color:#2a1b11;direction:{'rtl' if RTL[lang] else 'ltr'}}} img{{width:300px;border-radius:64px}} .n{{font-size:170px;font-weight:800;color:#4a2c12;line-height:1}} .s{{font-size:42px;color:#8a5a1a;margin-top:6px}}"
    body = f"<img src='{ICON}'><div><div class='n h'>{e(t['nom'])}</div><div class='s'>{e(t['accroche'])}</div></div>"
    p = save(f"logo-{lang}.html", page_html(lang, css, body))
    (BUILD / f"logo-{lang}.json").write_text(json.dumps([{"html": str(p), "png": str(LOGO / f"domino-logo-horizontal-{lang}.png"), "w": 1100, "h": 360, "scale": 1}]))
    subprocess.run(["node", str(Path(__file__).parent / "rendu.js"), str(BUILD / f"logo-{lang}.json")], check=True)

# ───────────────────────── Texte de fiche (vitrine)
LAB = {"fr": ("Accroche", "Description courte", "Les 6 thèmes de fonctions", "Appel à l'action"),
       "en": ("Tagline", "Short description", "The 6 feature themes", "Call to action"),
       "ar": ("العبارة التعريفية", "وصف قصير", "المحاور الستة للميزات", "دعوة إلى الفعل")}
def fiche():
    out = [f"# Domino — texte de fiche pour la vitrine ({URL})\n", f"Version {VERSION} · **Gratuit** · Contact : {MAIL} et le formulaire de la vitrine {VITRINE} · JawlaDev\n"]
    for lang in LANGS:
        t = T[lang]; l = LAB[lang]; out.append(f"\n## {NOMS[lang]}\n")
        out.append(f"**{l[0]}** : {t['accroche']}\n\n**{l[1]}** : {t['pitch']}\n\n**{l[2]}**\n")
        for i, (a, b) in enumerate(t["fonctions"], 1): out.append(f"{i}. **{a}** — {b}")
        out.append(f"\n**{l[3]}** : {t['cta']} → {URL}\n\n**{t['gratuit']}** — {t['essai']}\n")
    (KIT / "fiche-vitrine.md").write_text("\n".join(out), encoding="utf-8")
fiche()
import pptx_gen
for lang in LANGS: print("✓", pptx_gen.construire(lang))
print("kit généré")
