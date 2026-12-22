const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const code = fs.readFileSync('live-preview.js', 'utf8');
const live = { live: true, church: 'sf', channelId: 'UC20Oc6YQ0tNgH0uxNyBi1vQ', videoId: 'LiveTest_01' };
const tick = () => new Promise(resolve => setImmediate(resolve));

function mount(classes) {
  const image = {}, link = {}, play = {}, slot = { replaceChildren() {}, appendChild() {} };
  const screen = { getBoundingClientRect: () => ({ width: 360, height: 202.5 }) };
  const names = new Set(classes);
  const classList = { contains: c => names.has(c), toggle: (c, on) => on ? names.add(c) : names.delete(c) };
  const box = { classList, getBoundingClientRect: () => ({ width: 360, height: 44 }), querySelector: s => ({ '.yt-screen': screen, '.yt-cover': image, '.yt-slot': slot, '.yt-external': link, button: play })[s] };
  const events = {}, timers = new Map(), calls = [], players = [];
  const frame = {};
  const ctx = {
    document: { createElement: () => ({}), addEventListener() {}, removeEventListener() {} },
    location: { origin: 'https://example.org' }, navigator: {}, AbortController, URL,
    setTimeout(f, ms) { timers.set(f, ms); return f; }, clearTimeout: f => timers.delete(f),
    addEventListener(k, f) { events[k] = f; }, removeEventListener(k) { delete events[k]; },
    IntersectionObserver: class { constructor(f) { events.intersect = f; } observe() {} disconnect() {} },
    fetch: async url => { calls.push(url); return { ok: true, json: () => ctx.response }; },
    YT: { PlayerState: { PLAYING: 1, ENDED: 0, BUFFERING: 3, PAUSED: 2 },
      Player: class {
        constructor(_, options) { this.options = options; players.push(this); }
        getIframe() { return frame; }
        mute() { calls.push('mute'); }
        playVideo() { calls.push('play'); }
        destroy() { calls.push('destroy'); }
      } }
  };
  ctx.window = ctx;
  vm.runInNewContext(code, ctx);
  const dispose = ctx.mountLivePreview(box, { CHURCH: { slug: 'sf' }, API_URL: 'https://example.org/api' },
    'https://www.youtube.com/@jbchsf', 'en', 'Play live preview');
  const show = async data => {
    ctx.response = { checkedAt: Date.now(), ...data };
    events.intersect([{ isIntersecting: true, intersectionRatio: 0.8 }]);
    await tick();
  };
  const fire = ms => {
    const callback = [...timers.keys()].find(f => timers.get(f) === ms);
    assert.ok(callback, 'timer ' + ms);
    timers.delete(callback);
    callback();
  };
  return { show, dispose, screen, box, names, calls, players, events, ctx, image, link, play, frame, timers, fire };
}

test('lazy, muted inline play, autoplay gesture, buffering timeout and cleanup', async () => {
  const m = mount();
  assert.equal(m.calls.length, 0);
  await m.show(live);
  assert.equal(m.calls[0], 'https://example.org/api?live=sf');
  const { events, playerVars, videoId } = m.players[0].options;
  assert.equal(videoId, live.videoId);
  assert.equal(playerVars.playsinline, 1);
  events.onReady();
  assert.equal(m.frame.title, 'Play live preview');
  assert.deepEqual(m.calls.slice(1), ['mute', 'play']);
  events.onAutoplayBlocked();
  events.onStateChange({ data: 2 });
  assert.equal(m.play.hidden, false);
  m.play.onclick();
  assert.deepEqual(m.calls.slice(1), ['mute', 'play', 'mute', 'play']);
  events.onStateChange({ data: 1 });
  assert.equal(m.play.hidden, true);
  assert.equal(m.image.hidden, true);
  events.onStateChange({ data: 3 });
  m.fire(12000);
  assert.equal(m.image.hidden, false);
  assert.equal(m.link.hidden, true);
  m.dispose();
  assert.equal(m.timers.size, 0);
});
test('wrong church, channel, recording, stale/future, malformed and old server responses never start', async () => {
  const m = mount();
  for (const override of [{ church: 'lacc' }, { channelId: 'UC3g04WOzL8r_g45tASh3xFw' }, { live: false },
    { videoId: 'x?autoplay=1' }, { checkedAt: Date.now() - 46000 }, { checkedAt: Date.now() + 8000 }]) {
    await m.show({ ...live, ...override });
    assert.equal(m.image.hidden, false);
  }
  await m.show({ weeks: [], bulletin: null });
  assert.equal(m.players.length, 0);
  m.dispose();
});
test('ignore late responses and old player events, and do not replay an ended ID', async () => {
  const m = mount();
  await m.show(live);
  const old = m.players[0].options.events;
  old.onReady();
  old.onStateChange({ data: 0 });
  await m.show(live);
  assert.equal(m.players.length, 1);
  await m.show({ ...live, videoId: 'LiveTest_02' });
  const next = m.players[1].options.events;
  next.onReady();
  old.onError();
  assert.equal(m.image.hidden, true);
  m.ctx.response = { live: false };
  m.fire(25000);
  await tick();
  assert.equal(m.image.hidden, false);
  let resolve;
  m.ctx.fetch = () => new Promise(done => { resolve = done; });
  m.events.online();
  m.dispose();
  resolve({ ok: true, json: () => ({ ...live, checkedAt: Date.now() }) });
  await tick();
  assert.equal(m.players.length, 2);
  assert.equal(m.timers.size, 0);
});

test('concurrent refresh retains only the previous lease and disposed observers cannot restart', async () => {
  const m = mount();
  await m.show(live);
  m.players[0].options.events.onReady();
  m.players[0].options.events.onStateChange({ data: 1 });
  m.ctx.response = { checking: true, church: 'sf', channelId: live.channelId };
  m.fire(25000);
  await tick();
  assert.ok(m.image.hidden);
  assert.ok([...m.timers.values()].some(t => t > 45000 && t <= 65000));
  m.ctx.response = { live: false };
  m.fire(3000);
  await tick();
  assert.equal(m.image.hidden, false);
  m.dispose();
  await m.show(live);
  assert.equal(m.players.length, 1);
  assert.equal(m.timers.size, 0);
});

test('less than half visible or below minimum size never loads the player', async () => {
  const m = mount();
  m.events.intersect([{ isIntersecting: true, intersectionRatio: 0.5 }]);
  assert.equal(m.calls.length, 0);
  m.screen.getBoundingClientRect = () => ({ width: 320, height: 180 });
  await m.show(live);
  assert.equal(m.calls.length, 0);
  m.dispose();
});

test('without a sermon video the folded box checks for a broadcast, unfolds, and plays only once the screen is seen', async () => {
  const m = mount(['no-video']);
  const see = async (target, ratio) => {
    m.events.intersect([{ target, isIntersecting: ratio > 0, intersectionRatio: ratio }]);
    await tick();
  };
  m.ctx.response = { live: false };
  await see(m.box, 1);
  assert.equal(m.calls.length, 1);
  assert.ok(!m.names.has('on-air'));
  m.ctx.response = { ...live, checkedAt: Date.now() };
  m.fire(90000);
  await tick();
  assert.ok(m.names.has('on-air'));
  assert.equal(m.players.length, 0);
  await see(m.box, 0.3);
  assert.equal(m.players.length, 0);
  await see(m.screen, 0.8);
  assert.equal(m.players.length, 1);
  m.players[0].options.events.onReady();
  m.players[0].options.events.onStateChange({ data: 0 });
  assert.ok(!m.names.has('on-air'));
  m.dispose();
  assert.equal(m.timers.size, 0);
});
