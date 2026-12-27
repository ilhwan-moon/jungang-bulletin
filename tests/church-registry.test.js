const assert = require('assert');
const R = require('../churches.js')(undefined, {});   // 브라우저 밖: 순수 함수만
const base = { API_URL: 'https://script.google.com/macros/s/LA/exec', CHURCH_NAME: { ko: 'LA 중앙교회' }, ADDRESS: 'LA addr', PHONE: '123', WEBSITE: 'https://la' };

// 선택 규칙: 기본 LA, 주소 우선, 저장값, 등록 안 된/이상한 값은 무시
assert.strictEqual(R.resolve('', null).slug, 'lacc');
assert.strictEqual(R.resolve('?church=sf', null).slug, 'sf');
assert.strictEqual(R.resolve('?church=SF', null).slug, 'sf');
assert.strictEqual(R.resolve('?x=1&church=corona', 'lv').slug, 'corona');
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
  assert.notStrictEqual(c.API_URL, base.API_URL, s);   // LA 주소를 물려받지 않음
  assert.strictEqual(c.API_URL, R.CHURCHES[s].API_URL, s);   // 그 교회 자신의 주소(없으면 빈 값)
  assert.strictEqual(c.ADDRESS + c.PHONE + c.WEBSITE, '', s);
  assert.notStrictEqual(c.CHURCH_NAME.ko, 'LA 중앙교회', s);
  assert.strictEqual(c.CHURCH.key, s + '_');
  assert.strictEqual(c.PENDING, s === 'lv', s);   // 라스베가스만 준비 중
  assert.strictEqual(c.MEMORY, s === 'lv' ? false : undefined, s);   // 성구암송 일정이 아직 없는 교회만 false
});
// 샌프란시스코: 영·한 2개 언어, 소식지 드라이브 폴더 연결됨(일환님 제공 2026-12-16), 공용 Firebase는 churchId로 분리
const sf = R.build(base, 'sf');
assert.deepStrictEqual(sf.LANGS, ['ko', 'en']);
assert.strictEqual(sf.CHURCH_ID, 'sf');
assert.strictEqual(sf.DRIVE_FOLDER_ID, '1H22fiAu-sQQzBqGTCT3hVuYapuKMUJPK');
assert.deepStrictEqual(sf.ADMIN_EMAILS, []);
assert.strictEqual(sf.PLAN, false);
assert.strictEqual(R.build(base, 'lacc').LANGS, undefined);   // LA 설정은 그대로(3개 언어)
// 코로나: 한·영·중·스 4개 언어, 저장소의 주보 파일만 읽는다(Apps Script 없음)
const co = R.build(base, 'corona');
assert.deepStrictEqual(co.LANGS, ['ko', 'en', 'zh', 'es']);
assert.strictEqual(co.DATA_URL, 'data/corona/bulletins.json');
assert.strictEqual(co.API_URL, '');
assert.ok(['ko', 'en', 'zh', 'es'].every(l => co.CHURCH_NAME[l]));
assert.strictEqual(sf.DATA_URL, undefined);
assert.strictEqual(R.build(base, 'lacc').DATA_URL, undefined);
// 교회 ID는 서로 달라야 한다(같은 Firebase 안에서 섞이지 않게)
assert.strictEqual(new Set(['sf', 'lv', 'corona'].map(s => R.CHURCHES[s].CHURCH_ID || s)).size, 3);
// 원본 base는 바뀌지 않는다
assert.strictEqual(base.API_URL, 'https://script.google.com/macros/s/LA/exec');
// 키 접두사가 서로 달라야 한다
assert.strictEqual(new Set(R.list().map(c => R.build(base, c.slug).CHURCH.key)).size, R.list().length);
console.log('church-registry ok');

// ── 기본 교회 규칙 (295행) ──
const r = (q, saved, legacy) => R.resolve(q, saved, legacy);
// 처음 전용 링크로 들어오면 그 교회가 기본으로 기억된다
let x = r('?church=sf', null, false);
assert.deepStrictEqual([x.slug, x.defaultSlug, x.persist, x.visiting], ['sf', 'sf', true, false]);
// 다음부터는 주소 없이 열어도 기본 교회가 바로 열린다(고르게 하지 않음)
x = r('', 'sf'); assert.deepStrictEqual([x.slug, x.defaultSlug, x.visiting, x.persist], ['sf', 'sf', false, false]);
x = r('?church=sf', 'sf'); assert.deepStrictEqual([x.slug, x.visiting, x.persist], ['sf', false, false]);
// 다른 교회 둘러보기: 기본 교회는 바뀌지 않는다(persist 없음)
x = r('?church=lacc', 'sf'); assert.deepStrictEqual([x.slug, x.defaultSlug, x.visiting, x.persist], ['lacc', 'sf', true, false]);
x = r('?church=sf', 'lacc'); assert.deepStrictEqual([x.slug, x.defaultSlug, x.visiting, x.persist], ['sf', 'lacc', true, false]);
// 주소 없이 처음 열면 LA가 기본(기존 LA 사용자 포함)
x = r('', null, true); assert.deepStrictEqual([x.slug, x.defaultSlug, x.persist], ['lacc', 'lacc', true]);
// 이전에 쓰던 기기(legacy)는 처음 연 링크가 SF여도 기본은 LA, SF는 둘러보기
x = r('?church=sf', null, true); assert.deepStrictEqual([x.slug, x.defaultSlug, x.visiting, x.persist], ['sf', 'lacc', true, true]);
// 준비 중인 교회·잘못된 값은 기본 교회가 될 수 없다
x = r('?church=lv', null, false); assert.deepStrictEqual([x.defaultSlug, x.visiting, x.persist], ['lacc', true, false]);
x = r('', 'lv'); assert.deepStrictEqual([x.slug, x.defaultSlug], ['lacc', 'lacc']);
x = r('?church=sf', 'lv'); assert.deepStrictEqual([x.slug, x.defaultSlug, x.persist], ['sf', 'sf', true]);
x = r('?church=%E0%A4%A', null); assert.strictEqual(x.slug, 'lacc');
// build가 기본·둘러보기 상태를 싣는다
assert.deepStrictEqual([R.build(base, 'sf', r('?church=sf', 'lacc')).CHURCH.visiting, R.build(base, 'sf', r('?church=sf', 'lacc')).CHURCH.defaultSlug], [true, 'lacc']);
// 둘러보는 교회도 격리: LA 값이 SF로, SF 값이 LA로 새지 않는다
assert.strictEqual(R.build(base, 'sf', r('?church=sf', 'lacc')).API_URL, R.CHURCHES.sf.API_URL);
assert.ok(/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(R.CHURCHES.sf.API_URL));   // SF 전용 Apps Script(LA와 다름)
assert.strictEqual(R.build(base, 'lacc', r('?church=lacc', 'sf')).API_URL, base.API_URL);
console.log('default-church ok');
