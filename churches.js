// ─────────────────────────────────────────────────────────────
//  교회 레지스트리 (코드 복제 없이 교회를 추가하는 곳)
//  - 교회 추가 = 아래 CHURCHES에 항목 하나 + 그 교회 전용 Apps Script/시트 연결.
//  - 교회마다 데이터 출처(API_URL·VIDEOS_URL)와 브라우저 저장 공간이 따로라 서로 섞이지 않는다.
//  - LA 중앙교회(lacc)는 config.js 값을 그대로 쓰고 저장 키도 예전 그대로다.
//  - status: 'active' 운영 중 · 'pending' 준비 중(주보 출처 등 확인 전, 안내 화면만 보인다)
// ─────────────────────────────────────────────────────────────
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory;
  else factory(root);
})(typeof window !== 'undefined' ? window : this, function (win, env) {
  'use strict';
  env = env || {};
  var DEFAULT = 'lacc';
  // 새 교회 값은 일환님 확인 후 채운다(정식 이름·출처·유튜브). name은 임시 표기.
  var CHURCHES = {
    lacc: { status: 'active', name: null },   // config.js 값을 그대로 사용
    // 샌프란시스코: 주보 양식·언어(ko/en)는 소식지 분석(docs/SF-BULLETIN-MAPPING.md)으로 확정, 연결 값은 비워 둠.
    // 비워 둔 값(API_URL·DRIVE_FOLDER_ID·ADMIN_EMAILS)은 나중에 채우면 된다. API_URL이 비어 있으면 예시 화면(SAMPLE_URL).
    // 공용 Firebase(bible-app-c778a)를 쓰되 CHURCH_ID로 데이터를 나눈다(교회 간 읽기·쓰기 분리).
    sf: { status: 'active', name: { ko: '샌프란시스코 교회', en: 'San Francisco Church' },
      APP_NAME: { ko: '샌프란시스코 교회', en: 'San Francisco Church' }, API_URL: '', VIDEOS_URL: '', YT_CHANNEL: '', MEMORY: false, PLAN: false, PARSER: 'generic',
      LANGS: ['ko', 'en'], DEFAULT_LANG: 'ko', SAMPLE_URL: 'data/sf/sample-data.json',
      CHURCH_ID: 'sf', DRIVE_FOLDER_ID: '', ADMIN_EMAILS: [] },
    lv: { status: 'pending', name: { ko: '라스베가스 교회', en: 'Las Vegas Church', es: 'Iglesia de Las Vegas' },
      APP_NAME: { ko: '라스베가스 교회', en: 'Las Vegas Church' }, API_URL: '', VIDEOS_URL: '', YT_CHANNEL: '', MEMORY: false, PARSER: 'generic' },
    corona: { status: 'pending', name: { ko: '코로나 교회', en: 'Corona Church', es: 'Iglesia de Corona' },
      APP_NAME: { ko: '코로나 교회', en: 'Corona Church' }, API_URL: '', VIDEOS_URL: '', YT_CHANNEL: '', MEMORY: false, PARSER: 'generic' },
  };
  var SLUG_RE = /^[a-z][a-z0-9-]{1,19}$/;

  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  // 기본 교회(bb_church) 규칙 — 접속할 때마다 교회를 고르게 하지 않는다.
  //  1) 저장된 기본 교회가 있으면 늘 그 교회가 열린다.
  //  2) 기본 교회가 없을 때 처음 연 전용 링크(?church=슬러그, 열린 교회만)가 기본 교회로 기억된다. 주소 없이 열면 LA.
  //  3) 기본 교회가 있는데 다른 교회 주소로 열면 "둘러보기"(visiting): 그 화면만 보고 기본 교회는 바뀌지 않는다.
  //  4) 기본 교회 변경은 설정에서만(setDefault). legacy=이전에 이 앱을 쓴 흔적이 있는 기기 → 처음 연 링크가 다른 교회여도 기본은 LA.
  //  등록되지 않은 값·준비 중인 교회는 기본 교회가 될 수 없다.
  function usable(s) { return SLUG_RE.test(s || '') && has(CHURCHES, s) && CHURCHES[s].status === 'active'; }
  function resolve(search, saved, legacy) {
    var m = /(?:^|[?&])church=([^&#]*)/.exec(search || '');
    var want = '';
    try { want = m ? decodeURIComponent(m[1]).toLowerCase() : ''; } catch (e) {}
    var valid = SLUG_RE.test(want) && has(CHURCHES, want);
    var def = usable(saved) ? saved : '';
    if (valid) {
      if (def) return { slug: want, explicit: true, defaultSlug: def, visiting: want !== def, persist: false };
      if (usable(want) && !(legacy && want !== DEFAULT)) return { slug: want, explicit: true, defaultSlug: want, visiting: false, persist: true };
      return { slug: want, explicit: true, defaultSlug: DEFAULT, visiting: want !== DEFAULT, persist: !!legacy || want === DEFAULT };
    }
    if (def) return { slug: def, explicit: false, defaultSlug: def, visiting: false, persist: false };
    return { slug: DEFAULT, explicit: false, defaultSlug: DEFAULT, visiting: false, persist: true };
  }
  function build(base, slug, pick) {
    var c = CHURCHES[slug], cfg = {};
    Object.keys(base || {}).forEach(function (k) { cfg[k] = base[k]; });
    if (slug !== DEFAULT) {
      // 다른 교회는 LA 값(API·주소·전화·사이트)을 물려받지 않는다.
      ['API_URL', 'ADDRESS', 'PHONE', 'WEBSITE', 'CHURCH_NAME'].forEach(function (k) { cfg[k] = k === 'API_URL' ? '' : (k === 'CHURCH_NAME' ? {} : ''); });
      Object.keys(c).forEach(function (k) { if (k !== 'name' && k !== 'status') cfg[k] = c[k]; });
      cfg.CHURCH_NAME = c.name;
    }
    cfg.CHURCH = { slug: slug, status: c.status, key: slug === DEFAULT ? '' : slug + '_',
      defaultSlug: pick ? pick.defaultSlug : slug, visiting: !!(pick && pick.visiting) };
    cfg.PENDING = c.status !== 'active';
    return cfg;
  }
  function list() { return Object.keys(CHURCHES).map(function (s) { return { slug: s, status: CHURCHES[s].status, name: CHURCHES[s].name }; }); }

  // 준비 중인 교회: LA 화면·데이터 없이 안내만 보여 준다(교회 이름은 textContent로만 넣는다).
  function showPending(w, cfg, slug) {
    var L = /^(en|es)/.test((w.navigator && w.navigator.language) || '') ? RegExp.$1 : 'ko';
    var MSG = { ko: '교회소식 앱을 준비하고 있습니다. 곧 열립니다.', en: 'The church news app is being prepared. Coming soon.', es: 'La app de noticias de la iglesia está en preparación. Muy pronto.' };
    var BACK = { ko: 'LA 중앙교회 소식 보기', en: 'Open LA Central Church news', es: 'Ver noticias de LA Central Church' };
    function draw() {
      var d = w.document, box = d.createElement('div');
      box.id = 'churchPending';
      box.setAttribute('role', 'main');
      box.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;text-align:center;background:#F9F5EF;color:#222;font:16px/1.6 "Noto Sans KR",sans-serif';
      var h = d.createElement('h1'); h.style.cssText = 'font-size:1.4rem;margin:0'; h.textContent = (cfg.CHURCH_NAME && (cfg.CHURCH_NAME[L] || cfg.CHURCH_NAME.ko)) || slug;
      var p = d.createElement('p'); p.style.margin = '0'; p.textContent = MSG[L];
      var a = d.createElement('a'); a.href = '?church=' + ((cfg.CHURCH && cfg.CHURCH.defaultSlug) || DEFAULT); a.textContent = BACK[L]; a.style.cssText = 'color:#005599;font-weight:600';
      box.appendChild(h); box.appendChild(p); box.appendChild(a);
      d.title = h.textContent;
      d.body.appendChild(box);
    }
    if (w.document.body) draw(); else w.document.addEventListener('DOMContentLoaded', draw);
  }

  var api = { resolve: resolve, build: build, list: list, usable: usable, DEFAULT: DEFAULT, CHURCHES: CHURCHES };
  if (!win || !win.document) return api;

  var saved = null, legacy = false;
  try {
    saved = win.localStorage.getItem('bb_church');
    for (var i = 0; i < win.localStorage.length; i++) { var k = win.localStorage.key(i) || ''; if (/^bb_/.test(k) && k !== 'bb_church') { legacy = true; break; } }
  } catch (e) {}
  var pick = resolve(win.location.search, saved, legacy);
  try { if (pick.persist) win.localStorage.setItem('bb_church', pick.defaultSlug); } catch (e) {}
  if (!CHURCHES.lacc.name) CHURCHES.lacc.name = (win.BULLETIN_CONFIG && win.BULLETIN_CONFIG.CHURCH_NAME) || { ko: 'LA 중앙교회', en: 'LA Central Church' };
  // 설정에서만 기본 교회를 바꾼다(열린 교회만). 주소로 둘러보는 것은 기본 교회를 바꾸지 않는다.
  api.setDefault = function (slug) { if (!usable(slug)) return false; try { win.localStorage.setItem('bb_church', slug); } catch (e) { return false; } return true; };
  api.getDefault = function () { try { var d = win.localStorage.getItem('bb_church'); return usable(d) ? d : DEFAULT; } catch (e) { return DEFAULT; } };
  api.usable = usable;
  win.BULLETIN_CONFIG = build(win.BULLETIN_CONFIG, pick.slug, pick);
  win.ChurchRegistry = api;
  if (win.BULLETIN_CONFIG.PENDING) showPending(win, win.BULLETIN_CONFIG, pick.slug);
  return api;
});
