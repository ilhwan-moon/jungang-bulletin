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
// 아무 흔적 없는 사람이 주소 없이 열면 LA가 기본
s = {}; open = dev(s); a = open(''); assert.strictEqual(a.cfg.CHURCH.slug, 'lacc'); assert.strictEqual(s.bb_church, 'lacc');
// 준비 중인 교회 링크는 기본이 되지 않는다
s = {}; open = dev(s); a = open('?church=lv'); assert.strictEqual(s.bb_church, undefined); assert.strictEqual(a.cfg.PENDING, true);
console.log('default-church-browser ok');
