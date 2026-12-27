// 성구암송·발표 화면에서 교회소식으로 돌아갈 수 있는지(보던 교회·주·언어·자리) 확인한다.
// 로컬 HTTP + Chrome. 주보는 만든 예시다. 화면 저장: SHOTS=폴더 node tests/memory-back.cjs
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const root = 'http://127.0.0.1:8765/', weeks = ['2026-12-20', '2026-12-13'];
const LABEL = { ko: ['교회소식', '교회소식으로 돌아가기'], en: ['Church news', 'Back to church news'], es: ['Noticias', 'Volver a las noticias de la iglesia'] };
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
  async '암송 말씀을 매일 성경에서 보기'(b) {
    const page = await open(b, '?church=lacc', [390, 844], 'lacc', 'ko');
    await atNews(page, 'lacc', weeks[0]);
    await page.locator('#memoryAppLink').waitFor();
    const link = page.locator('#memoryBibleLink');
    assert.equal(await link.innerText(), '매일 성경에서 읽기');
    assert.equal(await link.getAttribute('href'), 'https://ilhwan-moon.github.io/bible/?book=54&chapter=3&verse=16');
    assert.ok((await link.boundingBox()).height >= 48);
    if (process.env.SHOTS) for (const w of [320, 390, 820, 1280]) {
      await page.setViewportSize({ width: w, height: 844 });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await page.locator('#sec-memory').screenshot({ path: process.env.SHOTS + '/bible-' + w + '.png' });
    }
    return page;
  },
  async '지난주·이번 주·다음 주 말씀을 누르면 매일 성경, 암송 앱 단추는 그 주로'(b) {
    const page = await open(b, '?church=lacc', [390, 844], 'lacc', 'ko');
    await atNews(page, 'lacc', weeks[0]);
    await page.locator('#memoryAppLink').waitFor();
    for (const [w, sunday] of [['Last', '2026-12-13'], ['Next', '2026-12-27']]) {
      await page.locator('#memory' + w + 'Block summary').click();
      const text = await page.locator('#memory' + w + 'Text a').getAttribute('href');
      assert.match(text, /^https:\/\/ilhwan-moon\.github\.io\/bible\/\?book=\d+&chapter=\d+&verse=\d+$/);
      assert.equal(await page.locator('#memory' + w + 'Bible').getAttribute('href'), text);
      assert.equal(new URL(await page.locator('#memory' + w + 'App').evaluate(a => a.href)).hash, '#' + sunday);
    }
    if (process.env.SHOTS) for (const w of [390, 820, 1280]) {
      await page.setViewportSize({ width: w, height: 1400 });
      await page.locator('#sec-memory').screenshot({ path: process.env.SHOTS + '/tap-' + w + '.png' });
    }
    await page.setViewportSize({ width: 390, height: 844 });
    const [bible] = await Promise.all([page.waitForEvent('popup'), page.locator('#memoryText a').click()]);
    await bible.close();
    await page.locator('#practiceBtn').click();   // 연습 중에는 낱말만 드러나고 이동하지 않는다
    assert.equal(await page.locator('#memoryText a').count(), 0);
    await page.locator('#practiceBtn').click();
    await page.locator('#memoryNextApp').click();
    await page.waitForURL(u => u.pathname === '/memory/' && u.hash === '#2026-12-27');
    await page.locator('h1.ref').waitFor();
    await page.locator('.bar .back').click();
    await atNews(page, 'lacc', weeks[0]);
    await page.locator('#memoryNextApp').waitFor();   // 펼친 채로 돌아온다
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
for (const size of [[320, 640], [360, 740], [390, 844], [700, 900], [820, 1180], [1280, 800]]) for (const lang of ['ko', 'en', 'es'])
  cases['단추 모양 ' + size[0] + ' ' + lang] = async b => {
    const page = await open(b, 'memory/', size, 'lacc', lang);
    await page.locator('h1.ref').waitFor();
    const back = page.locator('.bar .back'), box = await back.boundingBox();
    assert.equal(await back.innerText(), LABEL[lang][0]);
    assert.equal(await page.locator('.foot .back').innerText(), LABEL[lang][1]);
    assert.ok(box.height >= 48 && box.x >= 0 && box.x + box.width <= size[0]);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.ok((await page.locator('.bar').boundingBox()).height <= (size[0] < 360 ? 130 : 76));   // 머리말이 두 줄로 늘지 않는다
    if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/memory-' + size[0] + '-' + lang + '.png' });
    return page;
  };

(async () => {
  const browser = await chromium.launch(process.env.CI ? { channel: 'chrome' } : {});
  try {
    const results = await Promise.allSettled(Object.entries(cases).map(async ([name, run]) => {
      const page = await run(browser);
      assert.deepEqual(page.errors, []);
      await page.context().close();
      return name;
    }));
    const bad = results.map((r, i) => r.status === 'rejected' ? Object.keys(cases)[i] + ': ' + r.reason.stack : '').filter(Boolean);
    assert.deepEqual(bad, [], bad.join('\n'));
    console.log('memory-back: ' + results.length + '개 통과');
  } finally { await browser.close(); }
})().catch(e => { console.error(e.message); process.exitCode = 1; });
