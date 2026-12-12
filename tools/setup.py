# -*- coding: utf-8 -*-
"""미니 오락실 조립 스크립트.
_원본/ 에 내려받은 오픈소스 게임을 games/ 로 옮기며 손보고, 직접 만든 게임의 시작 파일과 첫 화면을 만든다.
다시 돌려도 같은 결과가 나온다.  실행:  python tools/setup.py
"""
import io, json, os, re, shutil, sys, time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "_원본")
GAMES = os.path.join(ROOT, "games")

# 파일 주소 뒤에 붙이는 번호. 조립할 때마다 바뀌어서 브라우저가 옛 파일을 붙들고 있지 않게 한다.
V = time.strftime("%y%m%d%H%M")

VIEWPORT ='<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">'

# id, 이름, 그림, 한 줄 설명, 갈래, 배경, 판(board.css) 사용, 출처
LIST = [
    ("bubble", "방울 슈팅", "🐱", "방울을 쏴서 간식을 맞혀요", "슈팅", "sky", False, ""),
    ("breakout", "벽돌 깨기", "🧱", "공을 튕겨 벽돌을 깨요", "슈팅", "", False, "LittleJS"),
    ("match", "색깔 맞추기", "💎", "같은 색 셋을 한 줄로", "퍼즐", "", False, "LittleJS"),
    ("2048", "숫자 합치기", "🔢", "같은 숫자를 합쳐 2048까지", "퍼즐", "", False, "2048"),
    ("memory", "카드 짝 맞추기", "🃏", "같은 동물 두 장 찾기", "퍼즐", "peach", True, ""),
    ("slide", "그림 조각 밀기", "🧩", "조각을 밀어 그림 완성", "퍼즐", "mint", True, ""),
    ("balloon", "풍선 톡톡", "🎈", "40초 동안 풍선 터뜨리기", "순발력", "sky", False, ""),
    ("runner", "토끼 달리기", "🐰", "점프해서 장애물 넘기", "순발력", "sky", False, ""),
    ("snake", "애벌레 키우기", "🐛", "과일을 먹고 길어져요", "순발력", "mint", False, ""),
    ("follow", "따라 해봐요", "🎵", "반짝이는 순서 기억하기", "기억력", "night", True, ""),
    ("merge", "사탕 합치기", "🍬", "같은 사탕을 붙여 키워요", "퍼즐", "peach", False, ""),
    ("jump", "하늘 점프", "🐸", "발판을 밟고 높이 높이", "순발력", "sky", False, ""),
    ("peek", "까꿍 톡톡", "🐹", "고개 내민 친구를 톡!", "순발력", "mint", True, ""),
]

# 큰 게임: 폴더째 따로 만든 게임(자기 index.html 을 가진다). 맨 끝 값이 True(확인 끝남)이고 폴더가 있을 때만 첫 화면에 나온다.
BIG = [
    ("arena", "동물 대전", "🦊", "캐릭터를 골라 겨뤄요", True),
    ("blocks", "블록 세상", "⛏️", "캐고 쌓고 만들어요", True),
    ("obby", "점프 코스", "🚩", "코스를 깨고 직접 만들어요", True),
    ("village", "꼬마 왕국", "🏰", "마을을 키우고 습격해요", True),
    ("swarm", "별빛 용사", "🌟", "몰려오는 장난꾸러기 버티기", True),
    ("kart", "꼬마 카트", "🏎️", "아이템 쓰며 달려요", True),
    ("slope", "펭귄 미끄럼", "🐧", "펭귄이 얼음 언덕을 쭉~", True),
]


def write(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with io.open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write(text)


def read(path):
    with io.open(path, "r", encoding="utf-8") as f:
        return f.read()


def must_replace(text, old, new, label):
    if old not in text:
        print("[FAIL] pattern not found:", label)
        sys.exit(1)
    return text.replace(old, new)


def own_games():
    for gid, name, emoji, desc, kind, bg, board, origin in LIST:
        if origin:
            continue
        css = '<link rel="stylesheet" href="../../shared/kit.css?v=%s">' % V
        if board:
            css += '\n<link rel="stylesheet" href="../../shared/board.css?v=%s">' % V
        write(os.path.join(GAMES, gid, "index.html"), """<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
%s
<title>%s</title>
%s
</head>
<body class="%s">
<script src="../../shared/home.js?v=%s"></script>
<script src="../../shared/kit.js?v=%s"></script>
<script src="game.js?v=%s"></script>
</body>
</html>
""" % (VIEWPORT, name, css, bg, V, V, V))
    print("[OK] own games index.html")


def game_2048():
    src, dst = os.path.join(SRC, "2048"), os.path.join(GAMES, "2048")
    if os.path.isdir(dst):
        shutil.rmtree(dst)
    os.makedirs(dst)
    for d in ("js", "style", "meta"):
        shutil.copytree(os.path.join(src, d), os.path.join(dst, d))
    for f in ("favicon.ico", "LICENSE.txt"):
        shutil.copy2(os.path.join(src, f), dst)
    h = read(os.path.join(src, "index.html"))
    h = must_replace(h, "<html>", '<html lang="ko">', "html tag")
    h = must_replace(h, "<title>2048</title>", "<title>숫자 합치기</title>", "title")
    h = must_replace(h, 'Join the numbers and get to the <strong>2048 tile!</strong>',
                     '화면을 쓸어 같은 숫자를 합쳐요. <strong>2048</strong>까지!', "intro")
    h = must_replace(h, ">New Game<", ">새 게임<", "new game")
    h = must_replace(h, ">Keep going<", ">계속하기<", "keep going")
    h = must_replace(h, ">Try again<", ">다시 하기<", "try again")
    h, n = re.subn(r'<p class="game-explanation">.*?</p>\s*<hr>.*?</p>\s*</div>', '</div>', h, flags=re.S)
    if n != 1:
        print("[FAIL] 2048 footer block"); sys.exit(1)
    h = must_replace(h, "</body>",
                     '  <style>html,body{height:100%;overflow:hidden;overscroll-behavior:none}body{margin:0;padding:0}.container{transform-origin:top center}</style>\n'
                     '  <script>(function(){var c=document.querySelector(".container");function fit(){c.style.transform="none";'
                     'var h=c.offsetHeight,w=c.offsetWidth,H=window.innerHeight,W=window.innerWidth;'
                     'var k=Math.min(1,(H-16)/h,(W-16)/w);c.style.transform="translateY("+Math.max(8,(H-h*k)/2)+"px) scale("+k+")";}'
                     'window.addEventListener("resize",fit);window.addEventListener("orientationchange",function(){setTimeout(fit,200);});fit();setTimeout(fit,300);})();</script>\n'
                     '  <script src="../../shared/home.js?v=' + V + '" data-pos="bl"></script>\n</body>', "body end")
    if re.search(r'(href|src)="(https?:)?//', h):
        print("[FAIL] 2048 still has outside links"); sys.exit(1)
    write(os.path.join(dst, "index.html"), h)
    a = read(os.path.join(src, "js", "html_actuator.js"))
    a = must_replace(a, '"You win!" : "Game over!"', '"성공!" : "게임 끝!"', "2048 message")
    write(os.path.join(dst, "js", "html_actuator.js"), a)
    print("[OK] 2048")


def littlejs():
    lj = os.path.join(SRC, "LittleJS")
    eng = os.path.join(GAMES, "littlejs")
    os.makedirs(eng, exist_ok=True)
    shutil.copy2(os.path.join(lj, "dist", "littlejs.esm.min.js"), eng)
    shutil.copy2(os.path.join(lj, "LICENSE"), os.path.join(eng, "LICENSE"))
    for ex, gid, name in (("breakout", "breakout", "벽돌 깨기"), ("puzzle", "match", "색깔 맞추기")):
        src, dst = os.path.join(lj, "examples", ex), os.path.join(GAMES, gid)
        os.makedirs(dst, exist_ok=True)
        for f in os.listdir(src):
            p = os.path.join(src, f)
            if f == "game.js" and os.path.isfile(os.path.join(dst, f)) and "arcade-art" in read(os.path.join(dst, f)):
                continue  # 그림을 우리가 다시 그린 파일은 원본으로 덮어쓰지 않는다
            if f.endswith(".js"):
                t = read(p)
                t = t.replace("'../../dist/littlejs.esm.js'", "'../littlejs/littlejs.esm.min.js'")
                if "../../dist" in t:
                    print("[FAIL] littlejs import left in", f); sys.exit(1)
                write(os.path.join(dst, f), t)
            elif f != "index.html":
                shutil.copy2(p, dst)
        write(os.path.join(dst, "index.html"), """<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
%s
<title>%s</title>
<style>
html,body{margin:0;overflow:hidden;touch-action:none;overscroll-behavior:none;background:#000}
.turn{display:none;position:fixed;left:0;right:0;bottom:calc(16px + env(safe-area-inset-bottom,0px));text-align:center;color:#fff;font:700 16px system-ui,"Malgun Gothic",sans-serif;pointer-events:none;z-index:9}
@media (orientation:portrait){.turn{display:block}}
</style>
</head>
<body>
<div class="turn">📱 가로로 돌리면 더 크게 보여요</div>
<script src="../../shared/home.js?v=%s"></script>
<script src="game.js?v=%s" type="module"></script>
</body>
</html>
""" % (VIEWPORT, name, V, V))
    print("[OK] littlejs breakout, match")


def pic(gid, emoji):
    """카드 그림: thumbs/<게임>.webp (tools/make_thumbs.py 가 실제 게임 화면을 찍어 만든다) 가 있으면 그것, 없으면 이모지."""
    if os.path.isfile(os.path.join(ROOT, "thumbs", gid + ".webp")):
        return '<img class="th" src="thumbs/%s.webp?v=%s" alt="" loading="eager" decoding="async"><span class="shine"></span>' % (gid, V)
    return '<span class="e">%s</span>' % emoji


def pic_cls(gid):
    return " pic" if os.path.isfile(os.path.join(ROOT, "thumbs", gid + ".webp")) else ""


def launcher():
    cards = []
    for gid, name, emoji, desc, kind, bg, board, origin in LIST:
        cards.append('    <a class="g k-%s%s" href="games/%s/index.html?v=%s">%s<b>%s</b><small>%s</small><i>%s</i></a>'
                     % ({"슈팅": "a", "퍼즐": "b", "순발력": "c", "기억력": "d"}[kind], pic_cls(gid), gid, V, pic(gid, emoji), name, desc, kind))
    big = ['    <a class="g big%s" href="games/%s/index.html?v=%s">%s<b>%s</b><small>%s</small></a>' % (pic_cls(gid), gid, V, pic(gid, emoji), name, desc)
           for gid, name, emoji, desc, ready in BIG if ready and os.path.isfile(os.path.join(GAMES, gid, "index.html"))]
    # 큰 게임이 4개 이상이면 두 줄이 되므로(가로 화면은 한 줄에 다) 구역을 키운다.
    big_cls = "sec-big rows2" if len(big) > 3 else "sec-big"
    big_html = ('<section class="%s">\n  <h2>🌟 큰 게임</h2>\n  <div class="grid">\n%s\n  </div>\n</section>\n' % (big_cls, "\n".join(big))) if big else ""
    write(os.path.join(ROOT, "index.html"), """<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#ffd6e8">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<title>미니 오락실</title>
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icons/icon-192.png">
<link rel="apple-touch-icon" href="icons/icon-192.png">
<link rel="stylesheet" href="shared/home.css?v=%s">
</head>
<body>
<div class="deco" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
<header>
  <h1><span class="joy">🕹️</span> <span class="logo">미니 오락실</span></h1>
  <p>하고 싶은 게임을 골라요</p>
  <nav id="top" hidden><button type="button" id="me" hidden></button><a href="rank.html" id="rank" hidden>🏆 등수판</a><button type="button" id="inst" hidden>📲 앱 설치</button></nav>
</header>
<main>
%s<section class="sec-mini" style="--pc:%d;--lc:%d">
  <h2>🎲 미니 게임</h2>
  <div class="grid">
%s
  </div>
</section>
</main>
<footer><a href="credits.html">만든 사람들 · 라이선스</a></footer>
<script src="shared/rank.js?v=%s"></script>
<script>
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
// 이름 단추와 등수판: 같이 쓰는 저장소가 있을 때만 보인다. 들어올 때마다 이 기기의 기록을 올린다.
(function () {
  if (!window.Net || !Net.ok) return;
  var me = document.getElementById('me');
  function label() { var m = Net.me(); me.textContent = m.name ? m.emoji + ' ' + m.name : '👤 이름 정하기'; }
  me.addEventListener('click', function () { Rank.askName(label); });
  me.hidden = false;
  document.getElementById('rank').hidden = false;
  document.getElementById('top').hidden = false;
  label();
  Rank.sync();
})();
</script>
<script src="shared/install.js?v=%s"></script>
</body>
</html>
""" % (V, big_html, 3 if len(cards) > 10 else 2, max(5, (len(cards) + 1) // 2), "\n".join(cards), V, V))
    write(os.path.join(ROOT, "manifest.webmanifest"), json.dumps({
        "name": "미니 오락실", "short_name": "미니 오락실", "id": "./index.html", "lang": "ko",
        "start_url": "./index.html", "scope": "./", "orientation": "any",
        "display": "standalone", "background_color": "#ffd6e8", "theme_color": "#ffd6e8",
        "icons": [{"src": "icons/icon-192.png", "sizes": "192x192", "type": "image/png"},
                  {"src": "icons/icon-512.png", "sizes": "512x512", "type": "image/png"}],
    }, ensure_ascii=False, indent=2))
    print("[OK] launcher, manifest, big games:", len(big))


def icons():
    try:
        from PIL import Image, ImageDraw
    except ImportError:
        print("[WARN] PIL missing, icons skipped"); return
    for size in (192, 512):
        s = size / 192.0
        im = Image.new("RGB", (size, size), "#ffd6e8")
        d = ImageDraw.Draw(im)
        d.rounded_rectangle([28 * s, 60 * s, 164 * s, 140 * s], radius=36 * s, fill="#ffffff")
        d.rectangle([52 * s, 92 * s, 92 * s, 108 * s], fill="#ff8fb1")
        d.rectangle([64 * s, 80 * s, 80 * s, 120 * s], fill="#ff8fb1")
        d.ellipse([112 * s, 78 * s, 134 * s, 100 * s], fill="#7cc8ff")
        d.ellipse([130 * s, 100 * s, 152 * s, 122 * s], fill="#ffd24d")
        os.makedirs(os.path.join(ROOT, "icons"), exist_ok=True)
        im.save(os.path.join(ROOT, "icons", "icon-%d.png" % size))
    print("[OK] icons")


def add_gate():
    """모든 화면의 <head> 맨 앞에 검색 차단 표시, 가족 암호 화면(shared/gate.js), 같이 쓰는 저장소 도구(shared/net.js)를 끼운다.
    다시 돌려도 한 번만 들어간다."""
    pages = [(os.path.join(ROOT, "index.html"), "shared/"), (os.path.join(ROOT, "credits.html"), "shared/"),
             (os.path.join(ROOT, "rank.html"), "shared/")]
    for gid in sorted(os.listdir(GAMES)):
        p = os.path.join(GAMES, gid, "index.html")
        if os.path.isfile(p):
            pages.append((p, "../../shared/"))
    n = 0
    for p, rel in pages:
        t = read(p)
        t = re.sub(r'\n?<!--gate-->.*?<!--/gate-->', '', t, flags=re.S)
        tag = '\n<!--gate--><meta name="robots" content="noindex,nofollow"><script src="%sgate.js?v=%s"></script><script src="%snet-config.js?v=%s"></script><script src="%snet.js?v=%s"></script><script src="%sfit.js?v=%s"></script><script src="%smusic.js?v=%s"></script><link rel="icon" href="%s../icons/icon-192.png"><!--/gate-->' % (rel, V, rel, V, rel, V, rel, V, rel, V, rel)
        t, k = re.subn(r'(<head[^>]*>)', lambda m: m.group(1) + tag, t, count=1)
        if k != 1:
            print("[FAIL] no <head> in", os.path.relpath(p, ROOT).encode("ascii", "replace").decode()); sys.exit(1)
        write(p, t)
        n += 1
    print("[OK] gate tag in", n, "pages")


if __name__ == "__main__":
    own_games()
    game_2048()
    littlejs()
    launcher()
    icons()
    add_gate()
    print("[OK] done")
