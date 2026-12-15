#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""5대 웹앱 + 루트 포털 PWA 앱 아이콘 최종 생성 (2026-12-15)

- 도형: Pillow 로 그린 full-bleed(마스커블) 배경/심볼
- 한글 라벨: 브라우저(Windows Chrome / 맑은 고딕 Bold)로 렌더한 글자 마스크(fonts/wordN.png)를
  알파로 사용 → 512/192/180 아이콘에서 가장 선명
출력: out/<사이트>/icon-512.png, icon-192.png, apple-touch-icon.png, favicon.ico
"""
import math, os
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "out")
FONTS = os.path.join(HERE, "fonts")
os.makedirs(OUT, exist_ok=True)

S = 512
SS = 4
W = S * SS


# ---------------------------------------------------------------- text masks
def load_mask(name):
    im = Image.open(os.path.join(FONTS, name)).convert("L")
    bbox = im.point(lambda v: 255 if v > 60 else 0).getbbox()
    return im.crop(bbox)


def stamp_text(cont, mask_name, cx, cy, height, color, shadow=0.0, glow=None, glow_alpha=0):
    m = load_mask(mask_name)
    th = int(height)
    tw = int(round(th * m.size[0] / m.size[1]))
    m = m.resize((tw, th), Image.LANCZOS)
    x0, y0 = int(cx - tw / 2), int(cy - th / 2)
    if glow:
        a = m.filter(ImageFilter.GaussianBlur(max(2, int(tw * 0.045)))).point(lambda v: int(v * glow_alpha / 255))
        lay = Image.new("RGBA", (tw, th), tuple(glow) + (255,))
        lay.putalpha(a)
        cont.alpha_composite(lay, (x0, y0))
    if shadow:
        a = m.filter(ImageFilter.GaussianBlur(max(2, int(tw * 0.025)))).point(lambda v: int(v * shadow))
        lay = Image.new("RGBA", (tw, th), (0, 0, 0, 255))
        lay.putalpha(a)
        cont.alpha_composite(lay, (x0 + int(tw * 0.012), y0 + int(th * 0.035)))
    lay = Image.new("RGBA", (tw, th), tuple(color) + (255,))
    lay.putalpha(m)
    cont.alpha_composite(lay, (x0, y0))
    return th


# ---------------------------------------------------------------- helpers
def hexc(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def gradient(c1, c2, glow=None, glow_box=(0.05, -0.35, 0.95, 0.55), glow_alpha=120):
    g = Image.new("RGB", (16, 16))
    px = g.load()
    a, b = hexc(c1), hexc(c2)
    for y in range(16):
        t = y / 15.0
        for x in range(16):
            px[x, y] = tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))
    g = g.resize((W, W), Image.BICUBIC)
    if glow:
        m = Image.new("L", (W, W), 0)
        ImageDraw.Draw(m).ellipse([glow_box[0] * W, glow_box[1] * W,
                                   glow_box[2] * W, glow_box[3] * W], fill=glow_alpha)
        m = m.filter(ImageFilter.GaussianBlur(W * 0.11))
        g = Image.composite(Image.new("RGB", (W, W), hexc(glow)), g, m)
    vig = Image.new("L", (W, W), 0)
    ImageDraw.Draw(vig).rectangle([0, W * 0.60, W, W], fill=70)
    vig = vig.filter(ImageFilter.GaussianBlur(W * 0.18))
    g = Image.composite(Image.new("RGB", (W, W), (0, 0, 0)), g, vig)
    return g.convert("RGBA")


def wave(d, y, amp, period, width, color, phase=0.0, x0=-0.05, x1=1.05, n=240):
    pts = []
    for i in range(n + 1):
        x = x0 + (x1 - x0) * i / n
        pts.append((x * W, y * W + amp * W * math.sin(phase + 2 * math.pi * (x / period))))
    d.line(pts, fill=color, width=max(1, int(width * W)), joint="curve")


# ---------------------------------------------------------------- 1. 우미린 분양
def icon_umilynn():
    img = gradient("#10513D", "#04241C", glow="#1EA97C", glow_alpha=105)
    cont = Image.new("RGBA", (W, W), (0, 0, 0, 0))
    d = ImageDraw.Draw(cont)
    GOLD = hexc("#FACC15")
    GOLD2 = hexc("#FDE68A")
    DEEP = hexc("#052E22")

    base = 0.470
    towers = [(0.288, 0.170, 0.118, 0.325),
              (0.424, 0.104, 0.146, 0.391),
              (0.590, 0.204, 0.112, 0.291)]
    for x, top, w, h in towers:
        d.rounded_rectangle([x * W, top * W, (x + w) * W, base * W],
                            radius=0.012 * W, fill=GOLD)
        cols = 2 if w < 0.13 else 3
        rows = 4
        ix0, ix1 = (x + 0.021) * W, (x + w - 0.021) * W
        iy0, iy1 = (top + 0.026) * W, (base - 0.030) * W
        cw = (ix1 - ix0) / (cols * 2 - 1)
        ch = (iy1 - iy0) / (rows * 2 - 1)
        for r in range(rows):
            for c in range(cols):
                bx, by = ix0 + c * 2 * cw, iy0 + r * 2 * ch
                d.rounded_rectangle([bx, by, bx + cw, by + ch], radius=0.005 * W, fill=DEEP)
    d.rectangle([0.424 * W, 0.076 * W, 0.570 * W, 0.106 * W], fill=GOLD2)

    wave(d, 0.512, 0.012, 0.36, 0.012, GOLD + (185,))
    wave(d, 0.548, 0.010, 0.30, 0.009, GOLD + (110,), phase=1.6)

    stamp_text(cont, "word1.png", 0.5 * W, 0.757 * W, 0.212 * W, GOLD)
    return img, cont


# ---------------------------------------------------------------- 2. 브리핑북
def icon_deck():
    img = gradient("#0C674C", "#03302A", glow="#2FD8A0", glow_alpha=95)
    cont = Image.new("RGBA", (W, W), (0, 0, 0, 0))
    d = ImageDraw.Draw(cont)
    GOLD = hexc("#FACC15")
    CREAM = hexc("#FFFDF5")
    INK = hexc("#0B4A3A")

    d.polygon([(x * W, y * W) for x, y in
               [(0.180, 0.150), (0.489, 0.098), (0.489, 0.448), (0.180, 0.500)]], fill=GOLD)
    d.polygon([(x * W, y * W) for x, y in
               [(0.511, 0.098), (0.820, 0.150), (0.820, 0.500), (0.511, 0.448)]], fill=GOLD)
    d.polygon([(0.475 * W, 0.101 * W), (0.525 * W, 0.101 * W),
               (0.525 * W, 0.451 * W), (0.475 * W, 0.451 * W)], fill=hexc("#EAB308"))

    d.polygon([(x * W, y * W) for x, y in
               [(0.198, 0.181), (0.470, 0.136), (0.470, 0.420), (0.198, 0.465)]], fill=CREAM)
    d.polygon([(x * W, y * W) for x, y in
               [(0.530, 0.136), (0.802, 0.181), (0.802, 0.465), (0.530, 0.420)]], fill=CREAM)
    for i in range(3):
        yl = (0.232 + i * 0.064) * W
        d.rounded_rectangle([0.236 * W, yl, 0.428 * W, yl + 0.023 * W], radius=0.011 * W, fill=INK + (240,))
        d.rounded_rectangle([0.572 * W, yl, 0.764 * W, yl + 0.023 * W], radius=0.011 * W, fill=INK + (240,))

    stamp_text(cont, "word2.png", 0.5 * W, 0.757 * W, 0.212 * W, GOLD)
    return img, cont


# ---------------------------------------------------------------- 3. 장미부동산
def icon_jangmi():
    img = gradient("#B41D43", "#5C0A22", glow="#E11D48", glow_alpha=125)
    cont = Image.new("RGBA", (W, W), (0, 0, 0, 0))
    d = ImageDraw.Draw(cont)
    GOLD = hexc("#FFD24A")
    PINK = hexc("#FCA5B8")
    ROSE = hexc("#FB7185")
    DEEP = hexc("#5A0B21")

    roof_y, body_y = 0.300, 0.352
    d.polygon([(0.150 * W, roof_y * W), (0.850 * W, roof_y * W), (0.5 * W, 0.098 * W)], fill=GOLD)
    # 지붕 두께
    d.polygon([(0.150 * W, roof_y * W), (0.850 * W, roof_y * W), (0.850 * W, (roof_y + 0.030) * W),
               (0.150 * W, (roof_y + 0.030) * W)], fill=hexc("#F5C518"))
    d.rounded_rectangle([0.238 * W, body_y * W, 0.762 * W, 0.588 * W],
                        radius=0.016 * W, fill=GOLD)

    cx, cy = 0.5 * W, 0.470 * W
    R = 0.112 * W
    for k in range(6):
        a = -math.pi / 2 + k * math.pi / 3
        px, py = cx + R * 0.60 * math.cos(a), cy + R * 0.60 * math.sin(a)
        d.ellipse([px - R * 0.60, py - R * 0.60, px + R * 0.60, py + R * 0.60], fill=PINK)
    d.ellipse([cx - R * 0.66, cy - R * 0.66, cx + R * 0.66, cy + R * 0.66], fill=ROSE)
    d.ellipse([cx - R * 0.33, cy - R * 0.33, cx + R * 0.33, cy + R * 0.33], fill=DEEP)
    d.ellipse([cx - R * 0.13, cy - R * 0.13, cx + R * 0.13, cy + R * 0.13], fill=hexc("#FDA4AF"))

    stamp_text(cont, "word3.png", 0.5 * W, 0.757 * W, 0.212 * W, hexc("#FFFFFF"))
    return img, cont


# ---------------------------------------------------------------- 4. wangpro 복리
def icon_etf21():
    img = gradient("#182743", "#080F1C", glow="#1E3A8A", glow_alpha=130)
    cont = Image.new("RGBA", (W, W), (0, 0, 0, 0))
    d = ImageDraw.Draw(cont)
    GOLD = hexc("#FACC15")
    JADE = hexc("#34D399")

    bars = [(0.218, 0.300, 0.082, 0.190), (0.332, 0.248, 0.082, 0.242),
            (0.446, 0.185, 0.082, 0.305), (0.560, 0.118, 0.082, 0.372)]
    for i, (x, top, w, h) in enumerate(bars):
        col = JADE if i < 3 else hexc("#6EE7B7")
        d.rounded_rectangle([x * W, top * W, (x + w) * W, (top + h) * W],
                            radius=0.014 * W, fill=col + (232,))

    pts = []
    n = 160
    for i in range(n + 1):
        t = i / n
        x = 0.226 + t * 0.440
        y = 0.490 - 0.372 * (math.exp(2.7 * t) - 1) / (math.exp(2.7) - 1)
        pts.append((x * W, y * W))
    d.line(pts, fill=GOLD, width=int(0.030 * W), joint="curve")
    tx, ty = pts[-1]
    d.polygon([(tx + 0.070 * W, ty - 0.010 * W), (tx - 0.030 * W, ty - 0.056 * W),
               (tx - 0.012 * W, ty + 0.050 * W)], fill=GOLD)

    stamp_text(cont, "word4.png", 0.5 * W, 0.757 * W, 0.212 * W, GOLD)
    return img, cont


# ---------------------------------------------------------------- 5. 주역 주식운세
def icon_fortune():
    img = gradient("#11463A", "#03150F", glow="#0F766E", glow_alpha=120)
    cont = Image.new("RGBA", (W, W), (0, 0, 0, 0))
    d = ImageDraw.Draw(cont)
    GOLD = hexc("#FACC15")
    JADE = hexc("#5EEAD4")

    cx, cy, R = 0.5 * W, 0.315 * W, 0.196 * W
    # 바깥 이중 링 + 8개 점(팔괘 자리)
    d.ellipse([cx - R - 0.010 * W, cy - R - 0.010 * W, cx + R + 0.010 * W, cy + R + 0.010 * W],
              fill=GOLD)
    d.ellipse([cx - R + 0.006 * W, cy - R + 0.006 * W, cx + R - 0.006 * W, cy + R - 0.006 * W],
              fill=hexc("#052A21"))
    for k in range(8):
        a = -math.pi / 2 + k * math.pi / 4
        r1, r2 = R + 0.026 * W, R + 0.072 * W
        p1 = (cx + r1 * math.cos(a), cy + r1 * math.sin(a))
        p2 = (cx + r2 * math.cos(a), cy + r2 * math.sin(a))
        d.line([p1, p2], fill=GOLD, width=int(0.024 * W))

    r0 = R - 0.012 * W
    d.ellipse([cx - r0, cy - r0, cx + r0, cy + r0], fill=JADE)
    d.pieslice([cx - r0, cy - r0, cx + r0, cy + r0], 90, 270, fill=GOLD)
    rr = r0 * 0.5
    d.ellipse([cx - rr, cy - r0, cx + rr, cy - r0 + 2 * rr], fill=JADE)
    d.ellipse([cx - rr, cy + r0 - 2 * rr, cx + rr, cy + r0], fill=GOLD)
    d.ellipse([cx - r0 * 0.105, cy - r0 * 0.5 - r0 * 0.105,
               cx + r0 * 0.105, cy - r0 * 0.5 + r0 * 0.105], fill=GOLD)
    d.ellipse([cx - r0 * 0.105, cy + r0 * 0.5 - r0 * 0.105,
               cx + r0 * 0.105, cy + r0 * 0.5 + r0 * 0.105], fill=JADE)

    stamp_text(cont, "word5.png", 0.5 * W, 0.762 * W, 0.212 * W, GOLD)
    return img, cont


# ---------------------------------------------------------------- 6. 루트 포털
def icon_portal():
    img = gradient("#2C2214", "#0B0906", glow="#B45309", glow_alpha=140)
    cont = Image.new("RGBA", (W, W), (0, 0, 0, 0))
    d = ImageDraw.Draw(cont)
    GOLD = hexc("#FACC15")
    AMBER = hexc("#FB923C")

    tiles = [(0.232, 0.092, 0.240, 0.240), (0.528, 0.092, 0.240, 0.240),
             (0.232, 0.368, 0.240, 0.240), (0.528, 0.368, 0.240, 0.240)]
    for i, (x, y, w, h) in enumerate(tiles):
        col = AMBER if i == 3 else GOLD
        d.rounded_rectangle([x * W, y * W, (x + w) * W, (y + h) * W],
                            radius=0.055 * W, fill=col)

    stamp_text(cont, "word6.png", 0.5 * W, 0.757 * W, 0.212 * W, GOLD)
    return img, cont


# ---------------------------------------------------------------- output
def compose(layers, scale=1.0):
    bg, cont = layers
    out = bg.copy()
    if scale >= 0.999:
        out.alpha_composite(cont)
    else:
        w = int(round(W * scale))
        small = cont.resize((w, w), Image.LANCZOS)
        off = (W - w) // 2
        out.alpha_composite(small, (off, off))
    return out


def save_all(img, folder, maskable=False):
    os.makedirs(folder, exist_ok=True)
    base = img.resize((S, S), Image.LANCZOS).convert("RGB")
    if maskable:
        base.save(os.path.join(folder, "icon-512-maskable.png"), optimize=True)
        base.resize((192, 192), Image.LANCZOS).save(os.path.join(folder, "icon-192-maskable.png"), optimize=True)
        return base
    base.save(os.path.join(folder, "icon-512.png"), optimize=True)
    base.resize((192, 192), Image.LANCZOS).save(os.path.join(folder, "icon-192.png"), optimize=True)
    base.resize((180, 180), Image.LANCZOS).save(os.path.join(folder, "apple-touch-icon.png"), optimize=True)
    base.save(os.path.join(folder, "favicon.ico"),
              sizes=[(16, 16), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
    return base


ICONS = {
    "umilynn": icon_umilynn,
    "deck": icon_deck,
    "jangmi": icon_jangmi,
    "etf21": icon_etf21,
    "stock-fortune": icon_fortune,
    "portal": icon_portal,
}

LABELS = {
    "umilynn": "우미린 분양 (/-/)",
    "deck": "브리핑북 (/-/deck/)",
    "jangmi": "장미부동산 (/-/jangmi/)",
    "etf21": "복리연구소 (/-/etf21/)",
    "stock-fortune": "주역운세 (/-/stock-fortune/)",
    "portal": "루트 포털 (etf21-debug.github.io/)",
}


def preview(imgs):
    pad, cell, cols = 24, 440, 3
    rows = 2
    top = pad + rows * (cell + pad)
    small_h = 150
    sheet = Image.new("RGB", (cols * (cell + pad) + pad, top + small_h), (232, 235, 241))
    for i, (key, img) in enumerate(imgs.items()):
        im = img.resize((cell, cell), Image.LANCZOS).convert("RGB")
        sheet.paste(im, (pad + (i % cols) * (cell + pad), pad + (i // cols) * (cell + pad)))
    sheet.paste(Image.new("RGB", (sheet.width, small_h), (17, 24, 39)), (0, top))
    d = ImageDraw.Draw(sheet)
    f = ImageFont.truetype("/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf", 14)
    x = 34
    for key, img in imgs.items():
        for size in (48, 40, 32):
            sheet.paste(img.resize((size, size), Image.LANCZOS).convert("RGB"),
                        (x, top + 22 + (48 - size) // 2))
            x += size + 10
        d.text((x - 148, top + 96), LABELS[key], font=f, fill=(203, 213, 225))
        x += 74
    out = os.path.abspath(os.path.join(HERE, "..", "..", "downloads", "app_icons_preview_2026-12-15.png"))
    os.makedirs(os.path.dirname(out), exist_ok=True)
    sheet.save(out)
    print("preview:", out)


def main():
    imgs = {}
    for key, fn in ICONS.items():
        layers = fn()
        img = compose(layers, 1.0)
        imgs[key] = img
        save_all(img, os.path.join(OUT, key))
        save_all(compose(layers, 0.78).resize((S, S), Image.LANCZOS), os.path.join(OUT, key), maskable=True)
        print("saved", key)
    preview(imgs)


if __name__ == "__main__":
    main()
