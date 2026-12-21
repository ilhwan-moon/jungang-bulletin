// 실행 환경은 .github/workflows/church-visit.yml 참조. Firebase SDK와 로컬 인증 팝업만 사용한다.
// 계정 설정·공개 주보는 가상 데이터다. 운영 로그인, Firestore, Apps Script에는 연결하지 않는다.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const root = 'http://127.0.0.1:8765/';
const authHost = 'http://127.0.0.1:9099';
const sdk = 'https://www.gstatic.com/firebasejs/10.12.2/';

function installAuth({ home, lang, authHost, sdk }) {
  window.ChurchAccount._loader = async () => {
    const app = await import(sdk + 'firebase-app.js');
    const auth = await import(sdk + 'firebase-auth.js');
    const projectId = 'demo-bulletin';
    return [
      { initializeApp: () => app.initializeApp({ projectId, apiKey: 'demo-only', authDomain: projectId + '.firebaseapp.com' }) },
      { ...auth, getAuth(a) {
        const instance = auth.getAuth(a);
        auth.connectAuthEmulator(instance, authHost, { disableWarnings: true });
        return instance;
      } },
      {
        getFirestore() {}, doc: (_, ...parts) => parts.join('/'),
        async getDoc(path) {
          const settings = path.endsWith('/apps/bulletin');
          if (settings) await new Promise(resolve => setTimeout(resolve, 100));
          return { exists: () => settings, data: () => ({ lang, size: 1, theme: 'light', defaultChurch: home }) };
        },
        async setDoc() { localStorage.unexpectedWrite = '1'; }
      }
    ];
  };
}

async function check(browser, width, home, lang, mismatch = false) {
  const mobile = width === 390;
  const context = await browser.newContext({ viewport: { width, height: mobile ? 844 : 900 },
    isMobile: mobile, hasTouch: mobile, serviceWorkers: 'block' });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  const other = home === 'sf' ? 'lacc' : 'sf';
  const errors = [], endpoints = new Map();
  page.on('pageerror', e => errors.push(e.name));
  const initial = mismatch ? other : home;
  await page.addInitScript(slug => {
    localStorage.bb_setup = '1';
    if (!sessionStorage.seeded) {
      localStorage.bb_church = slug;
      sessionStorage.seeded = '1';
    }
  }, initial);
  await context.route('**/*', async route => {
    const url = route.request().url();
    if (url === root + 'account.js') {
      const hook = '(' + installAuth.toString() + ')(' + JSON.stringify({ home, lang, authHost, sdk }) + ');';
      return route.fulfill({ contentType: 'text/javascript', body: fs.readFileSync('account.js', 'utf8') + '\n' + hook });
    }
    if (url.startsWith(root) || url.startsWith(authHost + '/') || url.startsWith(sdk)) return route.continue();
    // Firebase 팝업과 에뮬레이터 iframe이 사용하는 정적 Google API 스크립트.
    if (url.startsWith('https://apis.google.com/') && route.request().resourceType() === 'script') return route.continue();
    if (!url.startsWith('https://script.google.com/') || !url.includes('hit=1')) return route.abort();
    const endpoint = new URL(url).pathname;
    if (!endpoints.has(endpoint)) endpoints.set(endpoint, endpoints.size ? 'second' : 'first');
    const date = '2026-12-20', item = { sermonTitle: 'Public ' + endpoints.get(endpoint) };
    return route.fulfill({ json: { weeks: [date], bulletin: { date, ko: item, en: item, es: item } } });
  });
  try {
    await page.goto(root + '?church=' + initial + '&lang=' + lang);
    await page.getByText('Public first', { exact: true }).first().waitFor();
    await page.locator('#setBtn').click();
    assert.equal(await page.locator('.ca-btn, .ca-menu').count(), 0);
    assert.ok(await page.locator('#setOtherSum').isVisible());
    const opening = context.waitForEvent('page', { timeout: 15000 });
    await page.locator('.ca-in').click();
    const popup = await opening;
    await popup.locator('#add-account-button').click();
    await popup.locator('#email-input').fill('visit-' + width + home + lang + Number(mismatch) + '@example.invalid');
    await popup.locator('#display-name-input').fill('Test');
    await popup.locator('#sign-in').click();
    await page.waitForFunction(() => window.ChurchAccount.user() && localStorage.ca_synced_bulletin);
    const uid = await page.evaluate(() => window.ChurchAccount.user().uid);
    async function verify(slug, source) {
      await page.waitForFunction(({ slug, source }) => window.ChurchAccount?.user() &&
        window.BULLETIN_CONFIG?.CHURCH?.slug === slug && document.querySelector('#sermonTitle')?.textContent === 'Public ' + source, { slug, source });
      assert.ok(await page.evaluate(({ uid, home, lang }) => ChurchAccount.user().uid === uid &&
        localStorage.bb_church === home && localStorage.bb_lang === lang && !localStorage.unexpectedWrite, { uid, home, lang }));
      assert.equal(await page.locator('#visitBar').isVisible(), slug !== home);
      assert.equal(await page.locator('html').getAttribute('lang'), slug === 'sf' && lang === 'es' ? 'ko' : lang);
      assert.equal(await page.locator('#churchPicker, #setDialog[open]').count(), 0);
    }
    assert.ok(await page.locator('#setDialog .ca-out').isVisible());
    await page.locator('#setClose').click();
    await verify(initial, 'first');
    if (!mismatch) {
      await page.locator('#setBtn').click();
      const button = page.locator('#setOtherSum');
      const label = await button.innerText();
      if (lang === 'ko') assert.equal(label, '다른 교회 소식 보기');
      const rect = await button.boundingBox();
      const menu = await page.locator('#setDialog').boundingBox();
      assert.ok(menu.x >= 0 && menu.x + menu.width <= width);
      assert.ok(rect.x >= 0 && rect.x + rect.width <= width && rect.height >= 44);
      if (lang === 'ko') await page.locator('#setDialog').screenshot({ path: 'visit-menu-' + width + '-' + home + '.png' });
      await button.click();
      assert.ok(await page.locator('.set-other[open]').count());
      assert.equal(await page.locator('#setChurches').isVisible(), false);
      const churches = await page.evaluate(() => ChurchRegistry.list());
      const active = churches.filter(c => c.status === 'active' && c.slug !== home);
      const pending = churches.filter(c => c.status === 'pending');
      assert.equal(await page.locator('#setOthers span').count(), pending.length);
      assert.deepEqual(await page.locator('#setOthers a').evaluateAll(links =>
        links.map(a => new URL(a.href).searchParams.get('church'))), active.map(c => c.slug));
      const link = page.locator('#setOthers a[href^="?church=' + other + '&"]');
      assert.equal(await link.getAttribute('href'), '?church=' + other + '&lang=' + lang);
      assert.ok(await link.isVisible());
      assert.ok(await page.locator('#setDialog').evaluate(el => el.scrollWidth <= el.clientWidth));
      if (lang === 'ko') await page.locator('#setDialog').screenshot({ path: 'visit-' + width + '-' + home + '.png', animations: 'disabled' });
      await link.click();
      await verify(other, 'second');
    }
    assert.equal(new URL(page.url()).searchParams.get('church'), other);
    await page.reload();
    await verify(other, mismatch ? 'first' : 'second');
    assert.equal(await page.locator('#visitBack').getAttribute('href'), '?church=' + home + '&lang=' + lang);
    await page.locator('#visitBack').click();
    await verify(home, mismatch ? 'second' : 'first');
    assert.equal(endpoints.size, 2);
    await page.locator('#setBtn').click();
    await page.locator('.ca-out').click();
    await page.waitForFunction(() => !ChurchAccount.user());
    assert.ok(await page.locator('#setDialog .ca-in').isVisible());
    await page.locator('#setOtherSum').click();
    await page.locator('#setOthers a[href^="?church=' + other + '&"]').click();
    await page.locator('#visitBack').waitFor();
    assert.equal(await page.evaluate(() => ChurchAccount.user()), null);
    assert.deepEqual(errors, []);
    return [width, home, lang, mismatch ? 'sync' : 'menu'].join('/');
  } catch (error) {
    const line = error.stack?.match(/church-visit\.cjs:(\d+)/)?.[1];
    console.error('::error::', width, home, lang, mismatch, error.name, 'test line', line, 'page errors', errors);
    throw error;
  } finally { await context.close(); }
}

// WebKit의 탭·스크롤 범위 검사에 더해, Chromium 터치 입력으로 창 안을 직접 쓸어 올린다.
async function checkSwipe(browser) {
  const page = await browser.newPage({ viewport: { width: 1024, height: 700 },
    isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  try {
    await page.route('**/*', route => route.request().url().startsWith(root) ? route.continue() : route.abort());
    await page.addInitScript(() => { localStorage.bb_setup = '1'; });
    await page.goto(root + '?church=lacc&lang=ko&size=3');
    await page.locator('#setBtn').tap();
    await page.locator('#setOtherSum').tap();
    const box = page.locator('.sheet-box');
    const rect = await box.boundingBox();
    const top = await page.evaluate(() => window.scrollY);
    const start = await box.evaluate(el => el.scrollTop);
    const cdp = await page.context().newCDPSession(page);
    const touch = (type, dy) => cdp.send('Input.dispatchTouchEvent', { type,
      touchPoints: type === 'touchEnd' ? [] : [{ x: rect.x + 28, y: rect.y + rect.height - 50 - dy }] });
    // 관성 스크롤 중 첫 탭은 브라우저가 스크롤 정지에 쓴다. 끝난 뒤 한 번만 닫는다.
    await box.evaluate(el => el.addEventListener('scrollend', () => { el.dataset.scrolled = 'yes'; }, { once: true }));
    await touch('touchStart', 0);
    for (let dy = 20; dy <= 240; dy += 20) await touch('touchMove', dy);
    await touch('touchEnd');
    await page.waitForFunction(start => document.querySelector('.sheet-box').scrollTop > start + 40, start, { timeout: 5000 });
    await page.locator('.sheet-box[data-scrolled="yes"]').waitFor({ timeout: 5000 });
    assert.equal(await page.evaluate(() => window.scrollY), top);
    await page.locator('#setClose').tap();
    await page.locator('#setDialog').waitFor({ state: 'hidden', timeout: 5000 });
    console.log('::notice::1024px touch swipe scrolled the sheet only, close OK');
  } finally { await page.close(); }
}

// 저장된 언어가 없는 기기도 지원 언어가 다른 교회를 거쳐 원래 언어로 복귀한다.
async function checkAutoLanguage(browser) {
  const page = await browser.newPage({ locale: 'es-MX', viewport: { width: 360, height: 740 }, serviceWorkers: 'block' });
  try {
    await page.route('**/*', route => route.request().url().startsWith(root) ? route.continue() : route.abort());
    await page.addInitScript(() => { localStorage.bb_setup = '1'; });
    await page.goto(root + '?church=lacc');
    assert.equal(await page.locator('html').getAttribute('lang'), 'es');
    await page.locator('#setBtn').click();
    await page.locator('#setOtherSum').click();
    await page.locator('#setOthers a[href^="?church=sf&"]').click();
    const back = page.locator('#visitBack');
    async function verifyVisit() {
      await back.waitFor({ state: 'visible' });
      assert.equal(await page.evaluate(() => BULLETIN_CONFIG.CHURCH.slug), 'sf');
      assert.equal(await page.locator('html').getAttribute('lang'), 'ko');
      assert.equal(new URL(page.url()).searchParams.get('lang'), 'es');
      assert.equal(await back.getAttribute('href'), '?church=lacc&lang=es');
    }
    await verifyVisit();
    await page.reload();
    await verifyVisit();
    await back.click();
    // config.js, churches.js와 본문이 순서대로 준비되는 중에는 아직 복귀를 판정할 수 없다.
    await page.waitForFunction(() => window.BULLETIN_CONFIG?.CHURCH?.slug === 'lacc' &&
      document.documentElement.lang === 'es' && document.querySelector('#visitBar')?.hidden);
    assert.equal(await page.locator('html').getAttribute('lang'), 'es');
    assert.equal(await page.evaluate(() => localStorage.bb_church), 'lacc');
  } finally { await page.close(); }
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', chromiumSandbox: true });
  try {
    await checkSwipe(browser);
    await checkAutoLanguage(browser);
    console.log('::notice::360px guest, automatic Spanish, unavailable feed, reload and return OK');
    for (const width of [390, 1440]) {
      const passed = [];
      for (const lang of ['ko', 'en', 'es']) passed.push(await check(browser, width, 'lacc', lang));
      for (const lang of ['ko', 'en']) passed.push(await check(browser, width, 'sf', lang));
      passed.push(await check(browser, width, 'sf', 'ko', true));
      passed.push(await check(browser, width, 'lacc', 'es', true));
      console.log('::notice::login / visit / refresh / return / guest OK', passed.join(', '));
    }
  } finally { await browser.close(); }
})().catch(error => {
  const line = error.stack?.match(/church-visit\.cjs:(\d+)/)?.[1];
  console.error('::error::', error.name, 'test line', line);
  process.exitCode = 1;
});
