// 설교 영상이 있으면 영상 그림이 말씀 글을 대신하고, 없거나 그림을 못 받으면 말씀 카드가 그대로 나오는지 확인한다.
// 로컬 HTTP + Chrome. 주보·영상·그림은 모두 만든 예시다.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const date = '2026-12-20', base = 'http://127.0.0.1:8765/';
const L = (sermonTitle, scripture) => ({ sermonTitle, scripture, preacher: 'P. Test Kim', sermonLocation: '대강당' });
const bulletin = { date, ko: L('시험 설교 제목', '마태복음 14장'), en: L('Fixture Title', 'Matthew 14'),
  es: L('Título de prueba', 'Mateo 14'), zh: L('测试讲道题目', '马太福音 14:1') };
const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720"><rect width="1280" height="720" fill="#557"/></svg>';
// [교회, 언어, 영상 제목, 제목 글이 보여야 하는가, 버튼]
const cases = [
  ['lacc', 'ko', 'Titulo de prueba - P Test Kim', false, '마태복음 14장 읽기'],
  ['lacc', 'es', 'Titulo de prueba - P Test Kim', false, 'Leer Mateo 14'],
  ['lacc', 'en', 'Titulo de prueba - P Test Kim', true, 'Read Matthew 14'],
  ['lacc', 'ko', 'Boda de Juan - P Test Kim', true, '마태복음 14장 읽기'],   // 설교자만 맞은 영상
  ['corona', 'ko', '[12/20/2026] 시험 설교 제목/Título de prueba_P Test Kim', false, '마태복음 14장 읽기'],
  ['corona', 'ko', '[12/20/2026] Fixture Title/测试讲道题目_P Test Kim', true, '마태복음 14장 읽기'],
  ['corona', 'zh', '[12/20/2026] Fixture Title/测试讲道题目_P Test Kim', true, '阅读马太福音 14:1'],
  ['sf', 'en', '[Sunday Service] (12/20) Fixture Title', false, 'Read Matthew 14']
];
async function open(browser, slug, lang, title, width, image, big) {
  const page = await browser.newPage({ viewport: { width, height: 880 }, serviceWorkers: 'block' });
  page.setDefaultTimeout(7000);
  page.errors = [];
  page.on('pageerror', e => page.errors.push(e.message));
  await page.addInitScript(() => localStorage.setItem('bb_setup', '1'));
  await page.route('**/*', route => {
    const u = new URL(route.request().url());
    if (u.host === 'script.google.com') return u.searchParams.has('live') ? route.fulfill({ json: { live: false } })
      : route.fulfill({ json: { weeks: [date], bulletin } });
    if (u.pathname.endsWith('/bulletins.json')) return route.fulfill({ json: { weeks: [date], bulletins: { [date]: bulletin } } });
    if (u.pathname.endsWith('videos.json')) {
      const at = { lacc: 'jbchlacentral', sf: 'jbchsf', corona: 'jbchcorona' }[slug];
      return route.fulfill({ json: { channel: 'https://www.youtube.com/@' + at,
        videos: title ? [{ id: 'Recording01', title, published: date + 'T21:00:00Z' }] : [] } });
    }
    if (u.host === 'i.ytimg.com') return image === 'tiny' ? route.fulfill({ status: 404, contentType: 'image/svg+xml', body: svg.replace('1280', '120').replace('720', '90') }) : image ? route.fulfill({ contentType: 'image/svg+xml', body: svg }) : route.abort();
    return u.host === '127.0.0.1:8765' ? route.continue() : route.abort();
  });
  await page.goto(base + '?church=' + slug + '&lang=' + lang);
  if (big) await page.evaluate(() => { document.documentElement.style.fontSize = '150%'; });
  return page;
}
const clipped = el => { const r = el.getBoundingClientRect(); return r.width <= 1 && r.height <= 1; };
async function noOverflow(page) {
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), '가로 넘침');
  assert.ok(await page.locator('#sec-sermon').evaluate(el => el.scrollWidth <= el.clientWidth), '카드 넘침');
}
(async () => {
  const browser = await chromium.launch(process.env.CI ? { channel: 'chrome' } : {});
  try {
    for (const [slug, lang, title, shown, button] of cases) for (const width of [320, 390, 1280]) for (const big of [false, true]) {
      const page = await open(browser, slug, lang, title, width, true, big);
      await page.locator('#sec-sermon.covered').waitFor();
      const h = page.locator('#sermonTitle');
      assert.equal(await h.evaluate(clipped), !shown, slug + lang + ' 제목');
      assert.ok((await h.textContent()).trim().length > 2);   // 낭독기용 글은 늘 남는다
      assert.equal(await page.locator('#readScripture').innerText(), button);
      assert.match(await page.locator('#readScripture').getAttribute('href'), /bible/);
      assert.ok(await page.locator('#sermonLocation').isVisible());
      assert.ok(await page.locator('#heroChannel').isVisible());
      assert.equal(await page.locator('.yt-watch').isVisible(), false);
      const y = s => page.locator(s).evaluate(el => el.getBoundingClientRect().top);
      assert.ok(await y('.yt-screen') < await y('#readScripture'));
      await page.evaluate(() => document.querySelector('[data-size="2"]')?.click());   // 글자 크기를 바꿔도 본문이 남는다
      assert.equal(await page.locator('#readScripture').innerText(), button);
      await noOverflow(page);
      assert.deepEqual(page.errors, []);
      if (width === 390) await page.locator('#sec-sermon').screenshot({ path: ['sermon-cover', slug, lang, shown ? 'title' : 'bare', big ? 'big' : 'std'].join('-') + '.png' });
      await page.close();
    }
    // 영상이 없을 때 · 그림을 못 받을 때: 말씀 카드 그대로
    for (const [title, image] of [['', true], [cases[0][2], false], [cases[0][2], 'tiny']]) {
      const page = await open(browser, 'lacc', 'ko', title, 390, image);
      await page.waitForFunction(t => document.querySelector('.yt-watch') && (!t || !document.querySelector('.yt-cover img[src]')), title);
      await page.locator('#sec-sermon:not(.covered)').waitFor();
      assert.equal(await page.locator('#sermonTitle').evaluate(clipped), false);
      assert.ok(await page.locator('#scripture').isVisible() && await page.locator('#preacher').isVisible());
      assert.equal(await page.locator('#readScripture').innerText(), '본문 읽기');
      assert.equal(await page.locator('.yt-watch').isVisible(), !!title);
      assert.equal(await page.locator('#heroChannel').isVisible(), false);
      const y = s => page.locator(s).evaluate(el => el.getBoundingClientRect().top);
      assert.ok(await y('#sermonTitle') < await y('#scripture') && await y('#scripture') < await y('#readScripture') && await y('#readScripture') < await y('.yt-channel'));
      await noOverflow(page);
      assert.deepEqual(page.errors, []);
      await page.locator('#sec-sermon').screenshot({ path: 'sermon-cover-' + (title ? 'noimage' : 'novideo') + '.png' });
      await page.close();
    }
  } finally { await browser.close(); }
  console.log('영상이 말씀 카드를 대신하는 화면: 통과');
})().catch(e => { console.error(e); process.exit(1); });
