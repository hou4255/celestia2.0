# -*- coding: utf-8 -*-
"""Generate Celestia app icons (regular, maskable, apple-touch)."""
import os
from PIL import Image, ImageDraw

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "icons")
os.makedirs(OUT, exist_ok=True)

GOLD = (243, 208, 138)
TOP = (11, 16, 36)     # #0b1024
BOT = (6, 8, 20)       # #060814
GLOW = (167, 139, 250)  # violet glow, matching the site

# Brand star polygon (32x32 viewbox, from the header brand-mark)
STAR = [(16, 3), (18.6, 10.1), (26, 12.7), (18.6, 15.3),
        (16, 22.4), (13.4, 15.3), (6, 12.7), (13.4, 10.1)]


def linear_bg(size):
    """Vertical gradient TOP -> BOT."""
    img = Image.new("RGB", (size, size), BOT)
    px = img.load()
    for y in range(size):
        t = y / (size - 1)
        r = round(TOP[0] + (BOT[0] - TOP[0]) * t)
        g = round(TOP[1] + (BOT[1] - TOP[1]) * t)
        b = round(TOP[2] + (BOT[2] - TOP[2]) * t)
        for x in range(size):
            px[x, y] = (r, g, b)
    return img


def add_glow(img):
    """Soft violet radial glow toward the top-right, like the hero."""
    size = img.size[0]
    glow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(glow)
    cx, cy = size * 0.74, size * 0.20
    max_r = size * 0.62
    steps = 40
    for i in range(steps, 0, -1):
        r = max_r * i / steps
        alpha = int(46 * (1 - i / steps))
        d.ellipse([cx - r, cy - r, cx + r, cy + r],
                  fill=(*GLOW, alpha))
    base = img.convert("RGBA")
    return Image.alpha_composite(base, glow)


def draw_star(draw, size, star_width):
    """Draw the gold star centred, given icon size and desired star width."""
    scale = star_width / 20.0
    cx, cy = size / 2.0, size / 2.0
    pts = [(cx + (x - 16) * scale, cy + (y - 12.7) * scale) for (x, y) in STAR]
    draw.polygon(pts, fill=GOLD)


def make_regular(size, path):
    img = linear_bg(size)
    img = add_glow(img)
    # Rounded corners with transparency outside
    mask = Image.new("L", (size, size), 0)
    md = ImageDraw.Draw(mask)
    radius = round(size * 0.22)
    md.rounded_rectangle([0, 0, size - 1, size - 1], radius=radius, fill=255)
    img.putalpha(mask)
    draw = ImageDraw.Draw(img)
    draw_star(draw, size, size * 0.56)
    img.save(path, "PNG")
    print("wrote", path, img.size)


def make_maskable(size, path):
    img = linear_bg(size)  # full-bleed, no rounded corners
    img = add_glow(img)
    draw = ImageDraw.Draw(img)
    draw_star(draw, size, size * 0.44)  # inside the 80% safe zone
    img.save(path, "PNG")
    print("wrote", path, img.size)


def make_apple(size, path):
    img = linear_bg(size)  # iOS applies its own corner mask
    img = add_glow(img)
    draw = ImageDraw.Draw(img)
    draw_star(draw, size, size * 0.56)
    img.save(path, "PNG")
    print("wrote", path, img.size)


make_regular(192, os.path.join(OUT, "icon-192.png"))
make_regular(512, os.path.join(OUT, "icon-512.png"))
make_maskable(512, os.path.join(OUT, "icon-maskable-512.png"))
make_apple(180, os.path.join(OUT, "apple-touch-icon.png"))
