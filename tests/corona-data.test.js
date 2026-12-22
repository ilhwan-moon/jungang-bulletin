// 코로나 주보 데이터(data/corona/bulletins.json)와 중국어 화면 글자 검사
const assert = require('assert'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const raw = fs.readFileSync(path.join(root, 'data/corona/bulletins.json'), 'utf8');
const d = JSON.parse(raw);
assert.ok(d.weeks.length && d.weeks.every(w => /^\d{4}-\d{2}-\d{2}$/.test(w) && new Date(w + 'T00:00Z').getUTCDay() === 0));
assert.deepStrictEqual(d.weeks.slice().sort().reverse(), d.weeks);
d.weeks.forEach(w => {
  const b = d.bulletins[w];
  assert.strictEqual(b.date, w);
  const langs = Object.keys(b).filter(k => k !== 'date');
  assert.ok(langs.length && langs.every(l => ['ko', 'en', 'zh', 'es'].includes(l)));
  langs.forEach(l => { assert.ok(!b[l].offering && !b[l].raw && !b[l].phone, '공개하지 않는 칸'); });
});
// 전화·이메일·계좌는 공개 파일에 없어야 한다
const shown = [];
(function walk(v) { if (typeof v === 'string') shown.push(v.normalize('NFKC').replace(/[‐‑‒–—―−·•・]/g, '-')); else if (v && typeof v === 'object') Object.values(v).forEach(walk); })(d.bulletins);
const bad = shown.filter(v => /@[\w-]{2,}|(?<!\d)\(?\d{3}\)?[\s.-]{0,3}\d{3,4}[\s.-]{0,3}\d{4}(?!\d)|venmo|zelle|cash\s?app|paypal|벤모|젤[\s:]*\d|pay\s+to\s*:/i.test(v));
assert.strictEqual(bad.length, 0, '전화·이메일·계좌로 보이는 글 ' + bad.length + '곳');   // 공개 로그에 내용은 적지 않는다

// 중국어 구절 링크: 매일 성경 앱의 같은 장·절
const B = require('../bible.js');
assert.ok(B.BOOKS.every(b => b.length === 6));
const same = refs => new Set(refs.map(r => B.appUrl(B.parse(r)))).size === 1;
assert.ok(same(['로마서 5:5-6', 'Romans 5:5-6', 'Romanos 5:5-6', '罗马书 5:5-6']));
assert.strictEqual(B.label(B.parse('约翰福音14：1-3')[0], 'zh'), '约翰福音 14:1-3');

// 중국어 글자가 빠지면 한국어로 섞여 보이므로, 영어에 있는 글자는 모두 있어야 한다
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const T = new Function(app.slice(app.indexOf('  var T = {'), app.indexOf('  var ICONS = {')) + 'return T;')();
Object.keys(T.en).forEach(k => {
  assert.ok(k in T.zh, 'zh 빠짐: ' + k);
  if (typeof T.en[k] === 'object') Object.keys(T.en[k]).forEach(j => assert.ok(j in T.zh[k], 'zh 빠짐: ' + k + '.' + j));
  const holes = s => (String(s).match(/\{\w+\}/g) || []).sort().join();
  if (typeof T.en[k] === 'string') assert.strictEqual(holes(T.zh[k]), holes(T.en[k]), k);
});
assert.ok(!/[가-힣]/.test(JSON.stringify(T.zh)));
console.log('corona-data ok');
