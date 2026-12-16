"""Génère les icônes PWA (monogramme « CV ») dans public/icons. Usage : python3 scripts/make-icons.py"""
import glob
from PIL import Image, ImageDraw, ImageFont

NAVY, WHITE, BLUE = (15, 23, 42), (255, 255, 255), (59, 130, 246)
FONT = next(iter(glob.glob('/usr/share/fonts/**/DejaVuSans-Bold.ttf', recursive=True)), None)

def icon(size: int, maskable: bool, path: str) -> None:
    S = size * 4  # dessin sur-échantillonné puis réduit
    img = Image.new('RGBA', (S, S), NAVY + (255,) if maskable else (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if not maskable:
        d.rounded_rectangle((0, 0, S - 1, S - 1), radius=int(S * 0.22), fill=NAVY)
    scale = 0.56 if maskable else 0.66  # maskable : texte dans la zone sûre (80 %)
    font = ImageFont.truetype(FONT, int(S * scale * 0.62)) if FONT else ImageFont.load_default(int(S * 0.3))
    bbox = d.textbbox((0, 0), 'CV', font=font)
    w, h = bbox[2] - bbox[0], bbox[3] - bbox[1]
    x, y = (S - w) / 2 - bbox[0], (S - h) / 2 - bbox[1] - S * 0.03
    d.text((x, y), 'CV', font=font, fill=WHITE)
    bar_w = w
    d.rounded_rectangle(((S - bar_w) / 2, y + bbox[1] + h + S * 0.06, (S + bar_w) / 2, y + bbox[1] + h + S * 0.06 + S * 0.035), radius=int(S * 0.0175), fill=BLUE)
    img.resize((size, size), Image.LANCZOS).save(path)

icon(192, False, 'public/icons/icon-192.png')
icon(512, False, 'public/icons/icon-512.png')
icon(512, True, 'public/icons/maskable-512.png')
icon(180, False, 'public/icons/apple-touch-icon.png')
