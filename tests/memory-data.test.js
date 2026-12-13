const assert = require('assert');
const M = require('../memory-data.js');
const d = require('../memory/data.json');
// 기준 주 앵커는 그대로 나와야 한다
d.anchors.forEach(a => assert.strictEqual(M.entryFor(d, a.week).r[0].replace('~', '-'), a.ref.replace('~', '-'), a.week));
// 주 중간 날짜도 같은 주일로 계산, 다음 주는 index+1
assert.strictEqual(M.entryFor(d, '2026-12-09'), M.entryFor(d, '2026-12-06'));
assert.strictEqual(M.entryFor(d, '2026-12-13'), d.entries[6]);
// 이전 앵커 구간(2026-09-06 기준)은 그 앵커로 계산: 11-29 → 237+12 = 249 % 244 = 5
assert.strictEqual(M.entryFor(d, '2026-11-29'), d.entries[5]);
const p = M.parts(M.entryFor(d, '2026-12-06'), 'en');
assert.ok(p.ref.startsWith('John 5:39') && p.text.includes('Search the scriptures'));
assert.strictEqual(M.entryFor(null, '2026-12-06'), null);
assert.strictEqual(M.entryFor(d, 'bad'), null);
console.log('memory-data ok');
