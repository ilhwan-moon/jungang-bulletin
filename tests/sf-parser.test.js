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

// 12/20 소식지(Apps Script OCR): "L ast week", 하이픈 없는 "2 830"·"12 13" 같은 갈라진 숫자도 지난주 요14:27 · 이번주 마11:28-30 · 다음주 잠14:12-13으로 읽는다
{
  const r = ctx.parseSF(fs.readFileSync(path.join(__dirname, 'fixtures', 'sf-bulletin-1220.txt'), 'utf8'));
  assert.strictEqual(r.ko.memoryLastRef, '요한복음 14:27');
  assert.strictEqual(r.en.memoryLastRef, 'John 14:27');
  assert.strictEqual(r.ko.memoryVerseRef, '마태복음 11:28-30');
  assert.strictEqual(r.en.memoryVerseRef, 'Matthew 11:28-30');
  assert.strictEqual(r.ko.memoryNextRef, '잠언 14:12-13');
  assert.strictEqual(r.en.memoryNextRef, 'Proverbs 14:12-13');
  assert.ok(/^평안을 너희에게/.test(r.ko.memoryLastText) && /^Peace I leave/.test(r.en.memoryLastText));
  assert.ok(/^수고하고 무거운 짐/.test(r.ko.memoryVerseText) && /burden is light/.test(r.en.memoryVerseText));
}
console.log('sf-parser ok');

// 브라우저용 sf-memory.js는 Code.gs에서 생성된 복사본: 최신이어야 하고 같은 결과를 내야 한다
{
  const { execFileSync } = require('child_process');
  execFileSync('node', [path.join(__dirname, '..', 'scripts', 'gen_sf_memory.js'), '--check']);
  const SfMemory = require('../sf-memory.js');
  const raw = fs.readFileSync(path.join(__dirname, 'fixtures', 'sf-bulletin-1220.txt'), 'utf8');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(SfMemory.parse(raw))), JSON.parse(JSON.stringify(ctx.parseSF(raw))).en ? { en: pick(ctx.parseSF(raw).en), ko: pick(ctx.parseSF(raw).ko) } : {});
  function pick(o) { const x = {}; Object.keys(o).filter(k => /^memory/.test(k)).forEach(k => x[k] = o[k]); return x; }
}
console.log('sf-memory ok');
