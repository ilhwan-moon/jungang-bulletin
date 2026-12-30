// 이번 주 묵상 말씀 칸이 2027-01-01(LA)부터 맥체인으로 바뀌는지 시계를 옮겨 가며 확인한다.
// 로컬 HTTP(8765) + Chrome. 주보는 만든 예시다. 화면 저장: SHOTS=폴더 node tests/mcheyne-week.cjs
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const root = 'http://127.0.0.1:' + (process.env.PORT || 8765) + '/';
const D = { ko: ['일', '월', '화', '수', '목', '금', '토'], en: ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'], es: ['DOM', 'LUN', 'MAR', 'MIE', 'JUE', 'VIE', 'SAB'] };
// 실제 12월 27일 주보처럼 목요일(12/31)까지만 적혀 있다
const own = (l, n) => D[l].slice(0, n).map((d, i) => d + ' | ' + { ko: '말라기 ', en: 'Malachi ', es: 'Malaquías ' }[l] + (i % 4 + 1));
const lang = (l, date) => ({ sermonTitle: 'Test ' + date, readings: own(l, date === '2026-12-27' ? 5 : 7) });

async function open(b, o) {
  const context = await b.newContext({ viewport: { width: (o.size || [390, 844])[0], height: (o.size || [390, 844])[1] }, serviceWorkers: 'block', timezoneId: o.tz || 'America/Los_Angeles', deviceScaleFactor: o.dpr || 1 });
  const page = await context.newPage();
  page.errors = []; page.on('pageerror', e => page.errors.push(e.message));
  await page.clock.setFixedTime(new Date(o.now));
  await page.addInitScript(([l, size]) => { localStorage.setItem('bb_setup', '1'); localStorage.setItem('bb_presentTip', '1'); localStorage.setItem('bb_lang', l); if (size) localStorage.setItem('bb_size', size); }, [o.lang || 'ko', o.text || '']);
  await context.route('**/*', r => {
    const u = new URL(r.request().url());
    if (u.host === 'script.google.com') {
      if (u.searchParams.has('live')) return r.fulfill({ json: { live: false } });
      const w = o.weeks.includes(u.searchParams.get('week')) ? u.searchParams.get('week') : o.weeks[0];
      return r.fulfill({ json: { weeks: o.weeks, bulletin: w ? { date: w, ko: lang('ko', w), en: lang('en', w), es: lang('es', w) } : null } });
    }
    if (u.pathname === '/account.js' && o.account) return r.fulfill({ contentType: 'text/javascript', body: `(function(){ window.__st = ${JSON.stringify(o.account)};
      var copy = function () { return JSON.parse(JSON.stringify(window.__st)); }, u = { uid: 'test' }, no = function () { return Promise.resolve(); };
      window.ChurchAccount = { user: function () { return u; }, mount: function (el, h) { setTimeout(function () { h.onUser(u); }, 0); }, save: no, prepare: no, repaint: no,
        bible: { get: async function () { return copy(); }, update: async function (fn) { fn(window.__st); return copy(); } } }; })();` });
    if (u.pathname.endsWith('reading-plan.json') && o.noPlan) return r.abort();
    return u.href.startsWith(root) ? r.continue() : r.abort();
  });
  await page.goto(root + '?church=' + (o.church || 'lacc') + (o.path || ''));
  if (o.church) await page.waitForTimeout(1200); else await page.locator('#readings .day').first().waitFor();
  await page.waitForTimeout(400);
  return page;
}
const text = (p, s) => p.locator(s).evaluate(e => e.innerText.replace(/\s+/g, ' ').trim());
const tiles = p => p.locator('#readings .rd-go').evaluateAll(a => a.map(x => x.innerText.replace(/\s+/g, ' ').trim()));
const links = p => p.locator('#readings .rd-go').evaluateAll(a => a.map(x => x.search));
const JAN1 = ['창세기 1장', '마태복음 1장', '에스라 1장', '사도행전 1장'];

const cases = {
  async '12/31 밤 11:59: 주보 그대로'(b) {
    const p = await open(b, { now: '2026-12-31T23:59:00-08:00', weeks: ['2026-12-27'] });
    assert.equal(await text(p, '#h-readings'), '이번 주 묵상 말씀');
    assert.deepEqual(await tiles(p), ['말라기 1장']);
    assert.equal(await p.locator('#readings .day').count(), 7);
    assert.match(await text(p, '#readHint'), /1월 1일부터는 맥체인 성경읽기/);
    return p;
  },
  async '1/1 0시: 맥체인'(b) {
    const p = await open(b, { now: '2027-01-01T00:00:30-08:00', weeks: ['2026-12-27'] });
    assert.deepEqual(await tiles(p), JAN1);
    assert.deepEqual(await links(p), ['?book=0&chapter=1', '?book=39&chapter=1', '?book=14&chapter=1', '?book=43&chapter=1']);
    await p.locator('.chk').first().click();
    assert.match(await text(p, '.rd-prog'), /1\/4/);
    await p.locator('[data-rday="6"]').click();
    assert.deepEqual(await tiles(p), JAN1.map(x => x.replace('1장', '2장')));
    await p.locator('[data-rday="0"]').click();
    assert.deepEqual(await tiles(p), ['말라기 1장']);
    await p.locator('[data-rday="5"]').click();
    return p;
  },
  async '한국에서 보아도 LA 날짜로'(b) {
    const p = await open(b, { now: '2026-12-31T20:00:00-08:00', weeks: ['2026-12-27'], tz: 'Asia/Seoul' });
    assert.deepEqual(await tiles(p), ['말라기 1장']);
    return p;
  },
  async '1/3 주보에 다른 말씀이 있어도 맥체인'(b) {
    const p = await open(b, { now: '2027-01-03T09:00:00-08:00', weeks: ['2027-01-03', '2026-12-27'] });
    assert.equal(await text(p, '#h-readings'), '이번 주 맥체인 성경읽기');
    assert.deepEqual(await tiles(p), JAN1.map(x => x.replace('1장', '3장')));
    assert.doesNotMatch(await text(p, '#readHint'), /1월 1일부터/);
    return p;
  },
  async '새 주보가 아직 없어도, 일정표를 못 받아도 이번 주 맥체인'(b) {
    const p = await open(b, { now: '2027-01-05T09:00:00-08:00', weeks: ['2026-12-27'], noPlan: true });
    assert.deepEqual(await tiles(p), JAN1.map(x => x.replace('1장', '5장')));
    return p;
  },
  async '지난 12월 주보는 그대로'(b) {
    const p = await open(b, { now: '2027-01-05T09:00:00-08:00', weeks: ['2027-01-03', '2026-12-20'], path: '&week=2026-12-20' });
    assert.equal(await text(p, '#h-readings'), '이번 주 묵상 말씀');
    assert.deepEqual(await tiles(p), ['말라기 1장']);
    assert.doesNotMatch(await text(p, '#readHint'), /맥체인/);
    return p;
  },
  async '영어'(b) {
    const p = await open(b, { now: '2027-01-03T09:00:00-08:00', weeks: ['2027-01-03'], lang: 'en' });
    assert.equal(await text(p, '#h-readings'), 'This Week’s M’Cheyne Bible Reading');
    assert.deepEqual(await tiles(p), ['Genesis 3', 'Matthew 3', 'Ezra 3', 'Acts 3']);
    return p;
  },
  async '스페인어'(b) {
    const p = await open(b, { now: '2027-01-01T09:00:00-08:00', weeks: ['2026-12-27'], lang: 'es' });
    assert.deepEqual(await tiles(p), ['Génesis 1', 'Mateo 1', 'Esdras 1', 'Hechos 1']);
    return p;
  },
  async '절이 나뉜 긴 날도 칸을 넘지 않음'(b) {
    for (const [size, tx] of [[[390, 844], ''], [[320, 640], ''], [[390, 844], '3']]) for (const l of ['ko', 'es']) {
      const p = await open(b, { now: '2027-06-28T09:00:00-07:00', weeks: ['2027-06-27'], lang: l, size, text: tx });
      assert.ok((await tiles(p)).some(x => /119:145.176/.test(x)));
      const over = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth || [...document.querySelectorAll('.rd-go b,.rd-go small')].some(e => { const c = e.closest('.rd-tile').querySelector('.chk').getBoundingClientRect(), r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().right > c.left; }));
      assert.equal(over, false, size + l + tx);
      if (size[0] === 390 && l === 'ko' && !tx) { var keep = p; } else await p.context().close();
    }
    assert.ok((await links(keep)).some(x => x === '?book=18&chapter=119&verse=145'));
    return keep;
  },
  async '아이패드와 PC'(b) {
    for (const [n, size] of [['ipad', [820, 1180]], ['pc', [1440, 900]]]) {
      const p = await open(b, { now: '2027-01-01T09:00:00-08:00', weeks: ['2026-12-27'], size });
      assert.deepEqual(await tiles(p), JAN1);
      if (process.env.SHOTS) await p.locator('#sec-readings').screenshot({ path: process.env.SHOTS + '/' + n + '.png' });
      if (n === 'pc') return p; await p.context().close();
    }
  },
  async '샌프란시스코·코로나는 바뀌지 않음'(b) {
    const s = await open(b, { now: '2027-01-05T09:00:00-08:00', weeks: ['2027-01-03'], church: 'sf' });
    assert.ok(!(await s.evaluate(() => window.BULLETIN_CONFIG.MCHEYNE_FROM)));
    assert.doesNotMatch(await text(s, 'body'), /맥체인/);
    await s.context().close();
    const p = await open(b, { now: '2027-01-05T09:00:00-08:00', weeks: ['2027-01-03'], church: 'corona' });
    assert.equal(await p.locator('#sec-readings').isVisible(), false);
    return p;
  },
  async '로그인: 매일 성경과 같은 체크를 읽고 쓴다'(b) {
    // 2/15 = 창 48 · 눅 1:39-80 · 욥 14 · 고전 2. 앱에서 욥기를 체크해 둔 사람
    const p = await open(b, { now: '2027-02-15T09:00:00-08:00', weeks: ['2027-02-14'], account: { log: {}, done: { '2027:mcheyne': { '2027-02-15': { 2: '2027-02-15' } } }, plans: [{ id: 'mcheyne', year: 2027, start: '2027-01-01' }] } });
    const on = () => p.locator('#readings .chk').evaluateAll(a => a.map(x => x.getAttribute('aria-pressed') === 'true'));
    const st = () => p.evaluate(() => window.__st);
    assert.deepEqual(await on(), [false, false, true, false]);
    await p.locator('.chk').nth(1).click(); await p.locator('.chk').nth(0).click(); await p.waitForTimeout(200);
    assert.deepEqual(await on(), [true, true, true, false]);
    let s = await st();
    assert.deepEqual(s.done['2027:mcheyne']['2027-02-15'], { 0: '2027-02-15', 1: '2027-02-15', 2: '2027-02-15' });
    assert.deepEqual(s.log, { '2027-02-15': ['0.48'] });   // 누가복음 1장은 일부라 「읽은 장」에 넣지 않는다
    await p.locator('[data-rday="0"]').click();             // 어제의 누가복음 1:1-38 은 그대로 안 읽음
    assert.deepEqual(await on(), [false, false, false, false]);
    await p.locator('[data-rday="1"]').click();
    await p.locator('.chk').nth(0).click(); await p.locator('.chk').nth(1).click(); await p.waitForTimeout(200);
    s = await st();
    assert.deepEqual(s.done['2027:mcheyne'], { '2027-02-15': { 2: '2027-02-15' } });
    assert.deepEqual(s.log, {});
    return p;
  },
  async '로그인: 앱에서 맥체인을 안 쓰는 사람'(b) {
    const p = await open(b, { now: '2027-02-15T09:00:00-08:00', weeks: ['2027-02-14'], account: { log: { '2027-02-15': ['17.14'] }, done: {}, plans: [] } });
    const on = () => p.locator('#readings .chk').evaluateAll(a => a.map(x => x.getAttribute('aria-pressed') === 'true'));
    assert.deepEqual(await on(), [false, false, true, false]);
    await p.locator('.chk').nth(0).click(); await p.locator('.chk').nth(1).click(); await p.waitForTimeout(200);
    assert.deepEqual(await on(), [true, true, true, false]);
    assert.deepEqual(await p.evaluate(() => window.__st), { log: { '2027-02-15': ['17.14', '0.48'] }, done: {}, plans: [] });
    await p.locator('[data-rday="0"]').click();
    assert.equal((await on())[1], false);
    await p.locator('[data-rday="3"]').click();   // 미리 체크해도 보이고, 다시 누르면 풀린다
    await p.locator('.chk').nth(0).click(); await p.waitForTimeout(200);
    assert.equal((await on())[0], true);
    await p.locator('.chk').nth(0).click(); await p.waitForTimeout(200);
    assert.equal((await on())[0], false);
    assert.deepEqual((await p.evaluate(() => window.__st)).log, { '2027-02-15': ['17.14', '0.48'] });
    return p;
  },
};

(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome' });
  let bad = 0;
  await Promise.all(Object.entries(cases).map(async ([name, fn]) => {
    try {
      const p = await fn(b);
      assert.deepEqual(p.errors, []);
      if (process.env.SHOTS && await p.locator('#sec-readings').isVisible()) await p.locator('#sec-readings').screenshot({ path: process.env.SHOTS + '/' + name.replace(/[^\p{L}\d]+/gu, '-') + '.png' });
      await p.context().close(); console.log('ok', name);
    } catch (e) { bad++; console.log('FAIL', name, e.message.slice(0, 700)); }
  }));
  await b.close(); process.exit(bad ? 1 : 0);
})();
