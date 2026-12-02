# -*- coding: utf-8 -*-
"""Présentations PowerPoint de Domino (fr / en / ar ; l'arabe de droite à gauche). Appelé par generer.py."""
from pathlib import Path
from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.oxml.ns import qn
from lxml import etree
from PIL import Image
from contenu import *

ROOT = Path(__file__).resolve().parents[2]; KIT = ROOT / "kit"; CAP = KIT / "captures"; LOGO = KIT / "logo"
GOLD = RGBColor(0xD3, 0xA2, 0x4F); CREAM = RGBColor(0xF1, 0xE6, 0xD0); DARK = RGBColor(0x14, 0x0C, 0x07); PANEL = RGBColor(0x2A, 0x1B, 0x11)
W, H = Inches(13.333), Inches(7.5)

def police(run, lang, taille, gras=False, couleur=CREAM):
    f = run.font; f.size = Pt(taille); f.bold = gras; f.color.rgb = couleur
    f.name = "Arial" if lang == "ar" else "Inter"
    rPr = run._r.get_or_add_rPr()
    if lang == "ar":
        rPr.set("lang", "ar-SA")
        for tag in ("a:cs",):
            el = rPr.find(qn(tag))
            if el is None: el = etree.SubElement(rPr, qn(tag))
            el.set("typeface", "Arial")

def texte(slide, lang, x, y, w, h, paras, ancre=MSO_ANCHOR.TOP):
    """paras : liste de (texte, taille, gras, couleur, puce)"""
    tb = slide.shapes.add_textbox(x, y, w, h); tf = tb.text_frame; tf.word_wrap = True; tf.vertical_anchor = ancre
    for i, (txt, taille, gras, coul, puce) in enumerate(paras):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        r = p.add_run(); r.text = (("• " if puce else "") + txt); police(r, lang, taille, gras, coul)
        p.alignment = PP_ALIGN.RIGHT if lang == "ar" else PP_ALIGN.LEFT
        if lang == "ar": p._p.get_or_add_pPr().set("rtl", "1")
        p.space_after = Pt(8)
    return tb

def jpeg(path):
    d = Path(__file__).parent / "_build" / "jpg"; d.mkdir(parents=True, exist_ok=True)
    out = d / (Path(path).stem + ".jpg"); Image.open(path).convert("RGB").save(out, quality=84, optimize=True); return out

def image_dans(slide, path, x, y, w, h, bord=True):
    path = jpeg(path); iw, ih = Image.open(path).size; r = min(w / iw, h / ih); pw, ph = int(iw * r), int(ih * r)
    px, py = x + int((w - pw) / 2), y + int((h - ph) / 2)
    pic = slide.shapes.add_picture(str(path), px, py, pw, ph)
    if bord: pic.line.color.rgb = GOLD; pic.line.width = Pt(1.5)
    return pic

def diapo(prs, lang):
    s = prs.slides.add_slide(prs.slide_layouts[6]); s.background.fill.solid(); s.background.fill.fore_color.rgb = DARK
    return s

def pied(s, lang, t, n):
    texte(s, lang, Inches(0.6), Inches(7.02), Inches(12.1), Inches(0.35), [(f"{t['nom']} · {URL_COURT} · JawlaDev · {t['version']} {VERSION}   {n}", 10, False, RGBColor(0x9A, 0x8A, 0x6A), False)])

def construire(lang):
    t = T[lang]; ar = RTL[lang]
    prs = Presentation(); prs.slide_width, prs.slide_height = W, H
    gx = Inches(0.7); tw = Inches(5.9); iw = Inches(5.9)             # colonne texte / image
    xt, xi = (Inches(6.75), Inches(0.7)) if ar else (gx, Inches(6.75))
    n = 0
    # 1. titre
    s = diapo(prs, lang); n += 1
    s.shapes.add_picture(str(LOGO / "domino-icone-512.png"), Inches(11.2) if ar else Inches(0.7), Inches(0.7), Inches(1.5), Inches(1.5))
    tx = Inches(4.25) if ar else Inches(0.7)          # l'arabe : texte à droite, QR code à gauche
    texte(s, lang, tx, Inches(2.4), Inches(8.4), Inches(1.4), [(t["nom"], 66, True, GOLD, False)])
    texte(s, lang, tx, Inches(3.8), Inches(8.4), Inches(1.6), [(t["accroche"], 28, False, CREAM, False), (t["gratuit"] + " · " + URL_COURT, 20, True, GOLD, False)])
    qr = s.shapes.add_picture(str(LOGO / "qr-domino.png"), Inches(0.7) if ar else Inches(10.4), Inches(4.3), Inches(2.3), Inches(2.3))
    texte(s, lang, Inches(0.7) if ar else Inches(10.0), Inches(6.6), Inches(3.1), Inches(0.4), [(t["scan"], 14, False, CREAM, False)])
    # 2. idée
    s = diapo(prs, lang); n += 1
    texte(s, lang, gx, Inches(0.7), Inches(11.9), Inches(1.0), [(t["regles_titre"], 34, True, GOLD, False)])
    texte(s, lang, gx, Inches(1.9), Inches(11.9), Inches(4.8), [(r, 22, False, CREAM, True) for r in t["regles"]])
    pied(s, lang, t, n)
    # 3-8. les 6 thèmes de fonctions, chacun avec une capture
    images = ["01-accueil", "03-equipes", "02-table", "05-classement", "06-replay", "04-championnat"]
    for k, (titre, desc) in enumerate(t["fonctions"]):
        s = diapo(prs, lang); n += 1
        texte(s, lang, xt, Inches(0.9), tw, Inches(1.2), [(titre, 34, True, GOLD, False)])
        texte(s, lang, xt, Inches(2.2), tw, Inches(3.6), [(desc, 22, False, CREAM, False)])
        image_dans(s, CAP / f"{lang}-{images[k]}.png", xi, Inches(0.6), iw, Inches(6.2))
        pied(s, lang, t, n)
    # 9. tout en un coup d'œil
    s = diapo(prs, lang); n += 1
    texte(s, lang, gx, Inches(0.6), Inches(11.9), Inches(1.0), [(t["manuel_sous"], 28, True, GOLD, False)])
    cols = 3; cw = Inches(3.8)
    for i, (titre, desc) in enumerate(t["fonctions"]):
        c, r = i % cols, i // cols
        x = (Inches(0.7) + (cols - 1 - c) * (cw + Inches(0.25))) if ar else (Inches(0.7) + c * (cw + Inches(0.25)))
        box = s.shapes.add_shape(1, x, Inches(1.9) + r * Inches(2.5), cw, Inches(2.3)); box.fill.solid(); box.fill.fore_color.rgb = PANEL; box.line.color.rgb = GOLD
        texte(s, lang, x + Inches(0.1), Inches(1.95) + r * Inches(2.5), cw - Inches(0.2), Inches(2.2), [(titre, 18, True, GOLD, False), (desc.split(". ")[0].rstrip("."), 13, False, CREAM, False)])
    pied(s, lang, t, n)
    # 10. gratuit + contact
    s = diapo(prs, lang); n += 1
    gx2 = Inches(4.1) if ar else gx
    texte(s, lang, gx2, Inches(0.9), Inches(8.5), Inches(1.2), [(t["gratuit"], 54, True, GOLD, False)])
    texte(s, lang, gx2, Inches(2.4), Inches(8.5), Inches(3.6), [(t["essai"], 24, False, CREAM, False), (URL, 24, True, GOLD, False), (f"{t['contact']} : {MAIL}", 20, False, CREAM, False), (VITRINE, 20, False, CREAM, False), ("JawlaDev", 24, True, GOLD, False)])
    s.shapes.add_picture(str(LOGO / "qr-domino.png"), Inches(0.7) if ar else Inches(9.6), Inches(2.4), Inches(3.0), Inches(3.0))
    pied(s, lang, t, n)
    out = KIT / "presentations" / f"Domino-presentation-{lang}.pptx"; prs.save(out); return out
