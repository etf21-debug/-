#!/usr/bin/env python3
"""📚 /tutor/ 링크 미리보기(og:image) 1200×630 생성 — 딥 에메랄드 · 샴페인 골드 · 로즈골드"""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import os

OUT = os.path.join(os.path.dirname(__file__), "..", "tutor", "og-tutor.png")
EM = (13, 59, 52)
EM_D = (6, 29, 25)
EM_L = (26, 97, 85)
GOLD = (212, 175, 55)
GOLD2 = (232, 199, 102)
ROSE = (183, 110, 121)
CREAM = (250, 244, 230)

W, H = 1200, 630
FONT_DIRS = ["/workspace/.local/share/fonts", "/usr/share/fonts/pickle-hwp", "/usr/share/fonts/truetype"]


def font(names, size):
    for d in FONT_DIRS:
        for n in names:
            p = os.path.join(d, n)
            if os.path.exists(p):
                try:
                    return ImageFont.truetype(p, size)
                except Exception:
                    pass
    return ImageFont.load_default()


def f_bold(sz): return font(["NotoSansKR-Bold.ttf", "NotoSansCJKkr-Bold.ttf", "NotoSansCJK-Bold.ttc"], sz)
def f_reg(sz): return font(["NotoSansKR-Regular.ttf", "NotoSansCJKkr-Regular.ttf", "NotoSansCJK-Regular.ttc"], sz)
def f_serif(sz): return font(["NanumMyeongjo-Bold.ttf", "NanumMyeongjo-Regular.ttf"], sz)


img = Image.new("RGB", (W, H), EM)
d = ImageDraw.Draw(img)

# 대각 그라디언트
for y in range(H):
    t = y / H
    r = int(EM_D[0] + (EM_L[0] - EM_D[0]) * t)
    g = int(EM_D[1] + (EM_L[1] - EM_D[1]) * t)
    b = int(EM_D[2] + (EM_L[2] - EM_D[2]) * t)
    d.line([(0, y), (W, y)], fill=(r, g, b))

# 금빛 광원
glow = Image.new("RGB", (W, H), (0, 0, 0))
gd = ImageDraw.Draw(glow)
gd.ellipse([W - 480, -260, W + 220, 340], fill=(96, 78, 24))
glow = glow.filter(ImageFilter.GaussianBlur(150))
img = Image.blend(img, Image.blend(img, glow, 0.55).point(lambda v: v), 0.55) if False else img
img = Image.composite(Image.new("RGB", (W, H), (72, 58, 18)), img, glow.convert("L").point(lambda v: int(v * 0.55)))
d = ImageDraw.Draw(img)

# 학습지 괘선
for gy in range(96, H, 46):
    d.line([(0, gy), (W, gy)], fill=(24, 82, 72), width=1)

# 노트 여백 세로선
d.line([(96, 0), (96, H)], fill=(120, 74, 80), width=2)

# 상단 kicker
kick = "홍보 시연용 샘플 · 학습지 · 방문교사 · 교육강사 1인 앱"
fk = f_bold(25)
tw = d.textlength(kick, font=fk)
d.rounded_rectangle([72, 58, 72 + tw + 44, 108], radius=25, outline=GOLD, width=2, fill=(16, 66, 58))
d.text((94, 70), kick, font=fk, fill=GOLD2)

# 제목
ft = f_serif(72)
d.text((72, 146), "아이 성향을 읽으면", font=ft, fill=CREAM)
d.text((72, 226), "수업이 달라집니다", font=ft, fill=CREAM)
d.text((72, 306), "6문항 진단 · 무료 체험 1회 · 학부모 카톡 3초", font=f_bold(34), fill=GOLD)

# 4유형 칩
chips = ["① 집중형", "② 탐구형", "③ 감성형", "④ 활동형"]
fc = f_bold(26)
x = 72
for c in chips:
    w = d.textlength(c, font=fc)
    d.rounded_rectangle([x, 388, x + w + 34, 438], radius=14, outline=(150, 165, 155), width=1, fill=(19, 72, 63))
    d.text((x + 17, 399), c, font=fc, fill=(216, 230, 220))
    x += w + 46

# 하단 브랜드
d.line([(72, 486), (W - 72, 486)], fill=(60, 116, 104), width=1)
d.text((72, 508), "wangpro 학습지·방문교사 샘플", font=f_bold(35), fill=CREAM)
d.text((72, 556), "성향진단 · 무료체험 신청문구 · 지인소개 링크 · 순차 연락 명단", font=f_reg(26), fill=(176, 198, 188))

# 오른쪽 학습지 도해
bx, by = 856, 168
d.rounded_rectangle([bx - 16, by - 16, bx + 292, by + 300], radius=28, fill=(11, 48, 42), outline=GOLD, width=2)
# 두 쪽
d.polygon([(bx + 8, by + 40), (bx + 130, by + 10), (bx + 130, by + 232), (bx + 8, by + 264)], fill=(31, 106, 93), outline=GOLD)
d.polygon([(bx + 148, by + 10), (bx + 272, by + 40), (bx + 272, by + 264), (bx + 148, by + 232)], fill=(31, 106, 93), outline=GOLD)
d.line([(bx + 139, by + 6), (bx + 139, by + 238)], fill=GOLD, width=3)
for i in range(4):
    yy = by + 74 + i * 42
    d.line([(bx + 24, yy + 8), (bx + 112, yy - 6)], fill=GOLD2, width=3)
    d.line([(bx + 166, yy - 6), (bx + 252, yy + 8)], fill=GOLD2, width=3)
# 연필
d.line([(bx + 196, by + 300), (bx + 300, by + 120)], fill=ROSE, width=20)
d.line([(bx + 200, by + 292), (bx + 296, by + 124)], fill=(206, 138, 148), width=8)
# 도장 (카드 아래 왼쪽)
sx0, sy0, sx1, sy1 = bx + 4, by + 314, bx + 106, by + 416
d.ellipse([sx0, sy0, sx1, sy1], outline=ROSE, width=5)
d.ellipse([sx0 + 8, sy0 + 8, sx1 - 8, sy1 - 8], outline=ROSE, width=2)
fs = f_bold(40)
tw2 = d.textlength("진단", font=fs)
d.text(((sx0 + sx1) / 2 - tw2 / 2, sy0 + 26), "진단", font=fs, fill=ROSE)

img.save(OUT, optimize=True)
print("og written", os.path.normpath(OUT), img.size)
