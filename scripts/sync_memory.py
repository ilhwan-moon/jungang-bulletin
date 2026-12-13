#!/usr/bin/env python3
"""주보(소식지)의 암송 구절에 맞춰 memory/data.json 의 anchors(기준 주)를 자동으로 맞춘다.

사용: python3 scripts/sync_memory.py [--url API주소 | --file 주보.json] [--data memory/data.json] [--dry]
- 주보 한 주마다 「이번 주」 구절(memoryVerseRef)과 「다음 주」 구절(memoryNextRef)을 항목 목록에서 찾는다.
- 지금 계산(마지막 기준 주 + 주 수)과 다르면 그 주를 새 기준 주로 넣는다. 이미 맞으면 아무것도 안 바꾼다.
- 찾지 못하거나 여러 개라 애매한 구절은 건너뛰고 알린다 (잘못 맞추는 것보다 안전).
- 바뀐 게 있으면 종료코드 0, 바뀐 게 없어도 0. 오류만 1.
"""
import argparse, datetime as dt, json, re, sys, urllib.request

def norm(s):
    s = re.sub(r'[~–—]', '-', s or '')
    return re.sub(r'\s+', '', s)

def week_diff(a, b):
    return (dt.date.fromisoformat(b) - dt.date.fromisoformat(a)).days // 7

def predict(anchors, n, week):
    an = sorted(anchors, key=lambda x: x['week'], reverse=True)
    a = next((x for x in an if x['week'] <= week), an[-1])
    return (a['index'] + week_diff(a['week'], week)) % n

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--url'); ap.add_argument('--file')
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
        by_ref.setdefault(norm(e['r'][0]), []).append(i)

    obs = {}  # 주(일요일) -> 주보가 말한 구절
    for wk, b in sorted((api.get('bulletins') or {}).items()):
        ko = (b or {}).get('ko') or {}
        day = b.get('date') or wk
        if ko.get('memoryVerseRef'): obs[day] = ko['memoryVerseRef']
        nxt = (dt.date.fromisoformat(day) + dt.timedelta(days=7)).isoformat()
        if ko.get('memoryNextRef'): obs.setdefault(nxt, ko['memoryNextRef'])

    changed = []
    for week in sorted(obs):
        if dt.date.fromisoformat(week).weekday() != 6:
            print(f'건너뜀 {week}: 일요일이 아님'); continue
        hits = by_ref.get(norm(obs[week]), [])
        if not hits:
            print(f'건너뜀 {week}: 목록에 없는 구절 「{obs[week]}」'); continue
        pred = predict(data['anchors'], n, week)
        if pred in hits:
            continue
        if len(hits) > 1:
            print(f'건너뜀 {week}: 같은 구절이 여러 항목 「{obs[week]}」'); continue
        data['anchors'] = [a for a in data['anchors'] if a['week'] != week] + [{'week': week, 'index': hits[0], 'ref': entries[hits[0]]['r'][0]}]
        changed.append((week, obs[week], pred, hits[0]))
        print(f'기준 갱신 {week}: 「{obs[week]}」 항목 {pred} → {hits[0]}')
    if changed and not o.dry:
        data['anchors'].sort(key=lambda a: a['week'])
        json.dump(data, open(o.data, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('변경 %d건' % len(changed))

main()
