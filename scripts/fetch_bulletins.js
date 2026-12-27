// 교회 주보에서 최근 주의 성구암송 구절만 모은다.
// 사용: node scripts/fetch_bulletins.js <교회 슬러그> > bulletins.json   (sync_memory.py --file 입력 형식)
//  - LA: 웹앱 원문을 lacc-parser.js로 분석 · SF: 웹앱 값과 원문(sf-memory.js) · DATA_URL이 있는 교회: 저장소의 주보 파일
'use strict';
const P = require('../lacc-parser.js');
const Sf = require('../sf-memory.js');
const path = require('path');
// 주보는 '롬 10:17'처럼 줄임말을 쓰고 암송 목록은 '로마서 10:17'로 적혀 있다. bible.js 의 책 표로 풀어 쓴다.
const BOOKS = {};
for (const m of require('fs').readFileSync(path.join(__dirname, '..', 'bible.js'), 'utf8')
  .matchAll(/\['[^']*', '[^']*', '([^']+)', '([^']+)'(?:, '[^']*')*\]/g)) BOOKS[m[2]] = m[1];
if (Object.keys(BOOKS).length !== 66) { console.error('bible.js 책 표를 읽지 못함'); process.exit(1); }   // 표 모양이 바뀌면 조용히 건너뛰지 않고 알린다
const full = (ref) => String(ref || '').trim().replace(/^([1-3]?[가-힣]+)\s*(?=\d)/, (all, bk) => (BOOKS[bk] || bk) + ' ');
const slug = process.argv[2];
const win = {};
new Function('window', require('fs').readFileSync(path.join(__dirname, '..', 'config.js'), 'utf8'))(win);
const REG = require('../churches.js')(null);
if (!slug || !REG.usable(slug)) { console.error('열린 교회 슬러그 필요'); process.exit(1); }
const CFG = REG.build(win.BULLETIN_CONFIG, slug), url = CFG.API_URL;
// 화면(app.js buildView)과 같은 순서로 고른 언어별 주보 값
function langs(data, b) {
  if (slug === 'lacc') return { ko: ((P.fromBulletin(b) || {}).ko) || b.ko || {} };
  const out = {};
  for (const l of CFG.LANGS || ['ko']) {
    if (!b[l]) continue;
    out[l] = Object.assign({}, b[l]);
    if (slug === 'sf' && (data.apiVersion || 0) < 2 && b[l].raw) {
      const fix = Sf.parse(b[l].raw)[l] || {};
      for (const k in fix) if (fix[k]) out[l][k] = fix[k];
    }
  }
  return out;
}
const refs = (data, b) => Object.fromEntries(Object.entries(langs(data, b)).map(([l, o]) => [l, { memoryVerseRef: full(o.memoryVerseRef), memoryNextRef: full(o.memoryNextRef) }]));
function write(out) {
  if (!Object.keys(out.bulletins).length) { console.error('주보를 하나도 못 읽음'); process.exit(1); }
  process.stdout.write(JSON.stringify(out));
}
const get = (w) => fetch(url + (url.includes('?') ? '&' : '?') + (w ? 'week=' + encodeURIComponent(w) + '&' : '') + 't=' + Date.now(), { redirect: 'follow' })
  .then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
(async () => {
  if (!url) {
    const all = JSON.parse(require('fs').readFileSync(path.join(__dirname, '..', CFG.DATA_URL), 'utf8'));
    return write({ bulletins: Object.fromEntries(all.weeks.slice(0, 8).map((w) => [w, Object.assign({ date: w }, refs(all, all.bulletins[w]))])) });
  }
  const first = await get('');
  const weeks = (first.weeks || []).slice(0, 8);
  const out = { bulletins: {} };
  for (const w of weeks) {
    const data = w === (first.bulletin || {}).date ? first : await get(w), b = data.bulletin;
    if (b) out.bulletins[w] = Object.assign({ date: b.date || w }, refs(data, b));
  }
  write(out);
})().catch((e) => { console.error(e.message); process.exit(1); });
