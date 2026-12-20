// apps-script/Code.gs의 SF 암송 분석 부분을 브라우저용 sf-memory.js로 복사한다(분석 규칙을 한 곳에서만 고치기 위함).
// 사용: node scripts/gen_sf_memory.js [--check]   (--check: 파일이 최신이 아니면 실패)
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', 'apps-script', 'Code.gs'), 'utf8');
function cut(startRe, endRe) {
  const a = src.search(startRe); if (a < 0) throw new Error('not found ' + startRe);
  const rest = src.slice(a); const b = rest.search(endRe);
  return (b < 0 ? rest : rest.slice(0, b)).trimEnd();
}
const parts = [
  cut(/^const HANGUL_RE/m, /\n\n/),
  cut(/^function sfClean_/m, /\n}\n/) + '\n}',
  cut(/^const SF_NAMES_RE/m, /\nfunction sfMemory_/),
  cut(/^function sfMemory_/m, /\n}\n/) + '\n}',
];
// sfMemory_ 앞의 상수(SF_PRAYER_*·SF_MEM_HEAD_RE 등)와 sfVerses_가 cut 범위에 함께 들어 있다.
const out = `// 자동 생성 파일 — 고치지 말고 apps-script/Code.gs를 고친 뒤 \`node scripts/gen_sf_memory.js\` 실행.
// 샌프란시스코 소식지 암송(지난주·이번주·다음주) 분석. 시트(Apps Script)가 못 읽은 값을 이 페이지에서 원문(raw)으로 다시 읽는다.
(function (root) {
  'use strict';
${parts.join('\n\n').split('\n').map(l => '  ' + l).join('\n')}
  // raw(영·한 병기 원문) → { en: {memory*Ref/Text}, ko: {...} }
  function parse(raw) { return sfMemory_(sfClean_(raw || '')); }
  var api = { parse: parse };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SfMemory = api;
})(typeof window !== 'undefined' ? window : this);
`;
const target = path.join(__dirname, '..', 'sf-memory.js');
if (process.argv.includes('--check')) {
  if (!fs.existsSync(target) || fs.readFileSync(target, 'utf8') !== out) { console.error('sf-memory.js is stale: run node scripts/gen_sf_memory.js'); process.exit(1); }
  console.log('sf-memory.js up to date');
} else { fs.writeFileSync(target, out); console.log('wrote sf-memory.js'); }
