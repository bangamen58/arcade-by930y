# -*- coding: utf-8 -*-
"""가족 암호를 정한다. 암호 자체는 파일에 남기지 않고, 소금값과 섞어 만든 지문(SHA-256)만 shared/gate.js 에 쓴다.
실행:  python tools/gate.py 123456     (숫자 6자리)
       python tools/gate.py --off      (암호 화면 끄기)
"""
import hashlib, io, os, re, secrets, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PATH = os.path.join(ROOT, "shared", "gate.js")


def main():
    if len(sys.argv) != 2:
        print("[FAIL] usage: python tools/gate.py <6 digits> | --off")
        sys.exit(1)
    arg = sys.argv[1]
    if arg == "--off":
        salt, digest = "", ""
    else:
        if not re.fullmatch(r"[0-9]{6}", arg):
            print("[FAIL] code must be 6 digits")
            sys.exit(1)
        salt = secrets.token_hex(8)
        digest = hashlib.sha256((salt + arg).encode("utf-8")).hexdigest()
    with io.open(PATH, "r", encoding="utf-8") as f:
        text = f.read()
    new, n = re.subn(r'var KEY = \{salt:"[0-9a-f]*",hash:"[0-9a-f]*"\};',
                     'var KEY = {salt:"%s",hash:"%s"};' % (salt, digest), text)
    if n != 1:
        print("[FAIL] KEY line not found in gate.js")
        sys.exit(1)
    with io.open(PATH, "w", encoding="utf-8", newline="\n") as f:
        f.write(new)
    print("[OK] gate", "off" if not digest else "set")


if __name__ == "__main__":
    main()
