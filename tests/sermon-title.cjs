// Chrome + playwright-core. 기본은 로컬 서버와 모의 응답, --live는 게시된 SF 카드만 읽는다.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const live = process.argv.includes('--live');
const root = live ? 'https://ilhwan-moon.github.io/jungang-bulletin/' : 'http://127.0.0.1:8765/';
const date = '2026-12-20';

async function check(browser, width, slug, lang) {
  const mobile = width === 390;
  const page = await browser.newPage({
    viewport: { width, height: mobile ? 844 : 900 }, isMobile: mobile, hasTouch: mobile,
    serviceWorkers: 'block'
  });
  const errors = [];
  page.on('pageerror', e => errors.push(e.name));
  await page.addInitScript(() => localStorage.setItem('bb_setup', '1'));
  let data = { weeks: [date], bulletin: { date, ko: { sermonTitle: ' ' }, en: { sermonTitle: '' } } };
  await page.route('https://script.google.com/**', route => {
    if (!live) return route.fulfill({ json: data });
    const url = new URL(route.request().url());
    url.searchParams.delete('hit'); // 시험 열람은 조회수에서 제외
    return route.continue({ url: url.href });
  });
  const script = page.waitForResponse(r => r.url() === root + 'app.js' && r.request().method() === 'GET');
  await page.goto(root + (slug === 'sf' ? 'sf/?' : '?church=lacc&') + 'lang=' + lang + '&week=' + date,
    { waitUntil: 'domcontentloaded' });
  assert.ok((await (await script).body()).equals(fs.readFileSync('app.js')), 'app.js version');
  const cache = (slug === 'sf' ? 'sf_' : '') + 'bb_cache_';
  const key = cache + date;
  await page.waitForFunction(k => !!localStorage.getItem(k), key);
  const heading = page.locator('#h-sermon');
  const title = page.locator('#sermonTitle');
  const label = lang === 'ko' ? '주일 말씀' : 'Sunday Message';
  assert.equal(await heading.innerText(), label);
  assert.ok(await heading.isVisible());
  assert.equal(await page.evaluate(() => window.BULLETIN_CONFIG.CHURCH.slug), slug);
  const expected = live && await page.evaluate(([k, lang]) => {
    const b = JSON.parse(localStorage.getItem(k)).bulletin;
    const labels = ['없음', 'none', '주일말씀', 'sundaysermon'];
    const value = [b[lang], b[lang === 'ko' ? 'en' : 'ko']].map(x => x?.sermonTitle?.trim())
      .find(t => t && !labels.includes(t.toLowerCase().replace(/\s+/g, '')));
    // 운영 제목 원문은 브라우저 안에서만 비교한다.
    const text = document.querySelector('#sermonTitle').firstChild?.textContent.trim();
    return { present: !!value, matches: text === value };
  }, [key, lang]);
  if (expected && expected.present) {
    assert.ok(await title.isVisible() && expected.matches);
    assert.equal(await title.locator('.empty').count(), 0);
  } else if (slug === 'lacc') {
    assert.ok(await title.locator('.empty').isVisible());
  } else {
    assert.ok(await title.isHidden());
    assert.equal(await title.count(), 1);
    assert.equal(await title.textContent(), '');
    assert.equal(await title.boundingBox(), null);
    assert.equal(await page.locator('#videoBlock .yt-card').count(), 0);
    const card = page.locator('#sec-sermon');
    assert.ok(await card.evaluate(el => el.scrollWidth <= el.clientWidth));
    // 소식지의 다른 칸이나 인적 사항은 저장하지 않는다.
    await card.screenshot({ path: 'sermon-' + (live ? 'live-' : '') + lang + '-' + width + '.png',
      mask: [card.locator('.sermon-meta, #videoBlock, #scriptureText, #heroActs')] });
  }
  const height = await title.evaluate(el => el.offsetHeight);
  const shown = await title.isVisible();
  if (!live) {
    async function update(ko, en) {
      data = { ...data, apiVersion: 2, bulletin: { date, ko: { sermonTitle: ko }, en: { sermonTitle: en } } };
      await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
      await page.waitForFunction(([k, expected]) => JSON.parse(localStorage.getItem(k))?.bulletin.ko.sermonTitle === expected,
        [cache + 'latest', ko]);
    }
    await update('시험 <제목>', 'Test <title>');
    assert.ok(await title.isVisible());
    assert.equal(await title.textContent(), lang === 'ko' ? '시험 <제목>' : 'Test <title>');
    if (slug === 'sf') {
      await update(' 없음 ', 'Test');
      assert.ok((await title.textContent()).startsWith('Test'));
      assert.equal(await title.locator('.from').count(), lang === 'ko' ? 1 : 0);
      await update('주일말씀', 'Sunday Sermon');
      assert.ok(await title.isHidden());
      assert.equal(await title.textContent(), '');
      assert.ok(await heading.isVisible());
    }
  }
  assert.deepEqual(errors, []);
  // 검사 화면에는 원문·제목·인명 대신 고정 표제와 측정값만 남긴다.
  console.log('::notice::', live ? 'Pages' : 'fixture + refresh', date, slug, width, label,
    'title visible:', shown, 'height:', height, 'px');
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', chromiumSandbox: true });
  try {
    for (const slug of live ? ['sf'] : ['sf', 'lacc'])
      for (const width of [390, 1440])
        for (const lang of ['ko', 'en']) await check(browser, width, slug, lang);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
