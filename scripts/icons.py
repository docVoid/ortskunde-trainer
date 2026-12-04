import sys
from PIL import Image, ImageDraw

PAPER = (246, 243, 236)
INK = (27, 26, 23)
RED = (168, 38, 29)
SUPERSAMPLING = 4
CROSSED_BOX = 2


def arrow_left(d, cx, cy, a):
    d.polygon([(cx - a, cy), (cx, cy - a * 0.8), (cx, cy + a * 0.8)], fill=INK)
    d.rectangle([cx - a * 0.1, cy - a * 0.3, cx + a, cy + a * 0.3], fill=INK)


def arrow_straight(d, cx, cy, a):
    d.polygon([(cx, cy - a), (cx - a * 0.8, cy), (cx + a * 0.8, cy)], fill=INK)
    d.rectangle([cx - a * 0.3, cy - a * 0.1, cx + a * 0.3, cy + a], fill=INK)


def arrow_right(d, cx, cy, a):
    d.polygon([(cx + a, cy), (cx, cy - a * 0.8), (cx, cy + a * 0.8)], fill=INK)
    d.rectangle([cx - a, cy - a * 0.3, cx + a * 0.1, cy + a * 0.3], fill=INK)


def arrow_uturn(d, cx, cy, a):
    w = a * 0.3
    d.rectangle([cx - a, cy - a * 0.2, cx - a + 2 * w, cy + a], fill=INK)
    d.arc([cx - a, cy - a, cx + a * 0.6, cy + a * 0.6], 180, 360, fill=INK, width=int(2 * w))
    tip = cx + a * 0.6
    d.polygon([(tip - w * 2.2, cy - a * 0.2), (tip + w * 1.2, cy - a * 0.2), (tip - w * 0.5, cy + a * 0.6)], fill=INK)


ARROWS = [arrow_left, arrow_straight, arrow_right, arrow_uturn]


def draw_arrows(d, x0, y0, box):
    for i, arrow in enumerate(ARROWS):
        arrow(d, x0 + box * (i + 0.5), y0 - box * 0.55, box * 0.28)


def draw_boxes(d, x0, y0, box, line_width):
    for i in range(len(ARROWS)):
        d.rectangle([x0 + box * i, y0, x0 + box * (i + 1), y0 + box], outline=INK, width=line_width)


def draw_cross(d, x0, y0, box, line_width):
    p = box * 0.2
    bx = x0 + box * CROSSED_BOX
    width = int(line_width * 1.6)
    d.line([bx + p, y0 + p, bx + box - p, y0 + box - p], fill=RED, width=width)
    d.line([bx + box - p, y0 + p, bx + p, y0 + box - p], fill=RED, width=width)


def icon(size, margin_ratio):
    g = size * SUPERSAMPLING
    img = Image.new("RGB", (g, g), PAPER)
    d = ImageDraw.Draw(img)
    inner = g * (1 - 2 * margin_ratio)
    box = inner / len(ARROWS)
    x0 = (g - inner) / 2
    y0 = (g - box) / 2 + box * 0.35
    line_width = max(2, int(g * 0.022))
    draw_arrows(d, x0, y0, box)
    draw_boxes(d, x0, y0, box, line_width)
    draw_cross(d, x0, y0, box, line_width)
    return img.resize((size, size), Image.LANCZOS)


target = sys.argv[1]
icon(192, 0.12).save(f"{target}/icon-192.png")
icon(512, 0.12).save(f"{target}/icon-512.png")
icon(512, 0.2).save(f"{target}/icon-maskable-512.png")
icon(180, 0.12).save(f"{target}/apple-touch-icon.png")
icon(48, 0.06).save(f"{target}/favicon-48.png")
