const assert = require('assert');
const B = require('../bible.js');
const U = 'https://ilhwan-moon.github.io/bible/';
assert.strictEqual(B.appUrl(B.parse('겔 34-35, 시 17')), U + '?book=25&chapter=34');
assert.strictEqual(B.appUrl(B.parse('요 3:16-18')), U + '?book=42&chapter=3&verse=16');
assert.strictEqual(B.appUrl(B.parse('Psalms 23')), U + '?book=18&chapter=23');
assert.strictEqual(B.appUrl(B.parse('계 22')), U + '?book=65&chapter=22');
assert.strictEqual(B.appUrl([]), U);
assert.strictEqual(B.BOOKS.length, 66);
// 기존 동작 회귀: 구글 게이트웨이 주소·라벨은 그대로
assert.ok(B.gatewayUrl(B.parse('요 3'), 'en').includes('John%203'));
assert.strictEqual(B.label(B.parse('시 17')[0], 'ko'), '시편 17편');
console.log('bible-link ok');
assert.strictEqual(B.appUrl(B.parse('罗马书 8:22-23'), 'zh'), U + '?book=44&chapter=8&verse=22&version=cuv');
assert.strictEqual(B.appUrl(B.parse('Romans 8:22-23'), 'en'), U + '?book=44&chapter=8&verse=22');
