"""샌프란시스코 교회 소식지 PDF의 표 칸(주간계획·봉사표·월간계획)을 글자 좌표로 읽는다.

PDF를 글자만 뽑으면 칸 위치가 사라져 이름과 행사가 뒤섞인다. pdfplumber로 단어마다 x·y 좌표를
같이 읽어서, 날짜 숫자와 칸 제목의 위치로 칸을 나눈다. 결과는 시트 칸 형식("날짜 | 내용").

사용: python3 scripts/sf_layout.py 소식지.pdf 2026-12-13  → JSON (ko/en 별 weekPlan, monthPlan, volunteers, volunteersNext)
"""
import datetime as dt
import json
import re
import sys

import pdfplumber

BIDI = re.compile('[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]')
HANGUL = re.compile('[가-힣]')
DAY_KO = '일월화수목금토'
DAY_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']


def words_of(page):
    out = []
    for w in page.extract_words(x_tolerance=2, keep_blank_chars=False):
        t = BIDI.sub('', w['text']).strip()
        if t:
            out.append({'t': t, 'x': w['x0'], 'y': w['top']})
    return out


def join_cell(ws):
    """칸 안 단어들을 영어·한국어 문장으로 나눈다(줄 순서대로)."""
    ws = sorted(ws, key=lambda w: (round(w['y'] / 3), w['x']))
    en = ' '.join(w['t'] for w in ws if not HANGUL.search(w['t']))
    ko = ' '.join(w['t'] for w in ws if HANGUL.search(w['t']) or w['t'] in ('-', '/'))
    def tidy(s):
        s = re.sub(r'\s*-\s*(?=[A-Z가-힣])', ' - ', s)
        s = re.sub(r'(^|\s)-(\s|$)', ' ', s) if not re.search(r'\S\s-\s\S', s) else s
        s = re.sub(r'\s+', ' ', s).strip(' -/')
        s = re.sub(r'\s+,', ',', s)
        return s
    en, ko = tidy(en), tidy(ko)
    # 한국어 칸에 영어 구분자만 남은 경우 정리
    if not HANGUL.search(ko):
        ko = ''
    if not re.search('[A-Za-z]', en):
        en = ''
    return en, ko


def number_row(ws, ymin, ymax, n=7):
    """y 범위에서 날짜 숫자 7개가 한 줄에 있는 행들을 찾는다."""
    rows = {}
    for w in ws:
        if ymin <= w['y'] <= ymax and re.fullmatch(r'\d{1,2}', w['t']):
            rows.setdefault(round(w['y'] / 4), []).append(w)
    return [sorted(r, key=lambda w: w['x']) for k, r in sorted(rows.items()) if len(r) >= n]


def find(ws, pattern):
    for w in ws:
        if re.search(pattern, w['t']):
            return w
    return None


def cells_by_dates(ws, date_rows, y_end, sunday, number_on_left=False):
    """날짜 숫자 행 아래를 칸으로 나눈다.
    월간 달력은 날짜 숫자가 칸 오른쪽 위(칸 경계 = 숫자 x + 12), 주간계획은 칸 왼쪽 위(칸 경계 = 숫자 x - 4)."""
    out = []
    day = sunday
    for i, row in enumerate(date_rows):
        y0 = row[0]['y'] + 6
        y1 = date_rows[i + 1][0]['y'] - 2 if i + 1 < len(date_rows) else y_end
        bounds = ([w['x'] - 4 for w in row[1:7]] + [10 ** 6]) if number_on_left else [w['x'] + 12 for w in row[:7]]
        nums = [int(w['t']) for w in row[:7]]
        # 첫 행 첫 칸이 기준 주일과 맞지 않으면 날짜 숫자로 맞춘다
        if i == 0 and nums[0] != day.day:
            return out
        for c in range(7):
            left = bounds[c - 1] if c else 0
            cell = [w for w in ws if y0 <= w['y'] < y1 and left <= w['x'] < bounds[c] and not re.fullmatch(r'\d{1,2}', w['t'])]
            d = day + dt.timedelta(days=c)
            if d.day != nums[c]:
                continue  # 숫자와 날짜가 어긋나면 그 칸은 건너뜀
            en, ko = join_cell(cell)
            out.append((d, en, ko))
        day += dt.timedelta(days=7)
    return out


def fmt(rows):
    ko, en = [], []
    for d, e, k in rows:
        if k:
            ko.append(f'{d.month}/{d.day}({DAY_KO[(d.weekday() + 1) % 7]}) | {k}')
        if e:
            en.append(f'{DAY_EN[(d.weekday() + 1) % 7]} {d.month}/{d.day} | {e}')
    return ko, en


def week_plan(ws, sunday):
    head = find(ws, r'^Weekly$')
    stop = min([w['y'] for w in ws if re.fullmatch(r'\d{1,2}/\d{1,2}', w['t']) and head and w['y'] > head['y']] or [10 ** 6])
    rows = number_row(ws, head['y'] if head else 0, stop)
    if not rows:
        return [], []
    return fmt(cells_by_dates(ws, rows[:1], stop - 2, sunday, number_on_left=True))


def services(ws):
    """봉사표: 왼쪽 역할 칸, 가운데 이번주, 오른쪽 다음주. 역할 이름 덩어리로 행을 나눈다."""
    head = find(ws, r'^봉사안내$')
    mem = find(ws, r'^Memory$')   # 오른쪽 '성구암송' 칸 제목: 봉사표는 그 왼쪽까지
    pray = find(ws, r'^기도부탁$')
    this_w = [w for w in ws if w['t'] == 'This' and head and w['y'] > head['y']]
    next_w = [w for w in ws if w['t'] == 'Next' and head and w['y'] > head['y'] and (not mem or w['x'] < mem['x'] - 60)]
    if not (head and this_w and next_w):
        return ([], []), ([], [])
    x_this, x_next = this_w[0]['x'] - 4, next_w[0]['x'] - 4
    x_end = (mem['x'] - 18) if mem else 320
    y_top = max(this_w[0]['y'], next_w[0]['y']) + 16   # 머리줄(This Week/이번주) 아래
    y_bot = pray['y'] - 4 if pray else 430
    area = [w for w in ws if y_top <= w['y'] < y_bot and w['x'] < x_end]
    roles = sorted([w for w in area if w['x'] < x_this], key=lambda w: w['y'])
    blocks = []
    for w in roles:
        if blocks and w['y'] - blocks[-1][-1]['y'] < 22:
            blocks[-1].append(w)
        else:
            blocks.append([w])
    if not blocks:
        return ([], []), ([], [])
    starts = [b[0]['y'] for b in blocks]
    ends = [b[-1]['y'] for b in blocks]
    edges = [y_top] + [(ends[i] + starts[i + 1]) / 2 for i in range(len(blocks) - 1)] + [y_bot]
    cur_ko, cur_en, nxt_ko, nxt_en = [], [], [], []
    for i, b in enumerate(blocks):
        r_en, r_ko = join_cell(b)
        band = [w for w in area if edges[i] - (12 if i == 0 else 0) <= w['y'] < edges[i + 1]]
        t_en, t_ko = join_cell([w for w in band if x_this <= w['x'] < x_next])
        n_en, n_ko = join_cell([w for w in band if x_next <= w['x'] < x_end])
        if t_ko:
            cur_ko.append(f'{r_ko or r_en} | {t_ko}')
        if t_en:
            cur_en.append(f'{r_en or r_ko} | {t_en}')
        if n_ko:
            nxt_ko.append(f'{r_ko or r_en} | {n_ko}')
        if n_en:
            nxt_en.append(f'{r_en or r_ko} | {n_en}')
    return (cur_ko, cur_en), (nxt_ko, nxt_en)


def month_plan(ws, sunday):
    head = find(ws, r'^SUN$')
    if not head:
        return [], []
    footer = [w['y'] for w in ws if re.search(r'Events|일정안내', w['t']) and w['y'] > head['y']]
    y_end = min(footer) - 4 if footer else 800
    rows = number_row(ws, head['y'], y_end)
    if not rows:
        return [], []
    first = int(rows[0][0]['t'])
    # 첫 행의 주일: 기준 주일과 같은 날짜면 그 주, 아니면 기준 주일 이전/이후에서 같은 날을 찾는다
    start = None
    for k in range(-6, 7):
        d = sunday + dt.timedelta(days=7 * k)
        if d.day == first:
            start = d
            break
    if not start:
        return [], []
    return fmt(cells_by_dates(ws, rows, y_end, start))


def parse(pdf_path, week):
    sunday = dt.date.fromisoformat(week)
    with pdfplumber.open(pdf_path) as pdf:
        p1 = words_of(pdf.pages[0])
        p2 = words_of(pdf.pages[1]) if len(pdf.pages) > 1 else []
    wk_ko, wk_en = week_plan(p1, sunday)
    (v_ko, v_en), (n_ko, n_en) = services(p1)
    m_ko, m_en = month_plan(p2, sunday)
    return {
        'ko': {'weekPlan': wk_ko, 'volunteers': v_ko, 'volunteersNext': n_ko, 'monthPlan': m_ko},
        'en': {'weekPlan': wk_en, 'volunteers': v_en, 'volunteersNext': n_en, 'monthPlan': m_en},
    }


if __name__ == '__main__':
    print(json.dumps(parse(sys.argv[1], sys.argv[2]), ensure_ascii=False, indent=1))
