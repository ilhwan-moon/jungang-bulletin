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
  assert.strictEqual(c.PENDING, s !== 'sf', s);   // 샌프란시스코만 열림, 나머지는 준비 중
  assert.strictEqual(c.MEMORY, false, s);
});
// 샌프란시스코: 영·한 2개 언어, 연결 값은 비어 있고(나중에 채움), 공용 Firebase는 churchId로 분리
const sf = R.build(base, 'sf');
assert.deepStrictEqual(sf.LANGS, ['ko', 'en']);
assert.strictEqual(sf.CHURCH_ID, 'sf');
assert.strictEqual(sf.DRIVE_FOLDER_ID, '');
assert.deepStrictEqual(sf.ADMIN_EMAILS, []);
assert.strictEqual(sf.PLAN, false);
assert.strictEqual(R.build(base, 'lacc').LANGS, undefined);   // LA 설정은 그대로(3개 언어)
// 교회 ID는 서로 달라야 한다(같은 Firebase 안에서 섞이지 않게)
assert.strictEqual(new Set(['sf', 'lv', 'corona'].map(s => R.CHURCHES[s].CHURCH_ID || s)).size, 3);
// 원본 base는 바뀌지 않는다
assert.strictEqual(base.API_URL, 'https://script.google.com/macros/s/LA/exec');
// 키 접두사가 서로 달라야 한다
assert.strictEqual(new Set(R.list().map(c => R.build(base, c.slug).CHURCH.key)).size, R.list().length);
console.log('church-registry ok');
