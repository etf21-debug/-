#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""생성된 아이콘을 5개 사이트 폴더 + 루트 포털에 설치하고 manifest.json 을 쓴다."""
import json, os, shutil
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "gh-yeosu-umilynn"))
ROOT = os.path.abspath(os.path.join(HERE, "..", "gh-root"))

SITES = {
    "umilynn": dict(dest=REPO,
                    name="여수 소제지구 중흥S-클래스 우미린 분양",
                    short_name="우미린 분양",
                    theme="#0B3B2E",
                    desc="계약금 1,000만 원 · 중도금 전액 무이자 · 분양가 상한제. 여수 소제지구 중흥S-클래스 우미린 방문예약과 분양 조건."),
    "deck": dict(dest=os.path.join(REPO, "deck"),
                 name="여수 우미린 상담 브리핑북",
                 short_name="우미린 브리핑",
                 theme="#064E3B",
                 desc="여수 소제지구 중흥S-클래스 우미린 1:1 상담 브리핑북 — 혜택·자금·입지·방문예약."),
    "jangmi": dict(dest=os.path.join(REPO, "jangmi"),
                   name="장미부동산 여수 아파트 매물",
                   short_name="장미부동산",
                   theme="#881337",
                   desc="장미공인중개사사무소 061-684-2220 · 여수 아파트 매매·전세·분양권 매물 안내."),
    "etf21": dict(dest=os.path.join(REPO, "etf21"),
                  name="wangpro 복리 연구소",
                  short_name="복리 연구소",
                  theme="#0F172A",
                  desc="나스닥100·TQQQ·미국채 적립식 복리 계산기(교육용, 투자 권유 아님)."),
    "stock-fortune": dict(dest=os.path.join(REPO, "stock-fortune"),
                          name="wangpro AI 주역 주식운세",
                          short_name="주역 운세",
                          theme="#0A2E24",
                          desc="내 사주 오행·64괘와 4대국 지수 차트로 보는 오늘의 적립 태도."),
    "portal": dict(dest=ROOT,
                   name="여수 소제지구 우미린 분양 포털",
                   short_name="분양 포털",
                   theme="#2C2214",
                   desc="분양 안내·상담 브리핑북·여수 아파트 매물판·복리 계산기·AI 주역 주식운세를 한 곳에서."),
}


def maskable(src, size, dst):
    """가운데 78%로 줄여 안전영역을 확보한 마스커블 아이콘 (테두리 없이 feather 처리)"""
    from PIL import ImageFilter
    im = Image.open(src).convert("RGB")
    base = im.resize((size, size), Image.LANCZOS)
    bg = base.filter(ImageFilter.GaussianBlur(size * 0.12))
    inner = int(round(size * 0.78))
    art = im.resize((inner, inner), Image.LANCZOS)
    mask = Image.new("L", (size, size), 0)
    m = int(size * 0.055)
    ImageDraw.Draw(mask).rounded_rectangle([m, m, size - m, size - m],
                                           radius=int(size * 0.09), fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(size * 0.02))
    off = (size - inner) // 2
    canvas = bg.copy()
    canvas.paste(art, (off, off), mask.crop((off, off, off + inner, off + inner)))
    canvas.save(dst, optimize=True)


def main():
    for key, cfg in SITES.items():
        src = os.path.join(HERE, "out", key)
        dst = cfg["dest"]
        assert os.path.isdir(dst), dst
        for f in ("icon-512.png", "icon-192.png", "apple-touch-icon.png", "favicon.ico"):
            shutil.copyfile(os.path.join(src, f), os.path.join(dst, f))
        for f in ("icon-512-maskable.png", "icon-192-maskable.png"):
            shutil.copyfile(os.path.join(src, f), os.path.join(dst, f))

        manifest = {
            "name": cfg["name"],
            "short_name": cfg["short_name"],
            "description": cfg["desc"],
            "lang": "ko",
            "dir": "ltr",
            "start_url": "./",
            "scope": "./",
            "id": "./",
            "display": "standalone",
            "display_override": ["standalone", "minimal-ui"],
            "orientation": "portrait",
            "background_color": cfg["theme"],
            "theme_color": cfg["theme"],
            "icons": [
                {"src": "./icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any"},
                {"src": "./icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any"},
                {"src": "./icon-192-maskable.png", "sizes": "192x192", "type": "image/png", "purpose": "maskable"},
                {"src": "./icon-512-maskable.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"},
            ],
        }
        with open(os.path.join(dst, "manifest.json"), "w", encoding="utf-8") as fh:
            json.dump(manifest, fh, ensure_ascii=False, indent=2)
            fh.write("\n")
        print("installed:", dst)


if __name__ == "__main__":
    main()
