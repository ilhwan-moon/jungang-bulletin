const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const code = fs.readFileSync('apps-script/Code.gs', 'utf8');
const channels = {
  lacc: 'UC3g04WOzL8r_g45tASh3xFw', sf: 'UC20Oc6YQ0tNgH0uxNyBi1vQ', corona: 'UCTd213XEf0s-cL6CpZXDoAQ'
};
const id = 'LiveTest_01';
function setup(slug = 'sf', key = 'fixture-only') {
  const channelId = channels[slug];
  const video = {
    id, snippet: { channelId, liveBroadcastContent: 'live' },
    status: { privacyStatus: 'public', embeddable: true },
    liveStreamingDetails: { actualStartTime: '2020-12-20T18:00:00Z' }
  };
  const responses = {
    search: [{ snippet: { channelId }, id: { videoId: id } }],
    channels: [{ id: channelId, contentDetails: { relatedPlaylists: { uploads: 'uploads' } } }],
    playlistItems: [{ contentDetails: { videoId: id } }],
    videos: [video]
  };
  const cache = new Map(), ttl = new Map(), calls = [];
  const ctx = {
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => k === 'CHURCH' ? slug : key }) },
    CacheService: { getScriptCache: () => ({
      get: k => cache.get(k), put(k, v, t) { cache.set(k, v); ttl.set(k, t); }, remove: k => cache.delete(k)
    }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
    ContentService: { createTextOutput: s => ({ setMimeType: () => s }), MimeType: { JSON: 'json' } },
    UrlFetchApp: { fetch(url, options) {
      const u = new URL(url), name = u.pathname.split('/').pop();
      calls.push({ name, url, options });
      if (responses[name] instanceof Error) throw responses[name];
      return { getResponseCode: () => responses[name] ? 200 : 403,
        getContentText: () => JSON.stringify({ items: responses[name] }) };
    } }
  };
  vm.runInNewContext(code, ctx);
  function read(live = slug) {
    const body = ctx.doGet({ parameter: { live, hit: '1', callback: 'ignored', channelId: 'wrong' } });
    assert.ok(!body.includes('fixture-only'));
    return JSON.parse(body);
  }
  return { read, calls, video, responses, cache, ttl };
}

test('each deployment binds slug and channel, never reflects the key or accepts JSONP', () => {
  for (const [slug, channelId] of Object.entries(channels)) {
    const { read, calls, ttl } = setup(slug);
    assert.deepEqual(read(slug === 'sf' ? 'lacc' : 'sf'), { live: false });
    assert.equal(calls.length, 0);
    const result = read();
    assert.deepEqual(result, { live: true, church: slug, channelId, videoId: id, checkedAt: result.checkedAt });
    assert.ok(Number.isSafeInteger(result.checkedAt));
    assert.equal(ttl.get('live:' + channelId), 20);
    assert.equal(ttl.get('search:' + channelId), 3600);
    assert.ok(calls[0].url.endsWith('eventType=live&channelId=' + channelId));
    for (const { url, options } of calls) {
      assert.ok(!url.includes('fixture-only'));
      assert.equal(options.headers['X-Goog-Api-Key'], 'fixture-only');
      assert.equal(options.followRedirects, false);
    }
  }
});
test('reject missing config, wrong source, schedules, recordings, ended, restricted and ambiguous video', () => {
  for (const s of [setup('sf', ''), setup('unknown'), setup('constructor')]) {
    assert.deepEqual(s.read(), { live: false });
    assert.equal(s.calls.length, 0);
  }
  for (const change of [
    v => v.snippet.channelId = channels.lacc, v => v.snippet.liveBroadcastContent = 'upcoming',
    v => v.snippet.liveBroadcastContent = 'none', v => v.id = 'someOtherID',
    v => v.liveStreamingDetails = {}, v => v.liveStreamingDetails.actualStartTime = '2999-01-01T00:00:00Z',
    v => v.liveStreamingDetails.actualEndTime = '2020-12-20T19:00:00Z',
    v => v.status.embeddable = false, v => v.status.privacyStatus = 'unlisted',
    (_, r) => r.videos = [], (_, r) => r.videos = null, (_, r) => r.videos = Error('fixture-only'),
    (v, r) => r.videos.push(v), (_, r) => { r.search = []; r.playlistItems = []; }
  ]) {
    const { read, video, responses } = setup();
    change(video, responses);
    assert.deepEqual(read(), { live: false });
  }
});
test('cached broadcast is revalidated by ID, and an ended stream is dropped', () => {
  const { read, video, calls, cache } = setup();
  assert.ok(read().live && read().live);
  assert.equal(calls.length, 4);
  cache.delete('live:' + channels.sf);
  video.liveStreamingDetails.actualEndTime = '2020-12-20T19:00:00Z';
  assert.deepEqual(read(), { live: false });
  assert.deepEqual(calls.map(c => c.name), ['search', 'channels', 'playlistItems', 'videos', 'videos']);
  assert.ok(!cache.has('broadcast:' + channels.sf));
});
test('search and uploads are independent discovery paths, neither proves live status', () => {
  for (const name of ['search', 'channels', 'playlistItems']) {
    const { read, responses } = setup();
    responses[name] = null;
    assert.equal(read().live, true);
  }
  const { read, responses, cache, calls } = setup();
  responses.search = [];
  responses.playlistItems = [];
  assert.equal(read().live, false);
  cache.delete('live:' + channels.sf);
  responses.playlistItems = [{ contentDetails: { videoId: id } }];
  assert.equal(read().live, true);
  assert.equal(calls.filter(c => c.name === 'search').length, 1);
});

test('overlapping requests mark a lookup in progress instead of reporting a stopped stream', () => {
  const { read, cache } = setup();
  let concurrent;
  const set = cache.set.bind(cache);
  cache.set = (k, value) => {
    set(k, value);
    if (k.startsWith('live:') && !concurrent) concurrent = read();
  };
  assert.equal(read().live, true);
  assert.deepEqual(concurrent, { checking: true, church: 'sf', channelId: channels.sf });
});
