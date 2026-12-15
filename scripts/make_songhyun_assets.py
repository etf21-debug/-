#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""송현부동산(오채미 대표) 판용 OG 이미지·앱 아이콘 생성 (2026-12-15)."""
import os
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, "songhyun")
os.makedirs(OUT, exist_ok=True)

FONT_R = "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.ttf"
NAVY = (8, 41, 35)
EMERALD = (20, 84, 74)
GOLD = (212, 175, 55)
GOLD_L = (241, 215, 155)
CORAL = (200, 90, 83)


def font(size):
    return ImageFont.truetype(FONT_R, size)


def text(d, xy, s, size, color, anchor="la", bold=0):
    d.text(xy, s, font=font(size), fill=color, anchor=anchor,
           stroke_width=bold, stroke_fill=color)


def fit_size(s, max_w, start, d, bold_ratio=0.02, min_size=12):
    size = start
    while size > min_size:
        f = font(size)
        w = d.textlength(s, font=f) + 2 * max(0, int(size * bold_ratio))
        if w <= max_w:
            return size
        size -= 1
    return min_size


# ─────────────────────────────────────────────────── OG 이미지 (1200×630)
def make_og():
    W, H = 1200, 630
    # 사진 없이 도화·재물 팔레트(딥 에메랄드 + 샴페인 골드)로 직접 그립니다.
    canvas = Image.new("RGBA", (W, H), NAVY + (255,))
    d = ImageDraw.Draw(canvas)
    for y in range(H):
        t = y / (H - 1)
        c = tuple(int(NAVY[i] + (EMERALD[i] - NAVY[i]) * (t ** 0.9)) for i in range(3))
        d.line([(0, y), (W, y)], fill=c + (255,))

    # 금빛 글로우 (우상단·좌하단)
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse([W * 0.50, -H * 0.75, W * 1.35, H * 0.85], fill=(212, 175, 55, 96))
    gd.ellipse([-W * 0.30, H * 0.55, W * 0.55, H * 1.7], fill=(28, 99, 85, 130))
    glow = glow.filter(ImageFilter.GaussianBlur(120))
    canvas.alpha_composite(glow)
    d = ImageDraw.Draw(canvas)

    # 오른쪽 집 심볼 (원근 없이 큰 워터마크)
    mark = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    md = ImageDraw.Draw(mark)
    cx, u = W * 0.795, 190
    roof_t = H * 0.30
    md.polygon([(cx - u, roof_t + u * 0.62), (cx, roof_t), (cx + u, roof_t + u * 0.62)], fill=(212, 175, 55, 30))
    md.rectangle([cx - u * 0.75, roof_t + u * 0.60, cx + u * 0.75, roof_t + u * 1.42], fill=(212, 175, 55, 22))
    md.polygon([(cx - u, roof_t + u * 0.62), (cx, roof_t), (cx + u, roof_t + u * 0.62)], outline=GOLD + (150,), width=3)
    md.rectangle([cx - u * 0.75, roof_t + u * 0.60, cx + u * 0.75, roof_t + u * 1.42], outline=GOLD + (150,), width=3)
    canvas.alpha_composite(mark)
    d = ImageDraw.Draw(canvas)

    # 얇은 금선 격자
    for i in range(-2, 12):
        x = i * 110
        d.line([(x, 0), (x + H * 0.5, H)], fill=(212, 175, 55, 14), width=1)


    # 상단 라벨 2개
    pill1 = "여수 소제지구 중흥S-클래스 우미린"
    f1 = font(27)
    w1 = d.textlength(pill1, font=f1)
    d.rounded_rectangle([60, 34, 60 + w1 + 56, 86], radius=26, outline=GOLD + (255,), width=2,
                        fill=(212, 175, 55, 20))
    text(d, (60 + 28, 60), pill1, 27, GOLD_L, anchor="lm")

    pill2 = "1,679세대 · 분양가 상한제"
    f2 = font(26)
    w2 = d.textlength(pill2, font=f2)
    x2 = 60 + w1 + 56 + 18
    d.rounded_rectangle([x2, 34, x2 + w2 + 52, 86], radius=26, fill=CORAL + (242,))
    text(d, (x2 + 26, 60), pill2, 26, (255, 246, 244), anchor="lm")

    text(d, (64, 128), "분양가 상한제 최저가 · 전용 84㎡", 33, (240, 220, 165), bold=1)
    text(d, (62, 162), "3억 9,250만 원~", 104, GOLD_L, bold=3)
    text(d, (64, 306), "계약금 1,000만 원 · 중도금 이자 0원", 46, (255, 255, 255), bold=2)

    d.line([(64, 386), (64 + 560, 386)], fill=(212, 175, 55, 210), width=2)

    text(d, (64, 418), "AGI 사주로 1등 동·호수 3초 확인", 31, (238, 232, 216))
    text(d, (64, 466), "방문예약하면 다이소 1만 원 증정", 31, (238, 232, 216))

    # 하단 골드 바
    bar_h = 84
    d.rectangle([0, H - bar_h, W, H], fill=(241, 215, 155, 255))
    line = "오채미 대표 010-2697-8588   |   송현부동산 공인중개사사무소 061-691-8588"
    size = fit_size(line, W - 170, 42, d, bold_ratio=0.045)
    text(d, (W // 2, H - bar_h // 2 + 2), line, size, (18, 46, 39), anchor="mm", bold=2)

    path = os.path.join(OUT, "og-songhyun-umilynn-2026.png")
    canvas.convert("RGB").save(path, optimize=True)
    print("og", path, os.path.getsize(path))


# ─────────────────────────────────────────────────── 앱 아이콘
def _icon_layer(S):
    """투명 레이어에 집 심볼 + '송현' 라벨을 그립니다 (S = 정사각 한 변)."""
    lay = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    cx = S * 0.5
    roof_t, roof_b = S * 0.135, S * 0.395
    half_roof, half_body = S * 0.325, S * 0.245
    body_b = S * 0.615

    d.polygon([(cx - half_roof, roof_b), (cx, roof_t), (cx + half_roof, roof_b)], fill=GOLD_L + (255,))
    d.rectangle([cx - half_body, roof_b - S * 0.004, cx + half_body, body_b], fill=GOLD + (255,))
    # 문
    dw, dh = S * 0.105, S * 0.135
    d.rounded_rectangle([cx - dw / 2, body_b - dh, cx + dw / 2, body_b], radius=S * 0.012,
                        fill=(10, 46, 40, 255))
    # 창 2개
    ww = S * 0.058
    for sgn in (-1, 1):
        x0 = cx + sgn * half_body * 0.52 - ww / 2
        y0 = roof_b + S * 0.035
        d.rounded_rectangle([x0, y0, x0 + ww, y0 + ww], radius=S * 0.008, fill=(10, 46, 40, 255))

    # 이름
    size_lbl = int(S * 0.165)
    f = ImageFont.truetype(FONT_R, size_lbl)
    d.text((cx, S * 0.745), "송현", font=f, fill=GOLD_L + (255,), anchor="mm",
           stroke_width=max(1, int(size_lbl * 0.05)), stroke_fill=GOLD_L + (255,))
    return lay


def make_icon(size, maskable=False, out_name=None):
    SS = 4
    S = size * SS
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    # 배경 그라데이션 (full-bleed)
    for y in range(S):
        t = y / (S - 1)
        c = tuple(int(EMERALD[i] + (NAVY[i] - EMERALD[i]) * t) for i in range(3))
        d.line([(0, y), (S, y)], fill=c + (255,))

    # 우상단 금빛 글로우
    glow = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse([int(S * 0.40), -int(S * 0.36), int(S * 1.18), int(S * 0.54)], fill=(212, 175, 55, 78))
    glow = glow.filter(ImageFilter.GaussianBlur(S * 0.12))
    img.alpha_composite(glow)

    # 심볼 레이어 (마스커블이면 안전 영역 80%로 축소)
    lay = _icon_layer(S)
    k = 0.80 if maskable else 0.94
    if k != 1.0:
        ns = int(S * k)
        lay = lay.resize((ns, ns), Image.LANCZOS)
        img.alpha_composite(lay, ((S - ns) // 2, (S - ns) // 2))
    else:
        img.alpha_composite(lay)

    out = img.resize((size, size), Image.LANCZOS)
    path = os.path.join(OUT, out_name or f"icon-{size}.png")
    out.convert("RGB").save(path, optimize=True)
    print("icon", path, os.path.getsize(path))
    return path


if __name__ == "__main__":
    make_og()
    make_icon(512, False, "icon-512.png")
    make_icon(192, False, "icon-192.png")
    make_icon(512, True, "icon-512-maskable.png")
    make_icon(192, True, "icon-192-maskable.png")
    make_icon(180, False, "apple-touch-icon.png")
    # favicon.ico (다중 해상도)
    ico = []
    for s in (16, 32, 48, 64):
        ico.append(Image.open(make_icon(s, False, f"_tmp-{s}.png")).convert("RGB"))
    ico[0].save(os.path.join(OUT, "favicon.ico"), format="ICO",
                sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])
    for s in (16, 32, 48, 64):
        os.remove(os.path.join(OUT, f"_tmp-{s}.png"))
    print("done")
