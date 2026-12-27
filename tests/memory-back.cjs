// 성구암송·발표 화면에서 교회소식으로 돌아갈 수 있는지(보던 교회·주·언어·자리) 확인한다.
// 로컬 HTTP + Chrome. 주보는 만든 예시다. 화면 저장: SHOTS=폴더 node tests/memory-back.cjs
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const root = 'http://127.0.0.1:8765/', weeks = ['2026-12-20', '2026-12-13'];
const LABEL = { ko: ['교회소식', '교회소식으로 돌아가기'], en: ['Church news', 'Back to church news'], es: ['Noticias', 'Volver a las noticias de la iglesia'], zh: ['教会消息', '返回教会消息'] };
const L = date => ({ sermonTitle: 'Test ' + date, memoryVerseRef: '디모데후서 3:16', memoryVerseText: '모든 성경은' });
const bulletin = date => ({ date, ko: L(date), en: L(date), es: L(date) });

async function open(browser, path, size, home, lang) {
  const context = await browser.newContext({ viewport: { width: size[0], height: size[1] }, serviceWorkers: 'block', locale: 'ko-KR' });
  const page = await context.newPage();
  page.setDefaultTimeout(7000);
  page.errors = [];
  page.on('pageerror', e => page.errors.push(e.message));
  await page.addInitScript(([home, lang]) => {
    localStorage.setItem('bb_setup', '1'); localStorage.setItem('bb_presentTip', '1');
    if (!localStorage.bb_church) localStorage.setItem('bb_church', home);
    if (!localStorage.bb_lang) localStorage.setItem('bb_lang', lang);
  }, [home, lang]);
  await context.route('**/*', route => {
    const u = new URL(route.request().url());
    if (u.host === 'script.google.com') {
      const d = weeks.includes(u.searchParams.get('week')) ? u.searchParams.get('week') : weeks[0];
      return route.fulfill({ json: u.searchParams.has('live') ? { live: false } : { weeks, bulletin: bulletin(d) } });
    }
    return u.host === '127.0.0.1:8765' ? route.continue() : route.abort();
  });
  await page.goto(root + path);
  return page;
}
const slug = page => page.evaluate(() => window.BULLETIN_CONFIG?.CHURCH?.slug);
async function atNews(page, church, date) {
  await page.waitForURL(u => u.pathname === '/');
  await page.waitForFunction(d => document.querySelector('#sermonTitle')?.textContent === 'Test ' + d, date);
  assert.equal(await slug(page), church);
}
async function toMemory(page) {
  await page.locator('#memoryAppLink').click();
  await page.waitForURL(u => u.pathname === '/memory/');
  await page.locator('h1.ref').waitFor();
}

const cases = {
  async '보던 자리로 돌아감'(b) {
    const page = await open(b, '?church=lacc', [390, 844], 'lacc', 'ko');
    await atNews(page, 'lacc', weeks[0]);
    await page.locator('#memoryAppLink').evaluate(a => scrollTo({ top: a.getBoundingClientRect().top + scrollY - 200, behavior: 'instant' }));
    await page.waitForTimeout(500);
    const y = await page.evaluate(() => scrollY);
    assert.ok(y > 100);
    await toMemory(page);
    await page.locator('#nextBtn').click();   // 안에서 주를 옮겨도 한 번에 돌아간다
    await page.locator('.bar .back').click();
    await atNews(page, 'lacc', weeks[0]);
    await page.waitForFunction(y => Math.abs(scrollY - y) < 20, y);
    return page;
  },
  async '둘러보던 교회와 지난 주, 바꾼 언어'(b) {
    const page = await open(b, '?church=lacc&week=' + weeks[1], [390, 844], 'sf', 'ko');   // 내 교회는 SF, LA를 둘러보는 중
    await atNews(page, 'lacc', weeks[1]);
    await toMemory(page);
    await page.locator('#lang [data-l=en]').click();
    await page.locator('.bar .back').click();
    await atNews(page, 'lacc', weeks[1]);
    assert.equal(await page.locator('html').getAttribute('lang'), 'en');
    assert.equal(await page.evaluate(() => localStorage.bb_church), 'sf');
    return page;
  },
  async '천천히 열려도 두 번 눌러 한 번만 돌아감'(b) {
    const page = await open(b, 'present.html?church=lacc', [390, 844], 'lacc', 'ko');
    await page.goto(root + '?church=lacc');
    await atNews(page, 'lacc', weeks[0]);
    await toMemory(page);
    await page.context().route(u => u.pathname === '/' && u.port === '8765', async r => { await new Promise(f => setTimeout(f, 500)); await r.continue(); });
    await page.locator('.bar .back').evaluate(a => { a.click(); setTimeout(() => a.click(), 200); });
    await atNews(page, 'lacc', weeks[0]);
    await page.waitForTimeout(900);
    assert.equal(new URL(page.url()).pathname, '/');
    return page;
  },
  async '언어를 바꾸고 새로고침한 뒤 돌아감'(b) {
    const page = await open(b, '?church=lacc', [390, 844], 'lacc', 'ko');
    await atNews(page, 'lacc', weeks[0]);
    await toMemory(page);
    await page.locator('#lang [data-l=en]').click();
    await page.reload();
    await page.locator('h1.ref').waitFor();
    await page.locator('.bar .back').click();
    await atNews(page, 'lacc', weeks[0]);
    assert.equal(await page.locator('html').getAttribute('lang'), 'en');
    return page;
  },
  async '성구암송을 바로 연 경우와 잘못된 주소 값'(b) {
    const page = await open(b, 'memory/?church=%22%3E%3Cimg&week=x', [390, 844], 'lacc', 'ko');
    await page.locator('h1.ref').waitFor();
    assert.equal(await page.locator('.bar .back').getAttribute('href'), '../');
    await page.locator('.foot .back').click();
    await atNews(page, 'lacc', weeks[0]);
    return page;
  },
  async '같은 화면에서 열린 발표 화면 닫기'(b) {
    const page = await open(b, '?church=lacc&week=' + weeks[1], [390, 844], 'sf', 'ko');
    await atNews(page, 'lacc', weeks[1]);
    await page.evaluate(() => { window.open = () => null; });
    await page.locator('#presentBtn').click();
    await page.waitForURL(u => u.pathname === '/present.html');
    await page.locator('#closeBtn').click();
    await atNews(page, 'lacc', weeks[1]);
    return page;
  },
  async 'LA 암송 카드: 세 주 말씀이 펼쳐져 있고, 말씀에는 링크가 없고, 앱 단추만 이동'(b) {
    const page = await open(b, '?church=lacc', [390, 844], 'lacc', 'ko');
    await atNews(page, 'lacc', weeks[0]);
    await page.locator('#memoryAppLink').waitFor();
    for (const lang of ['en', 'es', 'ko']) {
      await page.evaluate(l => document.querySelector('[data-lang="' + l + '"]').click(), lang);
      for (const id of ['memoryText', 'memoryRef', 'memoryLastText', 'memoryLastRef', 'memoryNextText', 'memoryNextRef'])
        assert.ok(await page.locator('#' + id).isVisible() && (await page.locator('#' + id).textContent()).trim(), lang + ' ' + id);
      assert.deepEqual(await page.locator('#sec-memory a').evaluateAll(a => a.map(x => x.id)), ['memoryAppLink']);
    }
    assert.equal(await page.locator('#practiceBtn').isVisible(), false);
    if (process.env.SHOTS) for (const w of [320, 390, 820, 1280]) {
      await page.setViewportSize({ width: w, height: 1400 });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await page.locator('#sec-memory').screenshot({ path: process.env.SHOTS + '/three-' + w + '.png' });
    }
    await page.locator('#memoryText').click();   // 말씀을 눌러도 그대로 있다
    assert.equal(page.context().pages().length, 1);
    assert.ok((await page.locator('#memoryAppLink').boundingBox()).height >= 48);
    await toMemory(page);
    return page;
  },
  async '코로나: 카드에는 링크 없이 앱 단추, 앱은 코로나 말씀, 돌아오면 코로나'(b) {
    const page = await open(b, '?church=corona', [390, 844], 'corona', 'ko');
    await page.locator('#memoryAppLink').waitFor();
    const REF = { ko: '로마서 8:22-23', en: 'Romans 8:22-23', zh: '罗马书 8:22-23', es: 'Romanos 8:22-23' };
    for (const lang of ['en', 'es', 'zh', 'ko']) {
      await page.evaluate(l => document.querySelector('[data-lang="' + l + '"]').click(), lang);
      assert.deepEqual(await page.locator('#sec-memory a').evaluateAll(a => a.map(x => x.id)), ['memoryAppLink']);
    }
    assert.equal(await page.locator('#practiceBtn').isVisible(), false);
    if (process.env.SHOTS) await page.locator('#sec-memory').screenshot({ path: process.env.SHOTS + '/card-corona.png' });
    await toMemory(page);
    await page.evaluate(() => { location.hash = '2026-12-27'; });
    for (const lang of ['ko', 'en', 'zh', 'es']) {
      await page.locator('#lang [data-l=' + lang + ']').click();
      await page.waitForFunction(r => document.querySelector('h1.ref').textContent === r, REF[lang]);
    }
    await page.locator('#lang [data-l=zh]').click();
    assert.equal(await page.locator('html').getAttribute('lang'), 'zh-CN');
    await page.locator('#now [data-hide]').click();   // 중국어도 가리고 외우기가 된다
    assert.ok(await page.locator('#now .w i').count() > 5);
    await page.locator('.bar .back').click();
    await page.waitForURL(u => u.pathname === '/');
    await page.waitForFunction(() => document.querySelector('#memoryText')?.textContent);
    assert.equal(await slug(page), 'corona');
    return page;
  },
  async 'SF: 한국어·영어만, 주보에 암송이 없어도 SF 일정으로'(b) {
    const page = await open(b, '?church=sf', [390, 844], 'sf', 'ko');
    await atNews(page, 'sf', weeks[0]);
    await page.waitForFunction(() => /평안을 너희에게/.test(document.querySelector('#memoryLastText').textContent));   // 예시 주보에는 지난주가 없다
    assert.match(await page.locator('#memoryNextRef').textContent(), /잠언 14:12/);
    if (process.env.SHOTS) await page.locator('#sec-memory').screenshot({ path: process.env.SHOTS + '/card-sf.png' });
    await toMemory(page);
    assert.equal(await page.locator('h1.ref').textContent(), '마태복음 11:28-30');
    assert.deepEqual(await page.locator('#lang button:visible').evaluateAll(a => a.map(x => x.dataset.l)), ['ko', 'en']);
    await page.locator('.bar .back').click();
    await atNews(page, 'sf', weeks[0]);
    return page;
  },
  async '성구암송을 바로 열면 내 교회, 고르면 그 교회, 외웠어요는 교회마다 따로'(b) {
    const page = await open(b, 'memory/#2026-12-27', [390, 844], 'sf', 'ko');
    const ref = r => page.waitForFunction(r => document.querySelector('h1.ref')?.textContent === r, r);
    await ref('잠언 14:12-13');
    assert.match(await page.locator('link[rel=manifest]').getAttribute('href'), /manifest\.sf\./);
    await page.locator('#memoBtn').click();
    assert.equal(await page.locator('#memoBtn').getAttribute('aria-pressed'), 'true');
    await page.locator('#churchSel').selectOption('lacc');
    await ref('디모데후서 3:16-17');
    assert.equal(await page.locator('#memoBtn').getAttribute('aria-pressed'), 'false');
    assert.equal(await page.evaluate(() => localStorage.bb_church), 'sf');   // 둘러봐도 내 교회는 그대로
    assert.match(await page.locator('link[rel=manifest]').getAttribute('href'), /manifest\.sf\./);
    await page.locator('#memoBtn').click();
    assert.deepEqual(await page.evaluate(() => Object.keys(JSON.parse(localStorage.mem_done)).sort()), ['2026-12-27', 'sf_2026-12-27']);
    await page.locator('.bar .back').click();
    await atNews(page, 'lacc', weeks[0]);
    return page;
  },
  async '처음 온 기기에서 주소만 열면 선택 화면 없이 LA'(b) {
    const context = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', locale: 'ko-KR' });
    const page = await context.newPage();
    page.errors = []; page.on('pageerror', e => page.errors.push(e.message));
    await context.route('**/*', r => new URL(r.request().url()).host === '127.0.0.1:8765' ? r.continue() : r.abort());
    await page.goto(root + 'memory/#2026-12-27');
    await page.waitForFunction(() => document.querySelector('h1.ref')?.textContent === '디모데후서 3:16-17');
    assert.equal(await page.locator('#churchPicker').count(), 0);
    assert.equal(await page.evaluate(() => localStorage.getItem('bb_church')), null);
    await page.locator('#lang [data-l=en]').click();   // 언어를 먼저 바꿔도 처음 고른 교회가 내 교회
    await page.locator('#churchSel').selectOption('sf');
    await page.waitForFunction(() => document.querySelector('h1.ref')?.textContent === 'Proverbs 14:12-13');
    assert.equal(await page.evaluate(() => localStorage.bb_church), 'sf');
    await page.locator('#churchSel').focus();   // 교회 고르기에서 누른 화살표가 주를 옮기지 않는다
    await page.locator('#churchSel').dispatchEvent('keydown', { key: 'ArrowRight', bubbles: true });
    assert.equal(await page.locator('h1.ref').textContent(), 'Proverbs 14:12-13');
    return page;
  },
  async '새 창 발표 화면 닫기'(b) {
    const page = await open(b, '?church=lacc', [1280, 800], 'lacc', 'ko');
    await atNews(page, 'lacc', weeks[0]);
    const [w] = await Promise.all([page.waitForEvent('popup'), page.locator('#presentBtn').click()]);
    const closed = w.waitForEvent('close');
    await w.locator('#closeBtn').click().catch(() => {});   // 누르는 순간 창이 닫혀 오류로 보일 수 있다
    await closed;
    return page;
  },
};
for (const size of [[320, 640], [360, 740], [390, 844], [700, 900], [820, 1180], [1280, 800]]) for (const [church, lang] of [['lacc', 'ko'], ['lacc', 'en'], ['lacc', 'es'], ['sf', 'en'], ['corona', 'ko'], ['corona', 'en'], ['corona', 'es'], ['corona', 'zh']])
  cases['단추 모양 ' + church + ' ' + size[0] + ' ' + lang] = async b => {
    const page = await open(b, 'memory/', size, church, lang);
    await page.locator('h1.ref').waitFor();
    const back = page.locator('.bar .back'), box = await back.boundingBox();
    assert.equal(await back.innerText(), LABEL[lang][0]);
    assert.equal(await page.locator('.foot .back').innerText(), LABEL[lang][1]);
    assert.ok(box.height >= 48 && box.x >= 0 && box.x + box.width <= size[0]);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.ok((await page.locator('.bar').boundingBox()).height <= (size[0] < 360 || (church === 'corona' && size[0] < 390) ? 130 : 76));   // 머리말이 두 줄로 늘지 않는다(네 언어는 작은 휴대폰에서만 두 줄)
    if (church === 'corona') for (const w of await page.locator('#lang button').evaluateAll(a => a.map(x => x.getBoundingClientRect().width))) assert.ok(w >= 40, '언어 단추 폭 ' + w);
    if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/memory-' + church + '-' + size[0] + '-' + lang + '.png' });
    return page;
  };

(async () => {
  const browser = await chromium.launch(process.env.CI ? { channel: 'chrome' } : {});
  try {
    // 한꺼번에 다 열면 느린 기기에서 시간 초과가 나 여섯 개씩 연다. 일부만: ONLY=낱말
    const todo = Object.entries(cases).filter(([name]) => name.includes(process.env.ONLY || '')), results = [];
    await Promise.all(Array.from({ length: 6 }, async () => {
      for (let c; (c = todo.shift());) {
        const [name, run] = c;
        try {
          const page = await run(browser);
          assert.deepEqual(page.errors, []);
          await page.context().close();
          results.push('');
        } catch (e) { results.push(name + ': ' + e.stack); }
      }
    }));
    const bad = results.filter(Boolean);
    assert.deepEqual(bad, [], bad.join('\n'));
    console.log('memory-back: ' + results.length + '개 통과');
  } finally { await browser.close(); }
})().catch(e => { console.error(e.message); process.exitCode = 1; });
