// 샌프란시스코 표 칸 받기(doPost) 검증 규칙: 낱말이 원문에 있어야만 쓴다
const assert = require('assert');
const vm = require('vm');
const fs = require('fs');
const path = require('path');
const ctx = {};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'apps-script', 'Code.gs'), 'utf8') + ';this.ok=layoutTokensOk_;this.norm=layoutNorm_;this.F=LAYOUT_FIELDS;', ctx);
const raw = ctx.norm(fs.readFileSync(path.join(__dirname, 'fixtures', 'sf-bulletin-ocr.txt'), 'utf8') + ' Mother’s Group 식사 및 유아봉사 S. Hana / B. Mark 한하나s / 최마가b(2부)');
assert.ok(ctx.ok('12/16(수) | 수요말씀', raw));
assert.ok(ctx.ok('Wed 12/16 | Wednesday Sermon', raw));
assert.ok(ctx.ok("Meal & Children Care | Mother's Group S. Hana / B. Mark", raw));   // 따옴표 모양 차이 허용
assert.ok(ctx.ok('식사 및 유아봉사 | 한하나s / 최마가b(2부)', raw));
assert.ok(!ctx.ok('12/16(수) | 헌금 계좌 바뀜', raw));            // 원문에 없는 낱말은 거부
assert.ok(!ctx.ok('Wed 12/16 | Click http://evil.example', raw));
assert.deepStrictEqual(Array.from(ctx.F), ['weekPlan', 'monthPlan', 'volunteers', 'volunteersNext']);
console.log('sf-layout-post ok');
