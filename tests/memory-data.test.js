const assert = require('assert');
const M = require('../memory-data.js');
const d = require('../memory/data.json');
// 기준 주 앵커는 그대로 나와야 한다
d.anchors.forEach(a => assert.strictEqual(M.entryFor(d, a.week).r[0].replace('~', '-'), a.ref.replace('~', '-'), a.week));
// 주 중간 날짜도 같은 주일로 계산, 다음 주는 index+1
assert.strictEqual(M.entryFor(d, '2026-12-09'), M.entryFor(d, '2026-12-06'));
assert.strictEqual(M.entryFor(d, '2026-12-13'), d.entries[6]);
// 이전 앵커 구간(2026-09-06 기준)은 그 앵커로 계산: 11-29 → 237+12 = 249 % 244 = 5
assert.strictEqual(M.entryFor(d, '2026-11-29'), d.entries[5]);
const p = M.parts(M.entryFor(d, '2026-12-06'), 'en');
assert.ok(p.ref.startsWith('John 5:39') && p.text.includes('Search the scriptures'));
assert.strictEqual(M.entryFor(null, '2026-12-06'), null);
assert.strictEqual(M.entryFor(d, 'bad'), null);

// 다른 교회: 같은 목록, 교회마다 다른 차례. 주보에 적힌 구절 그대로여야 한다
const at = (w, c) => M.entryFor(d, w, c).r[0];
assert.strictEqual(M.entryFor(d, '2026-12-27', 'lacc'), M.entryFor(d, '2026-12-27'));
[['2026-12-06', '사도행전 24:15'], ['2026-12-13', '요한복음 14:27'], ['2026-12-20', '마태복음 11:28-30'], ['2026-12-27', '잠언 14:12-13']].forEach(x => assert.strictEqual(at(x[0], 'sf'), x[1]));   // SF 12/13·12/20 소식지
const cb = require('../data/corona/bulletins.json');
cb.weeks.forEach(w => { if (cb.bulletins[w].ko && cb.bulletins[w].ko.memoryVerseRef) assert.strictEqual(at(w, 'corona'), cb.bulletins[w].ko.memoryVerseRef, w); });
assert.strictEqual(M.entryFor(d, '2026-12-27', 'lv'), null);   // 일정이 없는 교회에 LA 말씀을 보이지 않는다
// 열린 교회는 모두 일정과 홈 화면 바로가기 파일이 있다
const R = require('../churches.js')(null);
R.list().filter(c => c.status === 'active' && c.slug !== 'lacc').forEach(c => {
  assert.ok(R.CHURCHES[c.slug].MEMORY === false || M.entryFor(d, '2026-12-27', c.slug), c.slug);
  assert.strictEqual(require('fs').readFileSync(__dirname + '/../memory/manifest.' + c.slug + '.webmanifest', 'utf8').includes('?church=' + c.slug + '&'), true);
});
// 네 언어가 모두 있고, 중국어에 편집 주석이 섞이지 않는다
d.entries.forEach(e => { assert.strictEqual(e.r.length, 4); assert.strictEqual(e.c.length, 4); e.v.forEach(v => { ['ko', 'en', 'es', 'zh'].forEach(l => assert.ok(v[l] && v[l].trim(), e.r[0] + l)); assert.ok(!/或译|原文|有古卷/.test(v.zh), e.r[0]); }); });
// 한글 본문이 저장소의 개역한글 그 절과 같은 말씀이다(다른 절 본문이 들어간 적이 있다)
const B = [...require('fs').readFileSync(__dirname + '/../bible.js', 'utf8').matchAll(/\['([^']*)', '([^']*)', '[^']+', '[^']+', '[^']*', '[^']*'\]/g)];
d.entries.forEach(e => {
  const name = e.r[1].replace(/ \d+:.*/, ''), b = B.find(x => x[1] === name || x[1] + 's' === name), J = require('../bible/krv/' + b[2] + '.json');
  e.v.forEach(v => {
    const [c, n] = v.v.split(':'), h = s => s.replace(/[^가-힣]/g, ''), a = h(v.ko.replace(/^\([^)]*\)/, '')), t = h(J[c - 1][n - 1]);
    let k = 0; for (let i = 0; i < a.length - 3; i++) if (t.includes(a.slice(i, i + 3))) k++;
    assert.ok(k / Math.max(1, a.length - 3) >= .6, e.r[0] + ' ' + v.v);
  });
});

// 주보와 어긋나면 그 교회 기준 주만 바뀐다
const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mem-'));
function sync(church, bulletins) {
  fs.copyFileSync(__dirname + '/../memory/data.json', dir + '/data.json'); fs.writeFileSync(dir + '/b.json', JSON.stringify({ bulletins }));
  execFileSync('python3', [__dirname + '/../scripts/sync_memory.py', '--church', church, '--file', dir + '/b.json', '--data', dir + '/data.json']);
  return JSON.parse(fs.readFileSync(dir + '/data.json', 'utf8'));
}
const ref = r => ({ memoryVerseRef: r }), W = '2027-01-10';
let x = sync('sf', { [W]: { date: W, en: ref('Psalm 4:7-8') } });
assert.strictEqual(M.entryFor(x, W, 'sf').r[0], '시편 4:7-8'); assert.deepStrictEqual(x.anchors, d.anchors); assert.deepStrictEqual(x.churches.corona, d.churches.corona);
x = sync('corona', { '2026-12-27': { date: '2026-12-27', ko: ref('로마서 8:22-23'), en: ref('Romans 8:22-23'), es: ref('1 Corintios 9:25') } });
assert.deepStrictEqual(x, d);   // 한 언어만 다르면 따라가지 않는다
x = sync('corona', { [W]: { date: W, ko: ref('로마서 8:22-23'), es: ref('1 Corintios 9:25') } });
assert.deepStrictEqual(x, d);   // 반반이면 건너뛴다
x = sync('lacc', { [W]: { date: W, ko: ref('요한일서 1:5') } });
assert.strictEqual(M.entryFor(x, W).r[0], '요한1서 1:5');
assert.match(execFileSync('node', [__dirname + '/../scripts/fetch_bulletins.js', 'corona'], { encoding: 'utf8' }), /"memoryVerseRef":"/);   // 책 표를 읽지 못하면 실패한다
x = sync('lv', { [W]: { date: W, ko: ref('요한복음 5:39') } });
assert.strictEqual(M.entryFor(x, W, 'lv').r[0], '요한복음 5:39');   // 새 교회의 첫 일정
fs.rmSync(dir, { recursive: true });
console.log('memory-data ok');
