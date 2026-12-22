// 데이터 시트를 잠깐 못 열어도 빈 시트로 바꾸지 않는지 확인
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const code = fs.readFileSync('apps-script/Code.gs', 'utf8');

function setup(sheetId, failures) {
  const props = new Map(sheetId ? [['sheetId', sheetId]] : []);
  const seen = { opened: 0, created: 0 };
  const range = { setValues: () => range, setFontWeight: () => range, setFontSize: () => range };
  const guide = { setName() {}, getRange: () => range, setColumnWidth() {} };
  const ctx = {
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props.get(k) || null, setProperty: (k, v) => props.set(k, v) }) },
    Utilities: { sleep() {} },
    DriveApp: { getFileById: () => ({ moveTo() {} }), getFolderById: () => ({}) },
    SpreadsheetApp: {
      openById(id) { if (seen.opened++ < failures) throw new Error('Service error'); return { id }; },
      create() { seen.created++; return { getSheets: () => [guide], getId: () => 'new-sheet' }; }
    }
  };
  vm.runInNewContext(code, ctx);
  return { open: ctx.getSpreadsheet_, props, seen };
}

test('잠깐 실패하면 다시 열고 연결을 그대로 둔다', () => {
  const s = setup('old-sheet', 2);
  assert.equal(s.open().id, 'old-sheet');
  assert.equal(s.seen.created, 0);
});

test('계속 실패하면 오류를 내고 새 시트를 만들지 않는다', () => {
  const s = setup('old-sheet', Infinity);
  assert.throws(s.open, /데이터 시트를 열지 못했습니다/);
  assert.equal(s.seen.opened, 3);
  assert.equal(s.seen.created, 0);
  assert.equal(s.props.get('sheetId'), 'old-sheet');
});

test('연결된 시트가 없는 첫 설치에서는 새로 만든다', () => {
  const s = setup('', 0);
  s.open();
  assert.equal(s.seen.created, 1);
  assert.equal(s.props.get('sheetId'), 'new-sheet');
});
