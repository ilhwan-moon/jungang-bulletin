const fs = require('node:fs');
const assert = require('node:assert/strict');
const root = 'https://ilhwan-moon.github.io/jungang-bulletin/';
// Runs inside the page. Only fixed labels leave the browser, never response bodies.
async function checkLive({slug, channelId}) {
  const url = new URL(window.BULLETIN_CONFIG.API_URL);
  url.searchParams.set('live', slug);
  try {
    for (let attempt = 0; attempt < 2; attempt++) {
      const r = await fetch(url, {cache:'no-store', signal:AbortSignal.timeout(20000)});
      if (!r.ok) return 'http error';
      const x = await r.json();
      if (!x || typeof x !== 'object' || Array.isArray(x)) return 'unexpected response';
      if ('weeks' in x || 'bulletin' in x) {
        const expected = window.BULLETIN_CONFIG.CHURCH_NAME?.ko;
        const validBody = x.bulletin === null ||
          (typeof x.bulletin === 'object' && !Array.isArray(x.bulletin));
        return Array.isArray(x.weeks) && validBody && expected && x.church?.ko === expected &&
          !('live' in x) && !('checking' in x)
          ? 'matching bulletin instead of live status' : 'unexpected bulletin identity or shape';
      }
      if (x.live === false && Object.keys(x).length === 1) return 'off response';
      if (x.church !== slug || x.channelId !== channelId) return 'unexpected identity or shape';
      if (x.checking === true && !('live' in x)) {
        if (attempt) return 'still checking';
        await new Promise(resolve => setTimeout(resolve, 3000));
        continue;
      }
      const age = Date.now() - x.checkedAt;
      if (x.live === true && Number.isSafeInteger(x.checkedAt) && age >= -5000 && age < 45000 &&
          typeof x.videoId === 'string' && /^[a-zA-Z0-9_-]{11}$/.test(x.videoId) &&
          !('checking' in x)) return 'live response';
      return 'unexpected response';
    }
  } catch { return 'unavailable'; }
}
module.exports = {checkLive};

if (require.main === module) (async () => {
  const {chromium} = require('playwright-core');
  const browser = await chromium.launch({channel:'chrome',chromiumSandbox:true});
  try {
    for (const width of [390, 834, 1440]) {
      for (const church of ['corona','sf','lacc']) {
        const page = await browser.newPage({viewport:{width,height:980},hasTouch:true,serviceWorkers:'block',locale:'ko-KR'});
        page.setDefaultTimeout(15000);
        await page.addInitScript(()=>localStorage.setItem('bb_setup','1'));
        let requests = 0;
        await page.route('https://script.google.com/**',route=>{
          requests++;
          const url = new URL(route.request().url());
          url.searchParams.delete('hit');
          return route.continue({url:url.href});
        });
        await page.goto(root+'?church='+church+'&lang=ko',{waitUntil:'domcontentloaded'});
        if (church==='corona') {
          await page.locator('#churchPending').waitFor();
          assert(await page.evaluate(()=>window.BULLETIN_CONFIG.PENDING && !window.BULLETIN_CONFIG.API_URL));
          assert.equal(requests,0);
        } else {
          await page.locator('#setBtn').tap();
          await page.locator('#setDialog[open]').waitFor();
          await page.locator('#setClose').tap();
          await page.locator('#setDialog[open]').waitFor({state:'hidden'});
          assert.equal(await page.evaluate(()=>window.BULLETIN_CONFIG.CHURCH.slug),church);
          if (width===390) {
            const channelId = church === 'sf' ? 'UC20Oc6YQ0tNgH0uxNyBi1vQ' : 'UC3g04WOzL8r_g45tASh3xFw';
            const result = await page.evaluate(checkLive, {slug:church, channelId});
            console.log('::notice::'+church+' live endpoint: '+result);
          }
        }
        console.log('::notice::'+church+' '+width+' '+(church==='corona'?'pending and isolated':'settings open/close passed'));
        await page.close();
      }
    }
    for (const f of ['app.js','live-preview.js','account.js','churches.js']) {
      const r = await fetch(root+f);
      assert(r.ok && Buffer.from(await r.arrayBuffer()).equals(fs.readFileSync(f)),f);
    }
    console.log('::notice::Four public scripts match');
  } finally { await browser.close(); }
})().catch(error=>{console.error('::error::Check failed '+error.name+' '+error.stack.split('\n').find(x=>x.includes('production-358.cjs'))); process.exitCode=1;});
