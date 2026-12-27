const assert = require('assert');
const factory = require('../churches.js');
function el(tag) { return { tag, style: {}, children: [], attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, appendChild(c) { this.children.push(c); } }; }
const body = el('body');
const doc = { body, title: '', createElement: el, addEventListener() {} };
const win = { localStorage: { getItem: () => null, setItem() {}, length: 0, key: () => null }, location: { search: '' }, document: doc, navigator: { language: 'ko' }, BULLETIN_CONFIG: { CHURCH_NAME: { ko: 'LA 중앙교회', en: 'LA Central Church' } } };
factory(win, {});
const box = body.children[0];
assert.strictEqual(box.id, 'churchPicker');
const cards = box.children[2].children;
assert.deepStrictEqual(cards.map(c => c.attrs['data-pick']), ['lacc', 'sf', 'lv', 'corona']);
assert.deepStrictEqual(cards.map(c => c.href), ['?church=lacc&lang=ko', '?church=sf&lang=ko', '?church=lv&lang=ko', '?church=corona&lang=ko']);
// 화면 언어가 한국어여도 교회 이름은 영어로 보인다
assert.deepStrictEqual(cards.map(c => c.textContent), ['LA Central Church', 'San Francisco Church', 'Las Vegas Church', 'Corona Church']);
console.log('church-picker-render ok');
