// 주보 웹앱에서 최근 주의 원문을 받아 lacc-parser.js로 분석하고, 성구암송 구절만 모은다.
// 사용: node scripts/fetch_bulletins.js <API_URL> > bulletins.json   (sync_memory.py --file 입력 형식)
'use strict';
const P = require('../lacc-parser.js');
// 주보는 '롬 10:17'처럼 줄임말을 쓰고 암송 목록은 '로마서 10:17'로 적혀 있다. bible.js 의 책 표로 풀어 쓴다.
const BOOKS = {};
for (const m of require('fs').readFileSync(require('path').join(__dirname, '..', 'bible.js'), 'utf8')
  .matchAll(/\['[^']*', '[^']*', '([^']+)', '([^']+)', '[^']*'\]/g)) BOOKS[m[2]] = m[1];
const full = (ref) => String(ref || '').trim().replace(/^([1-3]?[가-힣]+)\s*(?=\d)/, (all, bk) => (BOOKS[bk] || bk) + ' ');
const url = process.argv[2];
if (!url) { console.error('API_URL 필요'); process.exit(1); }
const get = (w) => fetch(url + (url.includes('?') ? '&' : '?') + (w ? 'week=' + encodeURIComponent(w) + '&' : '') + 't=' + Date.now(), { redirect: 'follow' })
  .then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
(async () => {
  const first = await get('');
  const weeks = (first.weeks || []).slice(0, 8);
  const out = { bulletins: {} };
  for (const w of weeks) {
    const b = (w === (first.bulletin || {}).date ? first : await get(w)).bulletin;
    if (!b) continue;
    const ko = ((P.fromBulletin(b) || {}).ko) || b.ko || {};
    out.bulletins[w] = { date: b.date || w, ko: { memoryVerseRef: full(ko.memoryVerseRef), memoryNextRef: full(ko.memoryNextRef) } };
  }
  if (!Object.keys(out.bulletins).length) { console.error('주보를 하나도 못 읽음'); process.exit(1); }
  process.stdout.write(JSON.stringify(out));
})().catch((e) => { console.error(e.message); process.exit(1); });
