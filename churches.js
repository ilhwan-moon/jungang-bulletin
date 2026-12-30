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
  // MEMORY: false = 성구암송 일정이 아직 없는 교회. 일정은 memory/data.json 의 churches[슬러그](기준 주)에 넣는다.
  // APP_NAME: 홈 화면 바로가기 이름. 화면 언어와 상관없이 영어 하나만 쓴다(manifest.*.webmanifest의 short_name과 같아야 한다).
  var CHURCHES = {
    lacc: { status: 'active', name: null, APP_NAME: 'LA Central' },   // config.js 값을 그대로 사용
    // 샌프란시스코: 주보 양식·언어(ko/en)는 소식지 분석(docs/SF-BULLETIN-MAPPING.md)으로 확정, 연결 값은 비워 둠.
    // 비워 둔 값(API_URL·DRIVE_FOLDER_ID·ADMIN_EMAILS)은 나중에 채우면 된다. API_URL이 비어 있으면 예시 화면(SAMPLE_URL).
    // 공용 Firebase(bible-app-c778a)를 쓰되 CHURCH_ID로 데이터를 나눈다(교회 간 읽기·쓰기 분리).
    sf: { status: 'active', name: { ko: '샌프란시스코 교회', en: 'San Francisco Church' },
      APP_NAME: 'SF Church', API_URL: 'https://script.google.com/macros/s/AKfycbxLiukKHnKUR654IYlVyzeszCliz3BgUeJQNVgNTJ9L2pi_gZvTOn7uf9DdQxmA8KUV/exec', VIDEOS_URL: 'data/sf/videos.json', YT_CHANNEL: 'https://www.youtube.com/@jbchsf', PLAN: false, PARSER: 'generic',
      LANGS: ['ko', 'en'], DEFAULT_LANG: 'ko', SAMPLE_URL: 'data/sf/sample-data.json', COVER_LANGS: ['ko', 'en'],   // 영상 그림에 설교 제목이 적혀 있는 언어
      CHURCH_ID: 'sf', DRIVE_FOLDER_ID: '1H22fiAu-sQQzBqGTCT3hVuYapuKMUJPK', ADMIN_EMAILS: [] },
    lv: { status: 'pending', name: { ko: '라스베가스 교회', en: 'Las Vegas Church', es: 'Iglesia de Las Vegas' },
      APP_NAME: 'Las Vegas Church', API_URL: '', VIDEOS_URL: '', YT_CHANNEL: '', MEMORY: false, PARSER: 'generic' },
    // 코로나: 한·영·중(간체)·스 4개 언어. 교회가 링크로 공개한 드라이브 폴더의 Word 주보를 GitHub Actions(corona-bulletin.yml)가 읽어 DATA_URL 파일로 만든다.
    corona: { status: 'active', name: { ko: '코로나교회', en: 'Corona Church', es: 'Iglesia de Corona', zh: '科罗娜教会' },
      APP_NAME: 'Corona Church', API_URL: '', DATA_URL: 'data/corona/bulletins.json', VIDEOS_URL: 'data/corona/videos.json', YT_CHANNEL: 'https://www.youtube.com/@jbchcorona', PLAN: false, PARSER: 'generic',
      LANGS: ['ko', 'en', 'zh', 'es'], REF_LINKS: true, SERVE_NAMES: false, NEWS_TITLES: true,   // NEWS_TITLES: 소식이 「제목 — 내용」 꼴
      CHURCH_ID: 'corona', COVER_LANGS: ['ko', 'es'], COVER_BY_TITLE: true,   // 그림 속 언어가 주마다 달라 영상 제목에도 있을 때만 제목 글을 뺀다
      DRIVE_FOLDER_ID: '1gyAwWfJhyqiVD__JstFLS154bhNysDDC', ADMIN_EMAILS: [] },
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
    // 기억된 교회도, 주소의 교회도 없다. 이전 사용 흔적이 있는 기기는 LA(기존 동작), 완전히 처음이면 교회 선택 화면(needPick).
    if (legacy) return { slug: DEFAULT, explicit: false, defaultSlug: DEFAULT, visiting: false, persist: true };
    return { slug: DEFAULT, explicit: false, defaultSlug: DEFAULT, visiting: false, persist: false, needPick: true };
  }
  function build(base, slug, pick) {
    var c = CHURCHES[slug], cfg = {};
    Object.keys(base || {}).forEach(function (k) { cfg[k] = base[k]; });
    if (slug !== DEFAULT) {
      // 다른 교회는 LA 값(API·주소·전화·사이트)을 물려받지 않는다.
      ['API_URL', 'ADDRESS', 'PHONE', 'WEBSITE', 'CHURCH_NAME'].forEach(function (k) { cfg[k] = k === 'API_URL' ? '' : (k === 'CHURCH_NAME' ? {} : ''); });
      cfg.COVER_LANGS = [];   // 영상 그림 양식은 교회마다 다르다
      cfg.MCHEYNE_FROM = '';   // 맥체인 읽기표는 LA만. 다른 교회는 그 교회 항목에 날짜를 적으면 켜진다
      Object.keys(c).forEach(function (k) { if (k !== 'name' && k !== 'status') cfg[k] = c[k]; });
      cfg.CHURCH_NAME = c.name;
    }
    cfg.CHURCH = { slug: slug, status: c.status, key: slug === DEFAULT ? '' : slug + '_',
      defaultSlug: pick ? pick.defaultSlug : slug, visiting: !!(pick && pick.visiting) };
    cfg.PENDING = c.status !== 'active';
    cfg.PICK = !!(pick && pick.needPick) && !cfg.NO_PICK;   // 처음 방문자: 교회 선택 화면만 보이고 앱 데이터는 읽지 않는다. NO_PICK(성구암송 앱)은 선택 화면 없이 LA로 열고 화면 안에서 고른다
    return cfg;
  }
  function list() { return Object.keys(CHURCHES).map(function (s) { return { slug: s, status: CHURCHES[s].status, name: CHURCHES[s].name }; }); }

  function nameIn(n, l) { return n[l] || (l === 'zh' && n.en) || n.ko; }   // 중국어 이름이 없는 교회는 영어 이름
  // 준비 중인 교회: LA 화면·데이터 없이 안내만 보여 준다(교회 이름은 textContent로만 넣는다).
  function showPending(w, cfg, slug) {
    var L = /^(en|es|zh)/.test((w.navigator && w.navigator.language) || '') ? RegExp.$1 : 'ko';
    var MSG = { ko: '교회소식 앱을 준비하고 있습니다. 곧 열립니다.', en: 'The church news app is being prepared. Coming soon.', es: 'La app de noticias de la iglesia está en preparación. Muy pronto.', zh: '教会消息应用正在准备中，即将开放。' };
    var BACK = { ko: 'LA 중앙교회 소식 보기', en: 'Open LA Central Church news', es: 'Ver noticias de LA Central Church', zh: '查看 LA Central Church 的消息' };
    function draw() {
      var d = w.document, box = d.createElement('div');
      box.id = 'churchPending';
      box.setAttribute('role', 'main');
      box.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;text-align:center;background:#F9F5EF;color:#222;font:16px/1.6 "Noto Sans KR",sans-serif';
      var h = d.createElement('h1'); h.style.cssText = 'font-size:1.4rem;margin:0'; h.textContent = (cfg.CHURCH_NAME && nameIn(cfg.CHURCH_NAME, L)) || slug;
      var p = d.createElement('p'); p.style.margin = '0'; p.textContent = MSG[L];
      var a = d.createElement('a'); a.href = '?church=' + ((cfg.CHURCH && cfg.CHURCH.defaultSlug) || DEFAULT); a.textContent = BACK[L]; a.style.cssText = 'color:#005599;font-weight:600';
      box.appendChild(h); box.appendChild(p); box.appendChild(a);
      d.title = h.textContent;
      d.body.appendChild(box);
    }
    if (w.document.body) draw(); else w.document.addEventListener('DOMContentLoaded', draw);
  }

  // 처음 방문자 교회 선택 화면: 큰 카드 4개. 열린 교회를 고르면 그 교회 전용 주소로 이동하면서 기본 교회로 기억된다(resolve 규칙 2).
  // 준비 중인 교회 카드는 안내 화면으로만 간다(기본 교회로 저장 안 됨).
  var ORDER = ['lacc', 'sf', 'lv', 'corona'];
  var PICK_TXT = {
    ko: { h: '어느 교회 소식을 볼까요?', p: '한 번만 고르시면 다음부터는 바로 열립니다.', soon: '준비 중' },
    en: { h: 'Which church would you like to see?', p: 'Choose once and it opens directly next time.', soon: 'Coming soon' },
    es: { h: '¿Qué iglesia desea ver?', p: 'Elija una vez y la próxima vez se abrirá directamente.', soon: 'Próximamente' },
    zh: { h: '您想看哪个教会的消息？', p: '只需选择一次，下次会直接打开。', soon: '即将开放' } };
  function showPicker(w, search) {
    var L = /^(en|es|zh)/.test((w.navigator && w.navigator.language) || '') ? RegExp.$1 : 'ko';
    var lm = /(?:^|[?&])lang=(ko|en|es|zh)(?:&|$)/.exec(search || ''); if (lm) L = lm[1];
    var T = PICK_TXT[L];
    function draw() {
      var d = w.document, box = d.createElement('main');
      box.id = 'churchPicker';
      box.style.cssText = 'position:fixed;inset:0;z-index:9999;overflow:auto;padding:24px 16px;background:#F9F5EF;color:#222;font:16px/1.6 "Noto Sans KR",sans-serif;text-align:center';
      var h = d.createElement('h1'); h.style.cssText = 'font-size:1.5rem;margin:8px 0'; h.textContent = T.h;
      var p = d.createElement('p'); p.style.cssText = 'margin:0 0 18px;color:#555'; p.textContent = T.p;
      var grid = d.createElement('div'); grid.style.cssText = 'display:grid;gap:14px;max-width:420px;margin:0 auto';
      ORDER.forEach(function (slug) {
        var c = CHURCHES[slug]; if (!c) return;
        var a = d.createElement('a'); a.setAttribute('data-pick', slug);
        a.href = '?church=' + slug + '&lang=' + L;
        a.style.cssText = 'display:block;padding:26px 16px;border-radius:16px;background:#fff;border:2px solid #005599;color:#005599;font-weight:700;font-size:1.25rem;text-decoration:none;box-shadow:0 2px 8px rgba(0,0,0,.08)';
        a.textContent = (c.name && (c.name.en || c.name.ko)) || slug;   // 교회 이름은 화면 언어와 상관없이 영어로
        if (c.status !== 'active') { var sm = d.createElement('small'); sm.style.cssText = 'display:block;font-weight:400;font-size:.9rem;color:#777'; sm.textContent = T.soon; a.appendChild(sm); }
        grid.appendChild(a);
      });
      box.appendChild(h); box.appendChild(p); box.appendChild(grid);
      d.title = T.h;
      d.body.appendChild(box);
    }
    if (w.document.body) draw(); else w.document.addEventListener('DOMContentLoaded', draw);
  }

  var api = { resolve: resolve, build: build, list: list, usable: usable, DEFAULT: DEFAULT, CHURCHES: CHURCHES };
  if (!win || !win.document) return api;

  var saved = null, legacy = false;
  try {
    saved = win.localStorage.getItem('bb_church');
    for (var i = 0; i < win.localStorage.length; i++) { var k = win.localStorage.key(i) || ''; if ((/^bb_/.test(k) && k !== 'bb_church') || k === 'mv_installed' || (k === 'mem_done' && !/^(\{\})?$/.test(win.localStorage.getItem(k) || ''))) { legacy = true; break; } }   // mv_installed·mem_done: 성구암송 앱만 쓰던 기기도 LA 성도
  } catch (e) {}
  var pick = resolve(win.location.search, saved, legacy);
  try { if (pick.persist) win.localStorage.setItem('bb_church', pick.defaultSlug); } catch (e) {}
  if (!CHURCHES.lacc.name) CHURCHES.lacc.name = (win.BULLETIN_CONFIG && win.BULLETIN_CONFIG.CHURCH_NAME) || { ko: 'LA 중앙교회', en: 'LA Central Church' };
  // 설정에서만 기본 교회를 바꾼다(열린 교회만). 주소로 둘러보는 것은 기본 교회를 바꾸지 않는다.
  api.setDefault = function (slug) { if (!usable(slug)) return false; try { win.localStorage.setItem('bb_church', slug); } catch (e) { return false; } return true; };
  api.getDefault = function () { try { var d = win.localStorage.getItem('bb_church'); return usable(d) ? d : DEFAULT; } catch (e) { return DEFAULT; } };
  api.usable = usable;
  api.firstVisit = !!pick.needPick;   // 아직 내 교회를 고른 적 없는 기기
  win.BULLETIN_CONFIG = build(win.BULLETIN_CONFIG, pick.slug, pick);
  win.ChurchRegistry = api;
  api.showPicker = function () { showPicker(win, win.location.search); };
  if (win.BULLETIN_CONFIG.PICK) showPicker(win, win.location.search);
  else if (win.BULLETIN_CONFIG.PENDING) showPending(win, win.BULLETIN_CONFIG, pick.slug);
  return api;
});
