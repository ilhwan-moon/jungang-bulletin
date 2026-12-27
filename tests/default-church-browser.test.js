const assert = require('assert');
const factory = require('../churches.js');
function dev(store) {   // 한 기기 = 같은 localStorage
  const ls = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, get length() { return Object.keys(store).length; }, key: i => Object.keys(store)[i] };
  return search => {
    const win = { localStorage: ls, location: { search }, document: { body: null, addEventListener() {} }, navigator: { language: 'ko' }, BULLETIN_CONFIG: { API_URL: 'LA', CHURCH_NAME: { ko: 'LA 중앙교회' } } };
    const api = factory(win, {});
    return { cfg: win.BULLETIN_CONFIG, api };
  };
}
// 새 성도: SF 전용 링크 → 기본 SF, 이후 주소 없이 열면 SF, 다른 교회 둘러봐도 안 바뀜
let s = {}, open = dev(s);
let a = open('?church=sf'); assert.strictEqual(a.cfg.CHURCH.slug, 'sf'); assert.strictEqual(s.bb_church, 'sf');
a = open(''); assert.strictEqual(a.cfg.CHURCH.slug, 'sf'); assert.strictEqual(a.cfg.CHURCH.visiting, false);
a = open('?church=lacc'); assert.strictEqual(a.cfg.CHURCH.slug, 'lacc'); assert.strictEqual(a.cfg.CHURCH.visiting, true); assert.strictEqual(s.bb_church, 'sf');
assert.strictEqual(a.cfg.API_URL, 'LA');
a = open(''); assert.strictEqual(a.cfg.CHURCH.slug, 'sf');   // 둘러본 뒤에도 기본은 SF
// 설정에서만 변경
assert.strictEqual(a.api.setDefault('lacc'), true); assert.strictEqual(s.bb_church, 'lacc');
assert.strictEqual(a.api.setDefault('lv'), false); assert.strictEqual(a.api.setDefault('nope'), false); assert.strictEqual(s.bb_church, 'lacc');
a = open(''); assert.strictEqual(a.cfg.CHURCH.slug, 'lacc');
// 기존 LA 사용자(bb_lang 등 흔적, bb_church 없음): SF 링크를 받아도 기본은 LA
s = { bb_lang: 'ko', bb_size: '2' }; open = dev(s);
a = open('?church=sf'); assert.strictEqual(a.cfg.CHURCH.visiting, true); assert.strictEqual(s.bb_church, 'lacc');
a = open(''); assert.strictEqual(a.cfg.CHURCH.slug, 'lacc'); assert.strictEqual(a.cfg.API_URL, 'LA');
// 아무 흔적 없는 처음 방문자가 교회 없는 주소로 열면 선택 화면(저장 안 함, 앱 데이터 안 읽음)
s = {}; open = dev(s); a = open(''); assert.strictEqual(a.cfg.PICK, true); assert.strictEqual(s.bb_church, undefined);
a = open('?lang=en'); assert.strictEqual(a.cfg.PICK, true);
// 선택 화면에서 고른 교회 링크(?church=sf)를 열면 기본 교회로 저장, 이후 교회 없는 주소는 바로 그 교회
a = open('?church=sf&lang=ko'); assert.strictEqual(a.cfg.PICK, false); assert.strictEqual(s.bb_church, 'sf');
a = open(''); assert.strictEqual(a.cfg.PICK, false); assert.strictEqual(a.cfg.CHURCH.slug, 'sf');
// 선택 화면 카드에서 준비 중 교회(lv)는 기본이 되지 않아 다시 선택 화면
s = {}; open = dev(s); a = open('?church=lv'); assert.strictEqual(a.cfg.PICK, false); assert.strictEqual(s.bb_church, undefined); a = open(''); assert.strictEqual(a.cfg.PICK, true);
// 이전 사용 흔적 있는 기기는 선택 화면 없이 LA
s = { bb_size: '1' }; open = dev(s); a = open(''); assert.strictEqual(a.cfg.PICK, false); assert.strictEqual(a.cfg.CHURCH.slug, 'lacc'); assert.strictEqual(s.bb_church, 'lacc');
// 준비 중인 교회 링크는 기본이 되지 않는다
s = {}; open = dev(s); a = open('?church=lv'); assert.strictEqual(s.bb_church, undefined); assert.strictEqual(a.cfg.PENDING, true);
// 성구암송 앱만 쓰던 기기(외웠어요·설치 흔적만 있음)도 LA 성도다: 다른 교회를 둘러봐도 기본은 LA
for (const old of [{ mv_installed: '1' }, { mem_done: '{"2026-12-20":1}' }]) {
  s = old; open = dev(s); a = open('?church=corona'); assert.strictEqual(a.cfg.CHURCH.visiting, true); assert.strictEqual(s.bb_church, 'lacc');
}
// 빈 기록은 흔적이 아니다
s = { mem_done: '{}' }; open = dev(s); a = open(''); assert.strictEqual(a.cfg.PICK, true); assert.strictEqual(a.api.firstVisit, true);
a = open('?church=sf'); assert.strictEqual(s.bb_church, 'sf'); assert.strictEqual(a.api.firstVisit, false);
console.log('default-church-browser ok');
