#!/usr/bin/env python3
"""배포 전 정적 검사: JS 문법, JSON 형식, HTML·매니페스트가 가리키는 파일 존재 여부.

HTML은 <script> 안의 인라인 코드도 검사한다. onclick= 같은 속성 속 코드는 검사하지 않는다.

사용법: python3 scripts/check.py  (저장소 루트에서, node 필요)
"""
import json
import posixpath
import subprocess
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parent.parent
JS_TYPES = ("", "text/javascript", "application/javascript", "module")
JSON_TYPES = ("application/json", "application/ld+json", "importmap")


class Refs(HTMLParser):
    def __init__(self):
        super().__init__()
        self.refs = []
        self.base = ""
        self.scripts = []  # (type, 시작 줄, 코드)
        self.script_type = None  # 인라인 <script> 안에 있을 때만 문자열

    def handle_starttag(self, tag, attrs):
        if tag == "script" and "src" not in dict(attrs):
            self.script_type = (dict(attrs).get("type") or "").strip().lower()
        for name, value in attrs:
            if not value:
                continue
            if tag == "base" and name == "href":
                self.base = value
            elif name in ("src", "href"):
                self.refs.append(value)


    def handle_data(self, data):
        if self.script_type is not None:
            self.scripts.append((self.script_type, self.getpos()[0], data))

    def handle_endtag(self, tag):
        if tag == "script":
            self.script_type = None


def js_error(code, module=False):
    """문법 오류가 있으면 node의 메시지, 없으면 None."""
    args = ["node", "--input-type=module"] if module else ["node"]
    result = subprocess.run([*args, "--check", "-"], input=code, capture_output=True)
    return result.stderr.decode(errors="replace").strip() if result.returncode else None


def missing(source, ref, base=""):
    """ref가 저장소 안의 파일을 가리키는데 그 파일이 없으면 True."""
    url = urlsplit(ref)
    if url.scheme or url.netloc or not url.path or url.path.startswith("/"):
        return False
    folder = posixpath.join(posixpath.dirname(source), base)
    target = ROOT / posixpath.normpath(posixpath.join(folder, unquote(url.path)))
    if target.is_dir():
        target = target / "index.html"
    return not target.is_file()


def main():
    files = subprocess.run(
        ["git", "ls-files", "-z", "--cached", "--others", "--exclude-standard"],
        cwd=ROOT, check=True, capture_output=True, text=True,
    ).stdout.split("\0")
    errors = []
    count = 0
    for name in filter(None, files):
        path = ROOT / name
        if not path.is_file():
            continue
        suffix = path.suffix
        if suffix in (".js", ".gs"):
            # .gs는 node가 확장자를 모르므로 표준 입력으로 넘긴다
            error = js_error(path.read_bytes())
            if error:
                errors.append(f"{name}: JS 문법 오류\n{error}")
        elif suffix in (".json", ".webmanifest"):
            try:
                data = json.loads(path.read_text(encoding="utf-8-sig"))
            except ValueError as e:
                errors.append(f"{name}: JSON 오류: {e}")
            else:
                if suffix == ".webmanifest":
                    for icon in data.get("icons", []):
                        if missing(name, icon.get("src", "")):
                            errors.append(f"{name}: 없는 파일 {icon['src']}")
        elif suffix == ".html":
            parser = Refs()
            parser.feed(path.read_text(encoding="utf-8"))
            for ref in parser.refs:
                if missing(name, ref, parser.base):
                    errors.append(f"{name}: 없는 파일 {ref}")
            for kind, line, code in parser.scripts:
                if kind in JS_TYPES:
                    # 앞을 빈 줄로 채워 오류의 줄 번호를 HTML 파일과 맞춘다
                    error = js_error(("\n" * (line - 1) + code).encode(), kind == "module")
                    if error:
                        errors.append(f"{name}: 인라인 JS 문법 오류\n{error}")
                elif kind in JSON_TYPES:
                    try:
                        json.loads(code)
                    except ValueError as e:
                        errors.append(f"{name}: {line}번째 줄 인라인 JSON 오류: {e}")
        else:
            continue
        count += 1

    for error in errors:
        print(error)
    print(f"검사한 파일 {count}개, 오류 {len(errors)}개")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
