// 샌프란시스코 소식지(영·한 병기 PDF) 분석기 시험. 입력은 실제 PDF 글자 순서를 그대로 두고 이름·주소만 바꾼 예시.
const assert = require('assert');
const vm = require('vm');
const fs = require('fs');
const path = require('path');
const ctx = {};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'apps-script', 'Code.gs'), 'utf8') + ';this.parseSF=parseSF;this.CONFIG=CONFIG;this.PROFILES=PROFILES;', ctx);

// 스크립트 속성이 없으면(=기존 LA 배포) LA 설정 그대로
assert.strictEqual(ctx.CONFIG.FOLDER_ID, '19HEEkhf4BLC8tjOvx7Lg3dJsVbKHyFn9');
assert.deepStrictEqual(Array.from(ctx.CONFIG.LANGS), ['ko', 'en', 'es']);
assert.strictEqual(ctx.PROFILES.sf.FOLDER_ID, '1H22fiAu-sQQzBqGTCT3hVuYapuKMUJPK');

// 두 가지 글자 순서: Drive 미리보기 글자(text)와 Apps Script OCR 글자(ocr, 방향 제어 문자·띄어 쓴 책 이름 포함)
['sf-bulletin-text.txt', 'sf-bulletin-ocr.txt'].forEach(name => {
  const r = ctx.parseSF(fs.readFileSync(path.join(__dirname, 'fixtures', name), 'utf8'));
  assert.strictEqual(r.ko.memoryVerseRef, '요한복음 14:27');
  assert.strictEqual(r.en.memoryLastRef, 'Acts 24:15');
  assert.strictEqual(r.ko.memoryLastRef, '사도행전 24:15');
  assert.strictEqual(r.en.memoryNextRef, 'Matthew 11:28-30');
  assert.strictEqual(r.ko.memoryNextRef, '마태복음 11:28-30');
  assert.ok(/^Peace I leave with you.*afraid\.$/.test(r.en.memoryVerseText), r.en.memoryVerseText);
  assert.ok(/^평안을 너희에게.*말라$/.test(r.ko.memoryVerseText), r.ko.memoryVerseText);
  assert.ok(/함이라$/.test(r.ko.memoryLastText) && !/어머니회|한하나|최마가/.test(r.ko.memoryLastText), r.ko.memoryLastText);
  assert.ok(/burden is light/.test(r.en.memoryNextText) && !/Pay with/.test(r.en.memoryNextText));
  assert.ok(!/ㅣ|Monthly/.test(r.ko.memoryNextText), r.ko.memoryNextText);
  assert.deepStrictEqual(Array.from(r.en.schedule), ['12/16 | Wednesday sermon - 7:30PM, San Francisco Church', '12/19 | YA fellowship - 6:00PM, San Francisco Church']);
  assert.deepStrictEqual(Array.from(r.ko.schedule), ['12/16 | 수요말씀 - 오후 7시 30분, 샌프란시스코 교회당', '12/19 | 청년모임 - 오후 6시, 샌프란시스코 교회당']);
  assert.ok(/^B\. Minho - .*keep pray\.$/.test(r.en.prayer[0]));
  assert.ok(/^김민호b - .*기도부탁$/.test(r.ko.prayer[0]));
  assert.deepStrictEqual(Array.from(r.ko.announcements), ['샌프란시스코 교회 입당식']);
  assert.deepStrictEqual(Array.from(r.en.announcements), ['SF Church Opening Ceremony']);
  assert.strictEqual(r.en.offering[0], 'Zelle | offering@example.org');
  assert.strictEqual(r.en.prayer.length, 1);
  assert.strictEqual(r.ko.prayer.length, 1);
});
console.log('sf-parser ok');
