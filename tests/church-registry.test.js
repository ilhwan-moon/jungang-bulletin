const assert = require('assert');
const R = require('../churches.js')(undefined, {});   // 브라우저 밖: 순수 함수만
const base = { API_URL: 'https://script.google.com/macros/s/LA/exec', CHURCH_NAME: { ko: 'LA 중앙교회' }, ADDRESS: 'LA addr', PHONE: '123', WEBSITE: 'https://la' };

// 선택 규칙: 기본 LA, 주소 우선, 저장값, 등록 안 된/이상한 값은 무시
assert.deepStrictEqual(R.resolve('', null), { slug: 'lacc', explicit: false });
assert.strictEqual(R.resolve('?church=sf', null).slug, 'sf');
assert.strictEqual(R.resolve('?church=SF', null).slug, 'sf');
assert.strictEqual(R.resolve('?x=1&church=corona', 'lv').slug, 'corona');
assert.strictEqual(R.resolve('', 'lv').slug, 'lv');
['?church=nope', '?church=__proto__', '?church=constructor', '?church=../x', '?church='].forEach(q => assert.strictEqual(R.resolve(q, null).slug, 'lacc', q));
assert.strictEqual(R.resolve('', 'constructor').slug, 'lacc');

// LA는 기존 설정 그대로, 저장 키 접두사 없음
const la = R.build(base, 'lacc');
assert.strictEqual(la.API_URL, base.API_URL);
assert.strictEqual(la.CHURCH.key, '');
assert.strictEqual(la.PENDING, false);
assert.strictEqual(la.ADDRESS, 'LA addr');

// 다른 교회는 LA 값을 물려받지 않는다(격리)
['sf', 'lv', 'corona'].forEach(s => {
  const c = R.build(base, s);
  assert.strictEqual(c.API_URL, '', s);
  assert.strictEqual(c.ADDRESS + c.PHONE + c.WEBSITE, '', s);
  assert.notStrictEqual(c.CHURCH_NAME.ko, 'LA 중앙교회', s);
  assert.strictEqual(c.CHURCH.key, s + '_');
  assert.strictEqual(c.PENDING, true, s);
  assert.strictEqual(c.MEMORY, false, s);
});
// 원본 base는 바뀌지 않는다
assert.strictEqual(base.API_URL, 'https://script.google.com/macros/s/LA/exec');
// 키 접두사가 서로 달라야 한다
assert.strictEqual(new Set(R.list().map(c => R.build(base, c.slug).CHURCH.key)).size, R.list().length);
console.log('church-registry ok');
