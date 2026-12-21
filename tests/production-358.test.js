const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const {checkLive} = require('./production-358.cjs');

const target = {slug:'sf', channelId:'test-channel'};
const checking = {checking:true, church:'sf', channelId:target.channelId};
const now = 1700000000000;
const active = {live:true, checkedAt:now, church:'sf', channelId:target.channelId, videoId:'LiveTest_01'};

async function probe(...responses) {
  const delays = [], requests = [];
  const result = await vm.runInNewContext('(' + checkLive.toString() + ')(target)', {
    target, URL, AbortSignal, Date:{now:() => now},
    window:{BULLETIN_CONFIG:{CHURCH_NAME:{ko:'sample'}, API_URL:'https://example.org/exec'}},
    setTimeout(done, ms) { delays.push(ms); done(); },
    async fetch(url) {
      requests.push(url.href);
      const x = responses.shift();
      if (x instanceof Error) throw x;
      return {ok:x !== 'http error', json:async () => x};
    }
  });
  assert.deepEqual(requests, Array(requests.length).fill('https://example.org/exec?live=sf'));
  assert.equal(responses.length, 0);
  assert.deepEqual(delays, requests.length === 2 ? [3000] : []);
  assert.ok(requests.length === 1 || requests.length === 2);
  return result;
}
test('only valid pending status retries once after three seconds', async () => {
  assert.equal(await probe(checking, active), 'live response');
  assert.equal(await probe(checking, checking), 'still checking');
  assert.equal(await probe(checking, {live:false}), 'off response');
});
test('rejects mixed status, wrong church, channel or video', async () => {
  for (const x of [{...checking,church:'lacc'}, {...active,channelId:'other'},
    {...active,church:'lacc'}, {...active,videoId:'invalid'}, {...active,checking:true},
    {...checking,live:false}, {live:false,church:'lacc'}, null]) {
    assert.match(await probe(x), /^unexpected /);
  }
});
test('distinguishes ordinary bulletin, offline, network and server failures without content', async () => {
  const bulletin = {weeks:[],bulletin:null,church:{ko:'sample'}};
  assert.equal(await probe(bulletin), 'matching bulletin instead of live status');
  assert.match(await probe({...bulletin,church:{ko:'different'}}), /^unexpected /);
  for (const x of [{...bulletin,live:false}, {...bulletin,bulletin:false},
    {...bulletin,bulletin:[]}, {...active,bulletin:{}}, {...active,weeks:[]}])
    assert.match(await probe(x), /^unexpected /);
  assert.equal(await probe({live:false}), 'off response');
  assert.equal(await probe(new Error('fixture')), 'unavailable');
  assert.equal(await probe('http error'), 'http error');
});
test('matches the player clock tolerance and expiry boundaries', async () => {
  for (const age of [-5000, 44999])
    assert.equal(await probe({...active,checkedAt:now-age}), 'live response');
  for (const checkedAt of [now+5001, now-45000, String(now), undefined])
    assert.match(await probe({...active,checkedAt}), /^unexpected /);
});
