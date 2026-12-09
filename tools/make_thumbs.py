# -*- coding: utf-8 -*-
"""첫 화면 카드에 넣을 게임 화면 그림을 만든다.
쓰는 법: python tools/make_thumbs.py <게임id>=<화면 그림.png>[@x,y,w,h] ...
  화면 그림에서 (x,y,w,h) 를 잘라(없으면 가운데를 4:3 으로) 360x270 webp 로 thumbs/<게임id>.webp 에 저장한다.
  만든 뒤 python tools/setup.py 를 돌리면 카드에 들어간다."""
import os, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "thumbs")
W, H = 360, 270


def main():
    os.makedirs(OUT, exist_ok=True)
    for a in sys.argv[1:]:
        gid, src = a.split("=", 1)
        box = None
        if "@" in src:
            src, b = src.rsplit("@", 1)
            x, y, w, h = [int(v) for v in b.split(",")]
            box = (x, y, x + w, y + h)
        im = Image.open(src).convert("RGB")
        if not box:
            iw, ih = im.size
            if iw * H > ih * W:
                w = ih * W // H; box = ((iw - w) // 2, 0, (iw - w) // 2 + w, ih)
            else:
                h = iw * H // W; box = (0, (ih - h) // 2, iw, (ih - h) // 2 + h)
        im = im.crop(box).resize((W, H), Image.LANCZOS)
        p = os.path.join(OUT, gid + ".webp")
        im.save(p, "WEBP", quality=82, method=6)
        print("[OK]", gid, os.path.getsize(p), "bytes")


if __name__ == "__main__":
    main()
