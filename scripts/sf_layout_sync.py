"""샌프란시스코 소식지 표 칸을 읽어 교회 Apps Script(시트)로 보낸다. GitHub Actions에서 실행(무료).

1) churches.js 의 sf.API_URL 에서 최근 주 목록과 원본 PDF(fileUrl)를 받는다.
2) 공개 링크 PDF를 내려받아 sf_layout.py 로 표 칸(주간·월간 계획, 이번주·다음주 봉사)을 읽는다.
3) 같은 주소로 POST. Apps Script는 낱말이 그 주 원문에 있는지 확인하고, 사무실이 고친 칸은 건드리지 않는다.
결과에 이름이 들어 있으므로 저장소에는 아무것도 남기지 않는다(로그에도 내용은 찍지 않음).
"""
import json
import os
import re
import sys
import tempfile
import urllib.request

sys.path.insert(0, os.path.dirname(__file__))
import sf_layout  # noqa: E402

ROOT = os.path.join(os.path.dirname(__file__), '..')


def api_url():
    src = open(os.path.join(ROOT, 'churches.js'), encoding='utf-8').read()
    block = src[src.index('    sf: {'):]
    m = re.search(r"API_URL:\s*'([^']+)'", block[:block.index('\n    lv:')])
    return m.group(1) if m else ''


def get_json(url):
    with urllib.request.urlopen(url, timeout=60) as r:
        return json.loads(r.read().decode('utf-8'))


def post_json(url, body):
    req = urllib.request.Request(url, data=json.dumps(body, ensure_ascii=False).encode('utf-8'),
                                 headers={'Content-Type': 'application/json'}, method='POST')
    # Apps Script는 302로 결과 주소를 돌려준다. urllib는 302 뒤를 GET으로 따라가므로 그대로 결과를 받는다.
    with urllib.request.urlopen(req, timeout=120) as r:
        return json.loads(r.read().decode('utf-8'))


def main():
    url = api_url()
    if not url:
        print('sf.API_URL 없음'); return 0
    first = get_json(url)
    weeks = (first.get('weeks') or [])[:3]
    fails = 0
    for w in weeks:
        b = (first if (first.get('bulletin') or {}).get('date') == w else get_json(url + '?week=' + w)).get('bulletin') or {}
        file_url = ((b.get('ko') or {}).get('fileUrl')) or ((b.get('en') or {}).get('fileUrl')) or ''
        m = re.search(r'/d/([\w-]+)', file_url)
        if not m:
            print(w, '원본 없음'); continue
        fid = m.group(1)
        with tempfile.TemporaryDirectory() as d:
            path = os.path.join(d, 'b.pdf')
            urllib.request.urlretrieve('https://drive.usercontent.google.com/download?id=' + fid + '&export=download', path)
            with open(path, 'rb') as f:
                if f.read(5) != b'%PDF-':
                    print(w, 'PDF 아님(공유 설정 확인)'); fails += 1; continue
            data = sf_layout.parse(path, w)
        counts = {l: {k: len(v) for k, v in data[l].items()} for l in data}
        res = post_json(url, {'week': w, 'fileId': fid, 'data': data})
        print(w, '읽은 줄 수', json.dumps(counts, ensure_ascii=False), '→', json.dumps(res, ensure_ascii=False))
        if not res.get('ok'):
            fails += 1
    return 1 if fails else 0


if __name__ == '__main__':
    sys.exit(main())
