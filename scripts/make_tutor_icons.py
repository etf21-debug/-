#!/usr/bin/env python3
"""📚 학습지·방문교사 앱(/tutor/) 아이콘 생성 (192/512/maskable/apple/favicon)
도화·재물 팔레트: 딥 에메랄드 #0D3B34 · 샴페인 골드 #D4AF37 · 로즈골드 #B76E79 · 페이퍼 #FAF7F2
"""
from PIL import Image, ImageDraw
import math
import os

OUT = os.path.join(os.path.dirname(__file__), "..", "tutor")
EM = (13, 59, 52)
EM2 = (23, 92, 80)
DARK = (7, 32, 28)
GOLD = (212, 175, 55)
GOLD2 = (232, 199, 102)
ROSE = (183, 110, 121)
PAPER = (250, 247, 242)


def draw_icon(size, maskable=False):
    S = 4
    n = size * S
    img = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    if maskable:
        d.rectangle([0, 0, n, n], fill=EM)
    else:
        r = int(n * 0.22)
        d.rounded_rectangle([0, 0, n - 1, n - 1], radius=r, fill=EM)
        d.rounded_rectangle([0, 0, n - 1, n - 1], radius=r, outline=GOLD, width=int(n * 0.018))

    inner = 0.78 if maskable else 0.86
    cx = cy = n / 2
    box = n * inner
    u = box / 100.0

    def P(x, y):
        return (cx + (x - 50) * u, cy + (y - 50) * u)

    w = lambda v: max(1, int(u * v))

    # ---- 펼친 학습지 두 쪽 ----
    left = [P(48, 40), P(20, 33), P(20, 72), P(48, 79)]
    right = [P(52, 40), P(80, 33), P(80, 72), P(52, 79)]
    d.polygon(left, fill=EM2)
    d.polygon(right, fill=EM2)
    d.line(left + [left[0]], fill=GOLD, width=w(2.6), joint="curve")
    d.line(right + [right[0]], fill=GOLD, width=w(2.6), joint="curve")
    # 책등
    d.line([P(50, 39), P(50, 79)], fill=GOLD, width=w(2.2))

    # 괘선 (오른쪽 쪽에 세 줄, 왼쪽 쪽에 두 줄)
    for y in (46, 54, 62):
        d.line([P(56, y - 1.4), P(73, y - 3.2)], fill=GOLD2, width=w(1.6))
    for y in (48, 57):
        d.line([P(27, y - 2.4), P(43, y - 0.8)], fill=GOLD2, width=w(1.6))

    # ---- 연필 (로즈골드) : 오른쪽 위에서 비스듬히 ----
    a = P(64, 88)
    b = P(86, 24)
    d.line([a, b], fill=ROSE, width=w(7))
    d.line([a, b], fill=(201, 130, 140), width=w(3.2))
    # 연필심
    tip = P(88, 18)
    d.polygon([P(86 - 2.4, 24.4), P(86 + 2.4, 23.2), tip], fill=GOLD)
    # 연필 머리 (지우개)
    d.line([P(63.4, 84), P(66.6, 90.5)], fill=DARK, width=w(6))

    # ---- 반짝 별 (도화 기운) ----
    sx, sy = P(24, 22)
    rr = u * 7.4
    star = []
    for i in range(8):
        ang = -math.pi / 2 + i * math.pi / 4
        rad = rr if i % 2 == 0 else rr * 0.34
        star.append((sx + rad * math.cos(ang), sy + rad * math.sin(ang)))
    d.polygon(star, fill=GOLD)

    return img.resize((size, size), Image.LANCZOS)


os.makedirs(OUT, exist_ok=True)
for s in (192, 512):
    draw_icon(s).save(os.path.join(OUT, f"icon-{s}.png"))
    draw_icon(s, maskable=True).save(os.path.join(OUT, f"icon-{s}-maskable.png"))
draw_icon(180).save(os.path.join(OUT, "apple-touch-icon.png"))
draw_icon(64).save(os.path.join(OUT, "favicon-64.png"))
ico = draw_icon(64)
ico.save(os.path.join(OUT, "favicon.ico"), sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])
print("icons written to", os.path.normpath(OUT))
