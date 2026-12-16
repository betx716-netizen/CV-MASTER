"""Génère les icônes PWA Magic CV Pro (monogramme « M » or sur noir) dans public/icons. Usage : python3 scripts/make-icons.py"""
import glob
from PIL import Image, ImageDraw, ImageFont

BLACK = (5, 5, 5)
GOLD_HI, GOLD_LO = (229, 201, 119), (154, 123, 44)
FONT = next(iter(glob.glob('/usr/share/fonts/**/DejaVuSans-BoldOblique.ttf', recursive=True)
                 + glob.glob('/usr/share/fonts/**/DejaVuSans-Bold.ttf', recursive=True)), None)

def gradient(S: int) -> Image.Image:
    g = Image.new('RGB', (S, S))
    px = g.load()
    for yy in range(S):
        for xx in range(0, S):
            t = (xx + yy) / (2 * S)
            px[xx, yy] = tuple(int(a + (b - a) * t) for a, b in zip(GOLD_HI, GOLD_LO))
    return g

def icon(size: int, maskable: bool, path: str) -> None:
    S = size * 4
    img = Image.new('RGBA', (S, S), BLACK + (255,) if maskable else (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if not maskable:
        d.rounded_rectangle((0, 0, S - 1, S - 1), radius=int(S * 0.22), fill=BLACK)
    # Liseré or
    inset = int(S * (0.14 if maskable else 0.06))
    d.rounded_rectangle((inset, inset, S - 1 - inset, S - 1 - inset), radius=int(S * 0.18), outline=GOLD_LO, width=max(2, S // 90))
    scale = 0.5 if maskable else 0.62
    font = ImageFont.truetype(FONT, int(S * scale)) if FONT else ImageFont.load_default(int(S * 0.3))
    mask = Image.new('L', (S, S), 0)
    md = ImageDraw.Draw(mask)
    bbox = md.textbbox((0, 0), 'M', font=font)
    w, h = bbox[2] - bbox[0], bbox[3] - bbox[1]
    md.text(((S - w) / 2 - bbox[0], (S - h) / 2 - bbox[1]), 'M', font=font, fill=255)
    img.paste(gradient(S), (0, 0), mask)
    img.resize((size, size), Image.LANCZOS).save(path)

icon(192, False, 'public/icons/icon-192.png')
icon(512, False, 'public/icons/icon-512.png')
icon(512, True, 'public/icons/maskable-512.png')
icon(180, False, 'public/icons/apple-touch-icon.png')
