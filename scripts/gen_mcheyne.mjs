// 매일 성경 앱(bible 저장소)의 맥체인 읽기표를 mcheyne.js 로 옮깁니다. 두 앱의 날짜별 본문이 같아야 합니다.
//   node scripts/gen_mcheyne.mjs ../bible
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const { BOOKS } = createRequire(import.meta.url)('../bible.js');
const root = new URL('../', import.meta.url);
const { MCHEYNE } = await import(pathToFileURL(resolve(process.argv[2] || '../bible', 'js/mcheyne.js')));
// 절이 정해진 곳은 시작·끝 절을 모두 적는다(원본의 0 = 장 처음/끝)
const last = (b, c) => JSON.parse(readFileSync(new URL('bible/krv/' + BOOKS[b][1] + '.json', root), 'utf8'))[c - 1].length;
const rows = MCHEYNE.map(day => day.map(([b, c, f, t]) => (f || t ? [b, c, f || 1, t || last(b, c)] : [b, c])));
const src = readFileSync(new URL('mcheyne.js', root), 'utf8');
const out = src.replace(/\/\*ROWS\*\/[\s\S]*?\/\*END\*\//, () => '/*ROWS*/' + JSON.stringify(rows).replaceAll('],[[', '],\n[[') + '/*END*/');
writeFileSync(new URL('mcheyne.js', root), out);
console.log(rows.length, 'days', rows.flat().length, 'readings');
