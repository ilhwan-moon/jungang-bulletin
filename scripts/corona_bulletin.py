#!/usr/bin/env python3
"""코로나교회 소식지(Word)를 읽어 data/corona/bulletins.json 을 만든다. GitHub Actions에서 실행(무료, 표준 라이브러리만).

1) 교회가 링크로 공개한 드라이브 폴더의 KR·EN·CN·SP 하위 폴더에서 `MMDD + 언어.docx`(예: 1220KR.docx, 중국어는 1220CH.docx)를 찾는다.
2) 제목 칸(◀ … ▶)마다 나눠 앱이 쓰는 칸으로 옮긴다. 번역하거나 지어내지 않고 원문에 있는 글만 쓴다.
3) 언어별로 따로 저장한다. 그 주에 없는 언어는 비워 두고, 앱이 "다른 언어로 보여 드립니다" 안내를 띄운다.

개인정보·계좌: 헌금 안내(Venmo·Zelle)와 담임목사 연락처 칸은 읽지 않는다. 다른 칸에 전화·이메일·계좌가 섞여 있으면 지운다.
드라이브에는 쓰지 않는다(공유 설정도 그대로).

사용: python3 scripts/corona_bulletin.py [--local 폴더]   (--local: 내려받아 둔 docx로 시험)
"""
import html
import io
import json
import os
import re
import sys
import unicodedata
import urllib.request
import xml.etree.ElementTree as ET
import zipfile
from datetime import date, datetime, timedelta, timezone

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'data', 'corona', 'bulletins.json')
FOLDER = '1gyAwWfJhyqiVD__JstFLS154bhNysDDC'
# 폴더 이름과 파일 끝 글자가 다를 수 있다(중국어: 폴더 CN, 파일 CH)
SUFFIX = {'KR': 'ko', 'KO': 'ko', 'EN': 'en', 'CH': 'zh', 'CN': 'zh', 'SP': 'es', 'ES': 'es'}
FILE_RE = re.compile(r'^(\d{2})(\d{2})\s*[_-]?\s*(KR|KO|EN|CH|CN|SP|ES)\s*\.docx$', re.I)
CHURCH = {'ko': '코로나교회', 'en': 'Corona Church', 'zh': '科罗娜教会', 'es': 'Iglesia de Corona'}
UA = 'Mozilla/5.0 (compatible; church-bulletin)'
MAX_WEEKS = 30

W = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'

# 칸 제목 → 종류. offering(헌금 계좌)은 일부러 버린다.
SECTIONS = [
    ('offering', r'헌금|offering|奉献|ofrenda'),
    ('memory', r'성구\s*암송|memoriz|背诵|memoria'),
    ('phrase', r'한마디|phrase|每周一句|vocabulario'),
    ('month', r'월간|monthly|月计划|plan del mes'),
    ('serve', r'봉사당번|청소|cleaning|清洁|limpieza'),
    ('events', r'서부교제|west coast|西海岸|costa oeste'),
    ('times', r'말씀\s*및\s*교제|fellowship schedule|聚会时间|horario'),
    ('word', r'말씀과\s*찬송|word and hymn|今日话语|serm[oó]n de hoy'),
    ('news', r'교회\s*소식|church news|教会消息|anuncios'),
    ('slogan', r'슬로건|slogan|标语|eslogan'),
]
# 전각 글자·여러 줄표를 같은 길이의 보통 글자로 바꿔 놓고 찾는다(원문의 다른 글자는 그대로 둔다)
PLAIN = {c: c - 0xFEE0 for c in range(0xFF01, 0xFF5F)}
PLAIN.update({ord(c): '-' for c in '‐‑‒–—―−·•・'})
PRIVATE_RE = re.compile(
    r'\S+@\S+\.\S+|(?<!\w)@[\w-]{2,}'
    r'|\+?(?<!\d)(?:1[\s.-]{0,3})?\(?\d{3}\)?[\s.-]{0,3}\d{3,4}[\s.-]{0,3}\d{4}(?!\d)'
    r'|(?:venmo|zelle|cash\s?app|paypal)\b[^,;|]*|(?:벤모|젤)[\s:]*(?=[@\d])[^,;|]*|pay\s+to\s*:[^,;|]*'
    r'|(?:계좌|account|routing|账号|cuenta)\s*(?:번호|number|no\.?)?\s*[:#]?\s*\d[\d\s-]{5,}', re.I)
# 헌금 안내 제목이 ◀ ▶ 없이 보통 글로 적혀 있어도 그 아래는 읽지 않는다
OFFERING_LINE = re.compile(r'^\W*(?:헌금\s*안내|offering\s+guide|奉献指南|gu[ií]a\s+de\s+ofrendas?)\W*$', re.I)
WARNINGS = []      # 올리기는 하되 사람이 봐야 하는 것(끝날 때 실패로 표시)


def warn(*a):
    WARNINGS.append(' '.join(map(str, a)))
    print('확인 필요:', *a, file=sys.stderr)



# ── Word 읽기 ──
def local(e):
    return e.tag.rsplit('}', 1)[-1]


def clean(s):
    s = re.sub('[\ue000-\uf8ff\u200b-\u200f\ufeff]', '', s)          # 그림 글자(사용자 정의 영역)·보이지 않는 글자
    s = re.sub('[\u2e80-\u2fdf]', lambda m: unicodedata.normalize('NFKC', m.group(0)), s)  # 부수 글자 ⾥ → 里
    return re.sub(r'[ \t\u00a0\u3000]+', ' ', s).strip()


def para_text(p):
    out = []

    def walk(e):
        for c in e:
            t = local(c)
            if t in ('Fallback', 'txbxContent', 'del'):
                continue
            if t == 't':
                out.append(c.text or '')
            elif t in ('br', 'cr', 'tab'):
                out.append(' ')
            else:
                walk(c)
    walk(p)
    return clean(''.join(out))


def blocks(root):
    """문서 순서대로 ('p', 글) / ('box', [글…]) / ('tbl', [[칸[글…]…]…])"""
    out = []

    def boxes(e):
        for c in e:
            t = local(c)
            if t == 'Fallback':
                continue
            if t == 'txbxContent':
                out.append(('box', [x for x in (para_text(p) for p in c.iter(W + 'p')) if x]))
            else:
                boxes(c)

    def walk(e):
        for c in e:
            t = local(c)
            if t == 'Fallback':
                continue
            if t == 'p':
                s = para_text(c)
                if s:
                    out.append(('p', s))
                boxes(c)
            elif t == 'tbl':
                rows = []
                for tr in c.iter(W + 'tr'):
                    rows.append([[x for x in (para_text(p) for p in tc.iter(W + 'p')) if x] for tc in tr.iter(W + 'tc')])
                out.append(('tbl', rows))
            else:
                walk(c)
    walk(root)
    return out


def sections(root):
    """제목(◀ … ▶) 뒤에 오는 글과 표를 종류별로 모은다. 제목이 아닌 글상자(표지·담임 연락처)가 나오면 그 칸은 끝난다."""
    res, cur = {}, None
    for kind, val in blocks(root):
        head = ' '.join(val) if kind == 'box' else val if kind == 'p' else ''
        m = re.match(r'^◀\s*(.+?)\s*▶$', head)
        if m:
            name = next((k for k, rx in SECTIONS if re.search(rx, m.group(1), re.I)), None)
            if not name:
                warn('모르는 칸 제목(건너뜀)', m.group(1))
            cur = res.setdefault(name, {'title': m.group(1), 'p': [], 'tbl': []}) if name else None
        elif kind == 'box' or (kind == 'p' and OFFERING_LINE.match(val)):
            cur = None
        elif cur is not None:
            cur['p' if kind == 'p' else 'tbl'].append(val)
    return res


# ── 성경 구절 표기: 언어마다 온전한 책 이름으로(bible.js 표 사용) ──
def load_books():
    src = open(os.path.join(ROOT, 'bible.js'), encoding='utf-8').read()
    return [re.findall(r"'([^']*)'", m) for m in re.findall(r"\[('[^\]\n]*')\]", src[src.index('var BOOKS'):src.index('function key')])]


BOOKS = load_books()
COL = {'ko': 2, 'en': 0, 'es': 4, 'zh': 5}
ALIAS = {'rom': 'Romans', 'matt': 'Matthew', 'mt': 'Matthew', 'jn': 'John', 'lk': 'Luke', 'mk': 'Mark', 'ps': 'Psalm', 'psalms': 'Psalm',
         'salmo': 'Psalm', 'phil': 'Philippians', 'gen': 'Genesis', 'ex': 'Exodus', 'isa': 'Isaiah', 'jer': 'Jeremiah', 'heb': 'Hebrews',
         'rev': 'Revelation', 'eph': 'Ephesians', 'gal': 'Galatians', 'col': 'Colossians', 'prov': 'Proverbs', '1cor': '1 Corinthians',
         '2cor': '2 Corinthians', '1thess': '1 Thessalonians', '2thess': '2 Thessalonians', '1tim': '1 Timothy', '2tim': '2 Timothy',
         '1pet': '1 Peter', '2pet': '2 Peter', 'josh': 'Joshua', 'deut': 'Deuteronomy'}


def bkey(s):
    s = unicodedata.normalize('NFD', s.lower())
    s = ''.join(c for c in s if not '\u0300' <= c <= '\u036f')
    s = re.sub(r'^(?:san|s\.)\s*', '', s.strip())
    return re.sub(r'[\s.:：]', '', unicodedata.normalize('NFC', s))


INDEX = {bkey(n): i for i, b in enumerate(BOOKS) for n in b}
INDEX.update({k: next(i for i, b in enumerate(BOOKS) if b[0] == v) for k, v in ALIAS.items()})


def parse_ref(s):
    """'눅: 2:8-11' / 'S. Lucas 2:8-11' / '约翰福音14：1-3' → (책 번호, '2:8-11'). 모르면 None"""
    s = s.replace('：', ':').replace('，', ',')
    m = re.match(r'^\s*((?:[1-3]\s*)?[^\d]+?)\s*:?\s*(\d{1,3}\s*:\s*\d{1,3}(?:\s*[-–~]\s*\d{1,3}(?:\s*:\s*\d{1,3})?)?)\s*$', s)
    if not m or bkey(m.group(1)) not in INDEX:
        return None
    return INDEX[bkey(m.group(1))], re.sub(r'\s+', '', m.group(2)).replace('–', '-').replace('~', '-')


def show_ref(s, lang):
    r = parse_ref(s)
    return BOOKS[r[0]][COL[lang]] + ' ' + r[1] if r else s.strip()


PAREN_REF = re.compile(r'\s*[(（]\s*([^()（）]*\d\s*[:：]\s*\d[^()（）]*)\s*[)）]\s*$')


# ── 칸별 분석 ──
def parse_word(sec, lang):
    out, hymns = {}, []
    text = sec['p']
    if text:
        first, rest = text[0], text[1:]
        if rest and not PAREN_REF.search(first) and PAREN_REF.fullmatch(rest[0]):
            first, rest = first + ' ' + rest[0], rest[1:]
        m = PAREN_REF.search(first)
        if m:
            out['scripture'] = show_ref(m.group(1), lang)
            first = first[:m.start()]
        out['sermonTitle'] = first.strip().strip('“”"¨\'').strip()
        for line in rest:
            m = re.match(r'^(?:강사|설교|preacher|speaker|讲道者|conferenciante|predicador)\s*[:：]\s*(.+)$', line, re.I)
            if m:
                out['preacher'] = m.group(1).strip()
            else:
                hymns += [re.sub(r'\s+([:：])', r'\1', x.strip()) for x in re.split(r'[|ㅣ│]', line) if x.strip()]
    if hymns:
        out['hymns'] = hymns
    return out


def parse_memory(sec, lang, sunday):
    """'지난주(12/13) – 소망에 대하여' 줄의 날짜로 지난주·이번 주·다음 주를 정한다."""
    out, key = {}, None
    body = {}
    for line in sec['p']:
        h = re.match(r'^[^()（）]{1,30}[(（]\s*(\d{1,2})\s*/\s*(\d{1,2})\s*[)）]\s*[-–—]?\s*(.*)$', line)
        if h:
            d = near_date(int(h.group(1)), int(h.group(2)), sunday)
            key = {-7: 'memoryLast', 0: 'memoryVerse', 7: 'memoryNext'}.get((d - sunday).days) if d else None
            if key == 'memoryVerse' and h.group(3):
                out['memoryVerseTheme'] = h.group(3).strip()
        elif key:
            body.setdefault(key, []).append(line)
    for key, lines in body.items():
        t = ' '.join(lines)
        ref = ''
        m = re.match(r'^【([^】]+)】\s*', t)
        if m:
            ref, t = m.group(1), t[m.end():]
        else:
            m = PAREN_REF.search(t)
            if m:
                ref, t = m.group(1), t[:m.start()]
        t = t.strip()
        if t[:1] == '“' and '”' not in t:      # 닫는 따옴표가 빠진 원문
            t = t[1:]
        out[key + 'Text'] = t
        if ref:
            out[key + 'Ref'] = show_ref(ref, lang)
    return out


def is_title(s):
    return len(s) <= 40 and not re.search(r'[.。!！?？,，:：]\s*$|[요다]$', s)


def parse_news(sec):
    items = []
    p = sec['p']
    i = 0
    while i < len(p):
        if is_title(p[i]) and i + 1 < len(p) and not is_title(p[i + 1]):
            items.append([p[i], []])
        elif items:
            items[-1][1].append(p[i])
        else:
            items.append(['', [p[i]]])
        i += 1
    return [' — '.join(x for x in (t, ' '.join(b)) if x) for t, b in items]


def parse_slogan(sec):
    out = []
    for line in sec['p']:
        m = re.match(r'^[<＜]\s*(.+?)\s*[>＞]$', line)
        if m:
            out.append([m.group(1), []])
        elif out:
            out[-1][1].append(re.sub(r'(\d)\s*[:：]\s*(\d)', r'\1:\2', line))
    return [t + ' — ' + ' '.join(b) for t, b in out if b]


def parse_phrase(sec):
    rows = []
    for line in sec['p']:
        if re.match(r'^[^:：]{2,25}[:：]\s*\S', line):
            rows.append(line)
        elif rows and re.match(r'^\(.*\)$', line):
            rows[-1] += ' ' + line
    return [sec['title'] + ' — ' + ' · '.join(rows)] if rows else []


def near_date(mo, da, base):
    best = None
    for y in (base.year - 1, base.year, base.year + 1):
        try:
            d = date(y, mo, da)
        except ValueError:
            continue
        if best is None or abs((d - base).days) < abs((best - base).days):
            best = d
    return best


def parse_month(sec, sunday):
    """달력 칸: 날짜는 칸 위치가 아니라 숫자 순서로 읽는다(이틀짜리 칸이 합쳐져도 밀리지 않게)."""
    out, y, mo, last = [], sunday.year, sunday.month, 0
    for tbl in sec['tbl']:
        for row in tbl:
            for cell in row:
                if not cell:
                    continue
                m = re.match(r'^(?:(\d{1,2})\s*/\s*)?(\d{1,2})(?:\s*[-~–]\s*\d{1,2})?\b\s*(.*)$', cell[0])
                if not m:
                    continue
                da = int(m.group(2))
                if m.group(1):
                    mo = int(m.group(1))
                elif last and da < last:
                    mo = mo % 12 + 1
                last = da
                lines = ([m.group(3)] if m.group(3) else []) + cell[1:]
                ev = []
                span = any(re.search(r'\d\s*[~～-]\s*\d', x) for x in lines)      # 여러 날 행사는 칸 전체가 한 행사
                for x in lines:
                    if ev and (span or re.match(r'^[(（/]', x)):
                        ev[-1] += ('' if x[0] in '（/' else ' ') + x
                    else:
                        ev.append(x)
                out += ['%d/%d | %s' % (mo, da, x.replace('|', '/')) for x in ev]
    return out


def parse_events(sec):
    out = []
    for tbl in sec['tbl']:
        if len(tbl) < 3:
            continue
        heads = [' '.join(c) for c in tbl[0]]
        for row in tbl[2:]:
            cells = [' '.join(c) for c in row]
            for k, head in enumerate(heads):
                pair = [x for x in cells[k * 2:k * 2 + 2] if x]
                if pair:
                    # 연도가 적혀 있지 않아 달력에 넣지 않고 원문 날짜 그대로 알린다
                    out.append(head + ' — ' + ' '.join(pair))
    return out


def parse_serve(sec, sunday):
    out = {}
    for tbl in sec['tbl']:
        heads = [' '.join(c) for c in tbl[0]]
        for row in tbl[1:]:
            m = re.match(r'^(\d{1,2})\s*/\s*(\d{1,2})$', ' '.join(row[0])) if row else None
            d = near_date(int(m.group(1)), int(m.group(2)), sunday) if m else None
            if not d:
                continue
            for k in range(1, min(len(row), len(heads))):
                notes = [x.lstrip('*＊ ') for x in row[k] if x[:1] in '*＊']
                txt = re.sub(r'\s*/\s*', ' / ', ' '.join(x for x in row[k] if x[:1] not in '*＊')).strip()
                if notes and d == sunday:
                    out['fellowship'] = ' '.join(notes)
                if not txt:
                    continue
                gap = (d - sunday).days
                if gap == 0:
                    out.setdefault('volunteers', []).append(heads[k] + ' | ' + txt)
                elif gap == 7:
                    out.setdefault('volunteersNext', []).append(heads[k] + ' | ' + txt)
                elif gap > 7:
                    out.setdefault('volunteersMonthly', []).append('%d/%d %s | %s' % (d.month, d.day, heads[k], txt))
    return out


def parse_times(sec):
    rows = [[' '.join(c).replace('：', ':') for c in r] for t in sec['tbl'] for r in t]
    rows = [r for r in rows if len(r) >= 2 and r[0] and r[1]]
    out = {}
    if rows:
        out['serviceTimes'] = [rows[0][0] + ' : ' + rows[0][1]]
        out['meetings'] = [r[0] + ' | ' + r[1] for r in rows]
    return out


def scrub(v):
    """개인정보·계좌가 섞이면 지운다(마지막 안전장치)."""
    if isinstance(v, list):
        return [x for x in (scrub(i) for i in v) if x]
    for m in reversed(list(PRIVATE_RE.finditer(v.translate(PLAIN)))):
        v = v[:m.start()] + v[m.end():]
    return re.sub(r'\(\s*[/,]?\s*\)', '', v).strip()


def wrong_week(root, sunday):
    """표지의 DATE와 '이번 주' 암송 날짜가 둘 다 파일 이름의 주일과 다르면 지난 파일을 이름만 바꾼 것으로 본다."""
    head = ' '.join(' '.join(v) for k, v in blocks(root) if k == 'box')
    m = re.search(r'\b(\d{1,2})\s*\.\s*(\d{1,2})\s*\.\s*(20\d\d)\b', head)
    if not m or (int(m.group(3)), int(m.group(1)), int(m.group(2))) == (sunday.year, sunday.month, sunday.day):
        return False
    return 'memoryVerseText' not in parse_memory(sections(root).get('memory', {'p': []}), 'ko', sunday)


def parse_docx(data, lang, sunday):
    root = ET.fromstring(zipfile.ZipFile(io.BytesIO(data)).read('word/document.xml'))
    if wrong_week(root, sunday):
        raise ValueError('문서 안 날짜가 파일 이름의 주일과 다름')
    sec = sections(root)
    o = {}
    if 'word' in sec:
        o.update(parse_word(sec['word'], lang))
    if 'memory' in sec:
        o.update(parse_memory(sec['memory'], lang, sunday))
    news = parse_news(sec['news']) if 'news' in sec else []
    news += parse_events(sec['events']) if 'events' in sec else []
    news += parse_phrase(sec['phrase']) if 'phrase' in sec else []
    news += parse_slogan(sec['slogan']) if 'slogan' in sec else []
    if news:
        o['announcements'] = news
    if 'month' in sec:
        o['schedule'] = parse_month(sec['month'], sunday)
    if 'serve' in sec:
        o.update(parse_serve(sec['serve'], sunday))
    if 'times' in sec:
        o.update(parse_times(sec['times']))
    return {k: v for k, v in ((k, scrub(v)) for k, v in o.items()) if v}


def fill_refs(b):
    """한 언어 주보에서 암송 구절 위치(장·절)만 빠졌으면 같은 주 다른 언어의 위치를 그 언어 책 이름으로 적는다(본문은 채우지 않음)."""
    langs = [l for l in ('ko', 'en', 'zh', 'es') if l in b]
    for k in ('memoryLast', 'memoryVerse', 'memoryNext'):
        refs = {l: parse_ref(b[l].get(k + 'Ref', '')) for l in langs}
        known = {r for r in refs.values() if r}
        if len(known) != 1:       # 언어끼리 위치가 다르면 추측하지 않는다
            continue
        r = known.pop()
        for l in langs:
            if b[l].get(k + 'Text') and not b[l].get(k + 'Ref'):
                b[l][k + 'Ref'] = BOOKS[r[0]][COL[l]] + ' ' + r[1]


# ── 드라이브(공개 링크) ──
def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=60).read()


def listing(folder):
    page = get('https://drive.google.com/embeddedfolderview?id=' + folder).decode('utf-8', 'replace')
    rows = re.findall(r'href="https://drive\.google\.com/(?:drive/(folders)|file/(d))/([\w-]+)[^"]*".*?flip-entry-title">([^<]*)<', page, re.S)
    return [(bool(f), i, html.unescape(n).strip()) for f, _, i, n in rows]


def drive_files():
    out = []
    for is_dir, fid, name in listing(FOLDER):
        if is_dir and name.upper() in SUFFIX:
            for d, i, n in listing(fid):
                if not d and FILE_RE.match(n):
                    out.append((n, i))
                elif not d and re.search(r'\.docx?$', n, re.I) and not n.startswith('~'):
                    warn('파일 이름이 달라 읽지 않음(예: 1227KR.docx)', n)
    return [(n, lambda i=i: get('https://drive.usercontent.google.com/download?id=' + i + '&export=download')) for n, i in out]


def local_files(folder):
    return [(n, lambda n=n: open(os.path.join(folder, n), 'rb').read()) for n in sorted(os.listdir(folder)) if FILE_RE.match(n)]


def missing(store, today):
    """이번 주일(지난 가장 가까운 주일)에 빠진 언어"""
    sunday = today - timedelta(days=(today.weekday() + 1) % 7)
    week = store['bulletins'].get(sunday.isoformat(), {})
    return sunday, [l for l in ('ko', 'en', 'zh', 'es') if l not in week]


def main(argv):
    WARNINGS.clear()
    files = local_files(argv[argv.index('--local') + 1]) if '--local' in argv else drive_files()
    if not files:
        print('소식지 파일을 찾지 못함(폴더 공유나 이름 확인)', file=sys.stderr)
        return 1
    try:
        store = json.load(open(OUT, encoding='utf-8'))
    except FileNotFoundError:
        store = {'church': CHURCH, 'weeks': [], 'lastUpdated': '', 'bulletins': {}}
    before = json.dumps(store['bulletins'], sort_keys=True)
    today = (datetime.now(timezone.utc) - timedelta(hours=8)).date()
    fails = 0
    for name, read in sorted(files, key=lambda f: f[0]):
        m = FILE_RE.match(name)
        lang = SUFFIX[m.group(3).upper()]
        d = near_date(int(m.group(1)), int(m.group(2)), today)
        # 다른 용도의 파일은 올리지 않는다. 다음 주일보다 먼 주보는 그 주가 되면 올린다(첫 화면이 앞서가지 않게)
        if not d or d.weekday() != 6 or (d - today).days > 6:
            print(name, '주일 날짜가 아니거나 아직 이른 주보라 건너뜀')
            continue
        try:
            data = parse_docx(read(), lang, d)
        except Exception as e:      # 한 파일이 어떻게 깨져도 다른 언어는 계속 읽는다
            print(name, '읽지 못함:', type(e).__name__, e, file=sys.stderr)
            fails += 1
            continue
        if not (data.get('sermonTitle') or data.get('memoryVerseText') or data.get('announcements')):
            print(name, '아는 칸이 없음(양식 확인)', file=sys.stderr)
            fails += 1
            continue
        iso = d.isoformat()
        store['bulletins'].setdefault(iso, {'date': iso})[lang] = data
        print(name, '→', iso, lang, '칸', len(data))
    for b in store['bulletins'].values():
        fill_refs(b)
    weeks = sorted(store['bulletins'], reverse=True)[:MAX_WEEKS]
    store['bulletins'] = {w: store['bulletins'][w] for w in weeks}
    store['weeks'] = weeks
    if json.dumps(store['bulletins'], sort_keys=True) != before:
        store['lastUpdated'] = datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
        with open(OUT, 'w', encoding='utf-8') as f:
            json.dump(store, f, ensure_ascii=False, indent=1)
            f.write('\n')
        print('저장함')
    else:
        print('바뀐 내용 없음')
    sunday, gone = missing(store, today)
    if gone:
        warn(sunday.isoformat(), '주보에 없는 언어:', ', '.join(gone))
    return 1 if fails or WARNINGS else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
