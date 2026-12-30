// 맥체인 읽기표: 날짜 계산, 표의 짜임, 읽음 체크 열쇠, LA에만 적용되는지
const assert = require('assert'), fs = require('fs'), path = require('path');
const M = require('../mcheyne.js'), B = require('../bible.js');
const day = (d, l) => M.itemsOn(d).map(r => B.label(r, l || 'ko')).join(', ');
assert.strictEqual(day('2027-01-01'), '창세기 1장, 마태복음 1장, 에스라 1장, 사도행전 1장');
assert.strictEqual(day('2027-01-01', 'en'), 'Genesis 1, Matthew 1, Ezra 1, Acts 1');
assert.strictEqual(day('2027-02-14'), '창세기 47장, 누가복음 1:1-38, 욥기 13장, 고린도전서 1장');
assert.strictEqual(day('2027-12-31'), '역대하 36장, 요한계시록 22장, 말라기 4장, 요한복음 21장');
assert.strictEqual(day('2028-01-01'), day('2027-01-01'));
assert.strictEqual(M.itemsOn('2028-02-29').length > 0, true);
assert.strictEqual(M.itemsOn('2028-12-31').length, 0);   // 매일 성경 앱과 같다(윤년 366일째)
assert.strictEqual(M.ROWS.length, 365);
M.ROWS.forEach((row, i) => {
  assert.ok(row.length >= 4, 'day ' + (i + 1));
  row.forEach(([b, c, f, t]) => {
    const book = JSON.parse(fs.readFileSync(path.join(__dirname, '../bible/krv', B.BOOKS[b][1] + '.json')));
    assert.ok(book[c - 1], b + ':' + c);
    if (f) assert.ok(f <= t && t <= book[c - 1].length, [b, c, f, t].join());
  });
});
// 화면 글자를 다시 읽어도 같은 곳이다(네 언어)
for (let i = 0; i < 365; i++) {
  const d = new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10), items = M.itemsOn(d);
  ['ko', 'en', 'es', 'zh'].forEach(l => assert.deepStrictEqual(B.parse(items.map(r => B.label(r, l)).join(', ')), items, d + l));
}
const main = { id: 'mcheyne', year: 2027, start: '2027-01-01' }, old = { id: 'church:lacc', year: 2026, start: '2026-12-01' };
assert.strictEqual(M.planKey([main], '2027-03-01'), '2027:mcheyne');
assert.strictEqual(M.planKey([{ ...main, start: '2027-02-01' }], '2027-03-01'), null);
assert.strictEqual(M.planKey([old], '2027-01-01'), '2027:mcheyne');
assert.strictEqual(M.planKey([old, { id: 'canon', year: 2027 }, { id: 'nt5', year: 2027 }], '2027-01-01'), null);
assert.strictEqual(M.planKey([], '2027-01-01'), null);
const C = require('../churches.js')(null), base = { MCHEYNE_FROM: '2027-01-01', API_URL: 'x' };
assert.strictEqual(C.build(base, 'lacc').MCHEYNE_FROM, '2027-01-01');
['sf', 'corona', 'lv'].forEach(s => assert.ok(!C.build(base, s).MCHEYNE_FROM, s));
// 매일 성경 저장소를 함께 받아 두었으면 두 앱의 표를 대조한다
const other = process.env.BIBLE_REPO;
if (!other) console.log('mcheyne ok (BIBLE_REPO 없음: 앱과 대조 안 함)');
else import(path.resolve(other, 'js/plans.js')).then(P => {
  let n = 0;
  for (let t = Date.UTC(2027, 0, 1); t <= Date.UTC(2028, 11, 31); t += 864e5) {
    const d = new Date(t).toISOString().slice(0, 10), a = P.mainItemsOn(d), b = M.itemsOn(d);
    assert.strictEqual(a.length, b.length, d);
    a.forEach((x, i) => { assert.deepStrictEqual([x.book, x.chapter, x.from || 1], [b[i].book, b[i].c1, b[i].v1 || 1], d); if (x.to) assert.strictEqual(x.to, b[i].v2, d); });
    n++;
  }
  console.log('mcheyne ok, 매일 성경 앱과', n, '일 일치');
}).catch(e => { console.error(e); process.exit(1); });
