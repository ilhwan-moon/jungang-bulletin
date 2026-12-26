// Local HTTP + real Chrome. Only synthetic bulletin, status and IFrame API responses.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const channels = {
  lacc: ['jbchlacentral', 'UC3g04WOzL8r_g45tASh3xFw'],
  sf: ['jbchsf', 'UC20Oc6YQ0tNgH0uxNyBi1vQ']
};
const player = `
window.YT = {
  PlayerState: { PLAYING: 1, ENDED: 0, PAUSED: 2, BUFFERING: 3 },
  Player: class {
    constructor(host, options) {
      window.fixture = this;
      this.options = options;
      this.frame = document.createElement('iframe');
      this.frame.srcdoc = '<body style="background:#233749;color:white">YouTube player fixture</body>';
      host.replaceWith(this.frame);
      queueMicrotask(() => options.events.onReady());
    }
    getIframe() { return this.frame; }
    mute() { this.muted = true; }
    playVideo() {
      if (!this.muted) throw Error('sound');
      if (!this.blocked) { this.blocked = true; this.options.events.onAutoplayBlocked(); }
      else this.options.events.onStateChange({ data: 1 });
    }
    destroy() { this.frame.remove(); }
  }
};
window.onYouTubeIframeAPIReady();`;

async function check(browser, width, slug, lang) {
  const page = await browser.newPage({ viewport: { width, height: 880 }, isMobile: width < 500,
    hasTouch: width < 500, serviceWorkers: 'block' });
  page.setDefaultTimeout(6500);
  const errors = [];
  page.on('pageerror', e => errors.push(e.name));
  const [handle, channelId] = channels[slug];
  const url = 'https://www.youtube.com/@' + handle;
  const date = '2026-12-20';
  const live = { church: slug, live: true, videoId: 'LiveTest_01', channelId };
  let status = { live: false }, checks = 0, scripts = 0;
  await page.addInitScript(() => localStorage.setItem('bb_setup', '1'));
  await page.route('**/*', route => {
    const u = new URL(route.request().url());
    if (u.host === 'script.google.com') {
      if (u.searchParams.has('live')) {
        checks++;
        assert.equal(u.searchParams.get('live'), slug);
        assert.ok(!u.searchParams.has('hit') && !u.searchParams.has('key'));
        if (status === 'offline') return route.abort();
        return route.fulfill({ json: { checkedAt: Date.now(), ...status } });
      }
      const sermon = { sermonTitle: 'Sunday fixture' };
      return route.fulfill({ json: { weeks: [date], bulletin: { date, ko: sermon, en: sermon, es: sermon } } });
    }
    if (u.pathname.endsWith('/videos.json')) return route.fulfill({ json: {
      channel: url, videos: [{ title: 'Sunday fixture', id: 'Recording01', published: date + 'T20:00:00Z' }]
    } });
    if (u.href === 'https://www.youtube.com/iframe_api') {
      scripts++;
      return route.fulfill({ contentType: 'application/javascript', body: player });
    }
    if (u.host === 'i.ytimg.com') {
      const big = u.pathname.includes('hq720');
      return route.fulfill({ status: big ? 404 : 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="' + (big ? 120 : 480) + '" height="' + (big ? 90 : 360) + '"/>' });
    }
    return u.hostname === '127.0.0.1' ? route.continue() : route.abort();
  });
  await page.goto('http://127.0.0.1:8765/?church=' + slug + '&lang=' + lang, { waitUntil: 'domcontentloaded' });
  const box = page.locator('.yt-live');
  const cover = box.locator('.yt-cover');
  const frame = box.locator('iframe');
  const button = box.locator('button');
  await cover.scrollIntoViewIfNeeded();
  await page.locator('.covered .yt-cover').waitFor();
  assert.equal(await page.locator('.yt-card').count(), 0);
  await page.waitForFunction(() => document.querySelector('.yt-cover img')?.naturalWidth > 120);
  assert.match(await cover.locator('img').getAttribute('src'), /hqdefault/);   // 큰 그림이 없으면 작은 그림
  async function fallback() {
    await cover.waitFor({ state: 'visible' });
    assert.equal(await cover.getAttribute('href'), 'https://www.youtube.com/watch?v=Recording01');
    assert.equal(await box.locator('.yt-channel').getAttribute('href'), url);
    assert.equal(await frame.count(), 0);
    assert.equal(await button.isVisible(), false);
    assert.equal(await box.locator('.yt-external').isVisible(), false);
    assert.ok(await cover.getAttribute('aria-label'));
  }
  async function update(next) {
    status = next;
    const done = page.waitForEvent('requestfinished', r => r.url().includes('live=' + slug));
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    await done;
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  }
  async function ratio(item) {
    const rect = await item.boundingBox();
    assert.ok(rect && rect.height >= 200 && Math.abs(rect.height - rect.width * 9 / 16) < 1 && rect.width <= width);
    assert.ok(await box.evaluate(el => el.scrollWidth <= el.clientWidth));
    return Math.round(rect.width) + 'x' + Math.round(rect.height);
  }
  await update({ live: false });
  await fallback();
  const dims = await ratio(cover);
  assert.equal(scripts, 0);
  if (lang === 'ko') await box.screenshot({ path: 'sermon-cover-' + slug + '-' + width + '.png' });
  await update({ ...live, channelId: channels[slug === 'sf' ? 'lacc' : 'sf'][1] });
  await fallback();
  assert.equal(scripts, 0);
  await update(live);
  await button.waitFor();
  assert.equal(await ratio(frame), dims);
  assert.equal(await frame.getAttribute('title'), await button.innerText());
  // 생방송이 그림을 덮는 동안에는 제목 글과 녹화본 링크가 보인다
  assert.ok((await page.locator('#sermonTitle').boundingBox()).height > 10);
  assert.ok(await box.locator('.yt-watch').isVisible());
  assert.match(await button.innerText(), { ko: /재생/, en: /Play/, es: /Reproducir/ }[lang]);
  assert.equal(await page.evaluate(() => fixture.options.videoId), live.videoId);
  assert.equal(await page.evaluate(() => fixture.options.playerVars.playsinline), 1);
  assert.equal(await box.locator('.yt-external').getAttribute('href'), url + '/live');
  await button.click();
  await button.waitFor({ state: 'hidden' });
  await page.evaluate(() => fixture.options.events.onError({ data: 101 }));
  await fallback();
  await update(live);
  await frame.waitFor();
  status = 'offline';
  const failed = page.waitForEvent('requestfailed', r => r.url().includes('live=' + slug));
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await failed;
  await fallback();
  await update(live);
  await frame.waitFor();
  await page.evaluate(() => fixture.options.events.onStateChange({ data: 0 }));
  await fallback();
  await update(live);
  await fallback();
  assert.deepEqual(errors, []);
  assert.ok(checks >= 7);
  assert.equal(scripts, 1);
  await page.close();
  return [slug, lang, width, dims].join(' ');
}

// 설교 영상이 아직 없는 주일: 그림 없이 채널 링크만, 방송이 켜지면 같은 자리에 재생 화면
async function checkNoVideo(browser, width) {
  const page = await browser.newPage({ viewport: { width, height: 880 }, isMobile: width < 500, hasTouch: width < 500, serviceWorkers: 'block' });
  page.setDefaultTimeout(6500);
  let status = { live: false };
  await page.addInitScript(() => localStorage.setItem('bb_setup', '1'));
  await page.route('**/*', route => {
    const u = new URL(route.request().url());
    if (u.host === 'script.google.com') return route.fulfill({ json: u.searchParams.has('live') ? { checkedAt: Date.now(), ...status }
      : { weeks: ['2026-12-20'], bulletin: { date: '2026-12-20', ko: { sermonTitle: 'Sunday fixture' } } } });
    if (u.pathname.endsWith('/videos.json')) return route.fulfill({ json: { channel: 'https://www.youtube.com/@jbchsf', videos: [] } });
    if (u.href === 'https://www.youtube.com/iframe_api') return route.fulfill({ contentType: 'application/javascript', body: player });
    return u.hostname === '127.0.0.1' ? route.continue() : route.abort();
  });
  await page.goto('http://127.0.0.1:8765/?church=sf&lang=ko', { waitUntil: 'domcontentloaded' });
  const box = page.locator('.yt-live.no-video');
  await box.locator('.yt-channel').waitFor();
  assert.equal(await box.locator('.yt-screen').isVisible(), false);
  assert.equal(await box.locator('.yt-watch').isVisible(), false);
  assert.ok((await box.boundingBox()).height < 80);
  status = { church: 'sf', live: true, videoId: 'LiveTest_01', channelId: channels.sf[1] };
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await box.locator('.yt-screen').waitFor();
  await box.locator('.yt-screen').scrollIntoViewIfNeeded();
  await box.locator('iframe').waitFor();
  await page.evaluate(() => fixture.options.events.onStateChange({ data: 0 }));
  await box.locator('.yt-screen').waitFor({ state: 'hidden' });
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', chromiumSandbox: true });
  try {
    const screens = [];
    for (const width of [390, 1440])
      for (const slug of ['lacc', 'sf'])
        for (const lang of slug === 'sf' ? ['ko', 'en'] : ['ko', 'en', 'es'])
          screens.push(await check(browser, width, slug, lang));
    assert.equal(screens.length, 10);
    for (const width of [390, 1440]) await checkNoVideo(browser, width);
    // GitHub limits annotations per step. Keep the entire measured matrix in a single notice.
    console.log('::notice::fixture: cover, channel mismatch, muted play, gesture, embed error, offline, ended, no replay OK | ' + screens.join(' | '));
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
