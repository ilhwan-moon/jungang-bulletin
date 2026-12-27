#!/usr/bin/env python3
"""주보(소식지)의 암송 구절에 맞춰 memory/data.json 의 anchors(기준 주)를 자동으로 맞춘다.
모든 교회가 같은 항목 목록을 쓰고 기준 주만 교회마다 따로 둔다(LA: anchors, 다른 교회: churches[슬러그]).

사용: python3 scripts/sync_memory.py [--url API주소 | --file 주보.json] [--church 슬러그] [--data memory/data.json] [--dry]
- 주보 한 주마다 「이번 주」 구절(memoryVerseRef)과 「다음 주」 구절(memoryNextRef)을 항목 목록에서 찾는다.
- 지금 계산(마지막 기준 주 + 주 수)과 다르면 그 주를 새 기준 주로 넣는다. 이미 맞으면 아무것도 안 바꾼다.
- 언어마다 구절이 다르면 가장 많은 언어가 말하는 구절을 쓰고, 똑같이 갈리면 건너뛴다(한 언어 원본만 한 주 밀린 경우 등).
- 찾지 못하거나 여러 개라 애매한 구절은 건너뛰고 알린다 (잘못 맞추는 것보다 안전).
- 바뀐 게 있으면 종료코드 0, 바뀐 게 없어도 0. 오류만 1.
"""
import argparse, collections, datetime as dt, json, re, sys, urllib.request

def norm(s):
    s = re.sub(r'[~–—]', '-', s or '')
    s = re.sub(r'\s+', '', s).lower()
    return re.sub('^요한([일이삼])서', lambda m: '요한%d서' % ('일이삼'.index(m[1]) + 1), s)   # 요한일서 = 요한1서

def week_diff(a, b):
    return (dt.date.fromisoformat(b) - dt.date.fromisoformat(a)).days // 7

def predict(anchors, n, week):
    an = sorted(anchors, key=lambda x: x['week'], reverse=True)
    a = next((x for x in an if x['week'] <= week), an[-1])
    return (a['index'] + week_diff(a['week'], week)) % n

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--url'); ap.add_argument('--file')
    ap.add_argument('--church', default='lacc')
    ap.add_argument('--data', default='memory/data.json'); ap.add_argument('--dry', action='store_true')
    o = ap.parse_args()
    if o.file:
        api = json.load(open(o.file, encoding='utf-8'))
    elif o.url:
        with urllib.request.urlopen(o.url, timeout=60) as r:
            api = json.load(r)
    else:
        sys.exit('--url 또는 --file 필요')
    data = json.load(open(o.data, encoding='utf-8'))
    entries, n = data['entries'], len(data['entries'])
    by_ref = {}
    for i, e in enumerate(entries):
        for name in {norm(x) for r in e['r'] for x in (r, r.replace('Psalms ', 'Psalm '))}:   # 영어·스페인어 표기가 같은 책도 한 번만
            by_ref.setdefault(name, []).append(i)
    anchors = data['anchors'] if o.church == 'lacc' else data.setdefault('churches', {}).setdefault(o.church, [])

    obs = {}  # 주(일요일) -> 주보가 말한 구절(언어별)
    def refs(b, key):
        return [b[l][key] for l in ('ko', 'en', 'es', 'zh') if (b.get(l) or {}).get(key)]
    for wk, b in sorted((api.get('bulletins') or {}).items()):
        day = b.get('date') or wk
        if refs(b, 'memoryVerseRef'): obs[day] = refs(b, 'memoryVerseRef')
        nxt = (dt.date.fromisoformat(day) + dt.timedelta(days=7)).isoformat()
        if refs(b, 'memoryNextRef'): obs.setdefault(nxt, refs(b, 'memoryNextRef'))

    changed = []
    for week in sorted(obs):
        if dt.date.fromisoformat(week).weekday() != 6:
            print(f'건너뜀 {week}: 일요일이 아님'); continue
        said = ' / '.join(obs[week])
        votes = collections.Counter(tuple(by_ref[norm(r)]) for r in obs[week] if norm(r) in by_ref).most_common(2)
        if not votes:
            print(f'건너뜀 {week}: 목록에 없는 구절 「{said}」'); continue
        if len(votes) > 1 and votes[0][1] == votes[1][1]:
            print(f'건너뜀 {week}: 언어마다 구절이 다름 「{said}」'); continue
        hits = votes[0][0]
        pred = predict(anchors, n, week) if anchors else None
        if pred in hits:
            continue
        if len(hits) > 1:
            print(f'건너뜀 {week}: 같은 구절이 여러 항목 「{said}」'); continue
        anchors[:] = [a for a in anchors if a['week'] != week] + [{'week': week, 'index': hits[0], 'ref': entries[hits[0]]['r'][0]}]
        changed.append((week, said, pred, hits[0]))
        print(f'기준 갱신 {o.church} {week}: 「{said}」 항목 {pred} → {hits[0]}')
    if changed and not o.dry:
        anchors.sort(key=lambda a: a['week'])
        json.dump(data, open(o.data, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('변경 %d건' % len(changed))

main()
