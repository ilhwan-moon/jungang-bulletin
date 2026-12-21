const {chromium} = require('playwright-core');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const root = 'https://ilhwan-moon.github.io/jungang-bulletin/';
(async () => {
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
            const result=await page.evaluate(async slug=>{
              const url=new URL(window.BULLETIN_CONFIG.API_URL);
              url.searchParams.set('live',slug);
              try {
                const r=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(20000)});
                if(!r.ok) return 'http error';
                const x=await r.json();
                if(x.live===false) return 'off response';
                if(x.live===true && x.church===slug && /^[a-zA-Z0-9_-]{11}$/.test(x.videoId)) return 'live response';
                return 'no live contract';
              } catch { return 'unavailable'; }
            },church);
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
