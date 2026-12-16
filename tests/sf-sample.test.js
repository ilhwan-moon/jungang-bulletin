const assert = require('assert');
const d = require('../data/sf/sample-data.json');
// 샌프란시스코 예시 데이터: 영·한만, 실제 이름·연락처·계정 없음, 신규 필드 존재
const wk = d.weeks[0], b = d.bulletins[wk];
assert.deepStrictEqual(Object.keys(b).filter(k => k.length === 2).sort(), ['en', 'ko']);
['weekPlan', 'monthPlan', 'offering', 'prayer', 'volunteers', 'memoryVerseText'].forEach(k => ['ko', 'en'].forEach(l => assert.ok(b[l][k] && b[l][k].length, l + '.' + k)));
assert.strictEqual(b.ko.weekPlan.length, 7);
assert.ok(!/@|https?:|\d{3}[-.)\s]\d{3}[-.]\d{4}/.test(JSON.stringify(d)), '개인정보·연락처 없음');
console.log('sf-sample ok');
