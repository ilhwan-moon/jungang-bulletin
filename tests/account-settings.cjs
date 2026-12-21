// WebKit의 iPad 크기·터치 에뮬레이션. 실제 Safari와 운영 계정은 사용하지 않는다.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { webkit, devices } = require('playwright-core');
const root = 'http://127.0.0.1:8765/';

function mockAccount() {
  const fixture = { uid: 'test', displayName: 'Test', email: 'a'.repeat(60) + '@example.invalid' };
  window.ChurchAccount._loader = async () => {
    let notify;
    return [
      { initializeApp() {} },
      {
        GoogleAuthProvider: class {}, getAuth() {},
        onAuthStateChanged(_, cb) { notify = cb; if (localStorage.ca_signed) cb(fixture); },
        async signInWithPopup() {
          if (window.cancelLogin) throw { code: 'auth/popup-closed-by-user' };
          notify(fixture);
        },
        async signOut() { notify(null); }
      },
      {
        getFirestore() {}, doc(_, ...parts) { return parts.join('/'); },
        async getDoc(key) {
          const settings = key.endsWith('/apps/bulletin');
          return { exists: () => settings, data: () => JSON.parse(localStorage.fixtureSettings || '{}') };
        },
        async setDoc(_, patch) {
          localStorage.fixtureSettings = JSON.stringify({ ...JSON.parse(localStorage.fixtureSettings || '{}'), ...patch });
        }
      }
    ];
  };
}

async function check(browser) {
  const page = await browser.newPage({ ...devices['iPad (gen 7)'], viewport: { width: 768, height: 1024 },
    isMobile: true, hasTouch: true, locale: 'ko-KR', serviceWorkers: 'block' });
  page.setDefaultTimeout(7000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.name));
  await page.route('**/*', route => {
    const url = route.request().url();
    if (url === root + 'account.js') return route.fulfill({ contentType: 'text/javascript',
      body: fs.readFileSync('account.js', 'utf8') + '\n(' + mockAccount.toString() + ')();' });
    return url.startsWith(root) ? route.continue() : route.abort();
  });
  const el = selector => page.locator(selector);
  const tap = selector => el(selector).tap();
  const dialog = el('#setDialog');
  const assertFits = async selector => {
    const box = await el(selector).boundingBox();
    const { width, height } = page.viewportSize();
    assert.ok(box && box.x >= 0 && box.y >= 0 && box.x + box.width <= width + 1 &&
      box.y + box.height <= height + 1 && box.height >= 44, selector + ' ' + JSON.stringify(box));
  };
  const capture = name => page.screenshot({ path: 'settings-' + name + '.png', animations: 'disabled' });
  try {
    await page.goto(root + '?church=lacc&lang=ko');
    await el('#setWelcome').waitFor();
    await tap('#setDone');
    for (const width of [320, 719, 720, 768, 834, 1024, 1194, 1440]) {
      await page.setViewportSize({ width, height: 850 });
      await assertFits('#setBtn');
      assert.equal((await el('#setBtn').innerText()).trim(), '계정·설정');
      assert.equal(await el('.topbar .ca-btn').count(), 0);
    }
    await page.setViewportSize({ width: 768, height: 1024 });
    await tap('#setBtn');
    await capture('portrait');
    await assertFits('#setClose');
    await page.evaluate(() => { window.cancelLogin = true; });
    await tap('.ca-in');
    await el('.ca-in:enabled').waitFor();
    await tap('#setLangs [data-lang="en"]');
    assert.equal((await el('.ca-in').innerText()).trim(), 'Sign in');
    await tap('#setSizes [data-size="3"]');
    await tap('#setThemes [data-theme="dark"]');
    await page.evaluate(() => { window.cancelLogin = false; });
    await tap('.ca-in');
    await el('.ca-out').waitFor();
    await page.waitForFunction(() => localStorage.fixtureSettings);
    assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.fixtureSettings)),
      { lang: 'en', size: 3, theme: 'dark', defaultChurch: 'lacc' });
    await page.setViewportSize({ width: 1024, height: 768 });
    await tap('#setHChurch');
    await el('#setChurches [data-church-set="lacc"][aria-pressed="true"]').waitFor();
    await tap('#setOtherSum');
    await el('#setChurches').waitFor({ state: 'hidden' });
    assert.ok(await el('#setOthers a').first().isVisible());
    await capture('landscape');
    for (const [width, height] of [[320, 568], [1024, 768]]) {
      await page.setViewportSize({ width, height });
      await assertFits('#setClose');
      assert.ok(await el('.sheet-box').evaluate(box =>
        box.scrollWidth <= box.clientWidth + 1 && box.scrollHeight > box.clientHeight));
      await el('#setDone').scrollIntoViewIfNeeded();
      assert.ok(await el('.sheet-box').evaluate(box => box.scrollTop > 0));
      await assertFits('#setDone');
      await assertFits('#setClose');
    }
    await tap('#setClose');
    await dialog.waitFor({ state: 'hidden' });
    await page.waitForFunction(() => document.activeElement === document.querySelector('#setBtn'));
    await tap('#setBtn');
    assert.equal(await el('.sheet-box').evaluate(box => box.scrollTop), 0);
    await tap('#setOtherSum');
    await tap('#setOthers a[href*="church=sf"]');
    await el('#visitBack').waitFor();
    await page.reload();
    await el('#visitBack').waitFor();
    await page.waitForFunction(() => window.ChurchAccount?.user());
    assert.deepEqual(await page.evaluate(() => [ChurchAccount.user().uid, localStorage.bb_church,
      document.documentElement.lang, document.documentElement.dataset.size, document.documentElement.dataset.theme]),
      ['test', 'lacc', 'en', '3', 'dark']);
    await tap('#visitBack');
    await page.waitForFunction(() => window.BULLETIN_CONFIG?.CHURCH?.slug === 'lacc' && window.ChurchAccount?.user());
    await tap('#setBtn');
    await tap('.ca-out');
    await el('.ca-in').waitFor();
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden' });
    await tap('#setBtn');
    await page.touchscreen.tap(8, 8);
    await dialog.waitFor({ state: 'hidden' });
    await tap('#setBtn');
    await tap('#setHChurch');
    await tap('[data-church-set="sf"]');
    await page.waitForFunction(() => window.BULLETIN_CONFIG?.CHURCH?.slug === 'sf' && !BULLETIN_CONFIG.CHURCH.visiting);
    assert.equal(await page.evaluate(() => localStorage.bb_church), 'sf');
    assert.deepEqual(errors, []);
    console.log('::notice::WebKit 320–1440, touch, rotate, scroll, close, guest, cancel, login, settings, visit, reload, return, logout, default OK');
  } catch (error) {
    await capture('error').catch(() => {});
    throw error;
  } finally { await page.close(); }
}

(async () => {
  const browser = await webkit.launch();
  try { await check(browser); } finally { await browser.close(); }
})().catch(error => {
  console.error('::error::', error.stack.split('\n').filter(line => line.includes('account-settings.cjs') || !line.startsWith(' ')).slice(0, 8).join(' '));
  process.exitCode = 1;
});
