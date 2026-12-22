/* 구글 계정 하나로 교회 앱 연동 (docs/ACCOUNT.md)
 * 매일 성경 앱과 같은 Firebase 프로젝트·같은 출처(ilhwan-moon.github.io)라서, 같은 브라우저에서
 * 매일 성경 앱에 로그인돼 있으면 여기서도 그대로 로그인된 상태로 보입니다.
 * 로그인하지 않으면 Firebase 를 불러오지 않고, 불러오지 못해도 앱은 그대로 동작합니다.
 * 저장 위치: users/{uid}/apps/{앱 이름} (본인만 읽고 씀, 매일 성경 앱 firestore.rules 의 users/{uid}/** 규칙)
 */
(function () {
  'use strict';
  // 매일 성경 앱(js/config.js)과 같은 웹 설정. 웹 설정값은 공개되어도 되는 값입니다.
  var CONFIG = {
    apiKey: 'AIzaSyCXSeH6ORkBgNxHuJ3BIETdFDdkq88Yfmc',
    authDomain: 'bible-app-c778a.firebaseapp.com',
    projectId: 'bible-app-c778a',
    storageBucket: 'bible-app-c778a.firebasestorage.app',
    messagingSenderId: '145911716463',
    appId: '1:145911716463:web:632fa80100bf3e9c348b9a'
  };
  var SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
  var FLAG = 'ca_signed'; // 이 출처에서 로그인한 적이 있으면 '1' (다음 방문 때 바로 확인)

  var T = {
    ko: { login: '로그인', logout: '로그아웃', title: '구글 계정', same: '매일 성경 앱과 같은 계정이에요. 설정과 「외웠어요」가 다른 기기에도 저장돼요.', loading: '확인 중…', fail: '로그인하지 못했어요. 잠시 후 다시 해 주세요.', inapp: '카톡 등 앱 안에서는 구글 로그인이 안 돼요. 사파리나 크롬으로 열어 주세요.', offline: '인터넷이 연결되면 로그인할 수 있어요.' },
    en: { login: 'Sign in', logout: 'Sign out', title: 'Google account', same: 'Same account as the Daily Bible app. Your settings and “Memorized” marks are saved across devices.', loading: 'Checking…', fail: 'Could not sign in. Please try again later.', inapp: 'Google sign-in does not work inside apps like KakaoTalk. Please open this page in Safari or Chrome.', offline: 'You can sign in once you are online.' },
    es: { login: 'Iniciar sesión', logout: 'Cerrar sesión', title: 'Cuenta de Google', same: 'Es la misma cuenta de la app Biblia Diaria. Sus ajustes y marcas de «Memorizado» se guardan en todos sus dispositivos.', loading: 'Comprobando…', fail: 'No se pudo iniciar sesión. Inténtelo más tarde.', inapp: 'El inicio con Google no funciona dentro de apps como KakaoTalk. Abra esta página en Safari o Chrome.', offline: 'Podrá iniciar sesión cuando tenga conexión.' },
    zh: { login: '登录', logout: '退出登录', title: 'Google 账号', same: '与每日圣经应用使用同一个账号。设置和“已背诵”标记会同步到其他设备。', loading: '正在确认…', fail: '无法登录，请稍后再试。', inapp: '在 KakaoTalk、微信等应用内无法使用 Google 登录，请用 Safari 或 Chrome 打开。', offline: '连接网络后即可登录。' }
  };

  var opts = null, api = null, loading = null, user = null, btn = null, menu = null;

  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } }
  function t() { var l = opts && opts.getLang ? opts.getLang() : 'ko'; return T[l] || T.en; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function inApp() { return /KAKAOTALK|NAVER|Instagram|FBAN|FBAV|Line\//i.test(navigator.userAgent || ''); }

  /* 이 브라우저(같은 출처)에 Firebase 로그인 기록이 있을 때만 미리 불러옵니다 */
  function hasSession() {
    if (store(FLAG) === '1') return Promise.resolve(true);
    try {
      if (!indexedDB.databases) return Promise.resolve(false);
      return indexedDB.databases().then(function (list) {
        return (list || []).some(function (d) { return d && d.name === 'firebaseLocalStorageDb'; });
      }, function () { return false; });
    } catch (e) { return Promise.resolve(false); }
  }

  /* Firebase 불러오기 (한 번만). 시험에서는 ChurchAccount._loader 로 바꿔 끼웁니다 */
  function defaultLoader() {
    return Promise.all(['firebase-app.js', 'firebase-auth.js', 'firebase-firestore.js'].map(function (m) { return import(SDK + m); }));
  }
  function load() {
    if (loading) return loading;
    loading = (window.ChurchAccount._loader || defaultLoader)().then(function (mods) {
      var A = mods[0], a = mods[1], f = mods[2];
      var app = A.initializeApp(CONFIG), auth = a.getAuth(app), db = f.getFirestore(app);
      var ref = function (uid) { return f.doc(db, 'users', uid, 'apps', opts.app); };
      api = {
        login: function () { return a.signInWithPopup(auth, new a.GoogleAuthProvider()); },
        logout: function () { return a.signOut(auth); },
        pull: function (uid) { return f.getDoc(ref(uid)).then(function (s) { return s.exists() ? s.data() : null; }); },
        // mergeFields: 준 칸만 통째로 바꿉니다(merge:true 는 안쪽 맵을 합쳐서 지운 「외웠어요」가 되살아남)
        push: function (uid, patch) { return f.setDoc(ref(uid), patch, { mergeFields: Object.keys(patch) }); },
        // 매일 성경 앱의 기록(users/{uid}.state: log·done·plans). 읽기만 하거나, 최신 값을 읽은 뒤 바꿔 씁니다
        bibleGet: function (uid) { return f.getDoc(f.doc(db, 'users', uid)).then(function (s) { return s.exists() && s.data().state || null; }); },
        bibleUpdate: function (uid, fn) {
          var r = f.doc(db, 'users', uid);
          return f.runTransaction(db, function (tx) {
            return tx.get(r).then(function (snap) {
              var st = snap.exists() && snap.data().state || {};
              var cur = { log: st.log || {}, done: st.done || {}, plans: st.plans || [] };
              fn(cur);
              var now = Date.now();
              // updatedAt 을 올려야 매일 성경 앱이 다음에 열 때 이 기록을 받아 합칩니다
              if (snap.exists()) tx.update(r, { 'state.log': cur.log, 'state.done': cur.done, 'state.updatedAt': now });
              else tx.set(r, { state: { log: cur.log, done: cur.done, updatedAt: now } });
              return { log: cur.log, done: cur.done, plans: cur.plans, updatedAt: now };
            });
          });
        }
      };
      a.onAuthStateChanged(auth, onUser);
      return api;
    });
    loading.catch(function () { loading = null; });
    return loading;
  }

  // 로그인 직후 서버를 기다리는 동안 소식지에서 직접 바꾼 항목만 우선한다.
  var pendingEdits = null;
  function onUser(u) {
    user = u ? { uid: u.uid, name: u.displayName || '', email: u.email || '', photo: u.photoURL || '' } : null;
    var session = user;
    pendingEdits = user && opts.inline ? {} : null;
    store(FLAG, user ? '1' : null);
    paint();
    if (opts.onUser) try { opts.onUser(user); } catch (e) {}
    if (!user) return;
    var uid = user.uid;
    api.pull(uid).then(function (data) {
      if (user !== session) return;
      var local = opts.collect ? opts.collect() : {};
      // 이 기기에서 이 계정과 처음 맞출 때만 기기 값을 합칩니다. 그 뒤로는 계정에 저장된 값이 기준
      // (다른 기기에서 지운 「외웠어요」가 이 기기 값 때문에 되살아나지 않게)
      var key = 'ca_synced_' + opts.app, first = store(key) !== uid || !data;
      var merged = !first ? data : opts.merge ? opts.merge(data || {}, local) : Object.assign({}, local, data || {});
      // save에서 이미 쓴 값은 다시 전송하지 않고, 오래된 응답으로 덮어쓰지도 않는다.
      var upload = JSON.stringify(merged) !== JSON.stringify(data || {}) ? Object.assign({}, merged) : null;
      if (pendingEdits) {
        merged = Object.assign({}, merged, pendingEdits);
        if (upload) Object.keys(pendingEdits).forEach(function (k) { delete upload[k]; });
        pendingEdits = null;
      }
      store(key, uid);
      if (opts.apply) try { opts.apply(merged); } catch (e) {}
      // 서버에 없던 값(이 기기에서만 있던 값)을 올려 둡니다
      if (upload && Object.keys(upload).length) api.push(uid, upload).catch(function () {});
    }).catch(function () { if (user === session) pendingEdits = null; });
  }

  function paint() {
    if (opts && opts.inline) return openMenu();
    if (!btn) return;
    var s = t();
    btn.classList.toggle('on', !!user);
    btn.setAttribute('aria-label', user ? s.title + ': ' + (user.name || user.email) : s.login);
    btn.title = user ? (user.name || user.email) : s.login;
    if (user && user.photo) btn.innerHTML = '<img alt="" referrerpolicy="no-referrer" src="' + esc(user.photo) + '">';
    else if (user) btn.innerHTML = '<span class="ca-ini">' + esc((user.name || user.email || '?').trim().charAt(0).toUpperCase()) + '</span>';
    else btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg><span class="ca-txt">' + esc(s.login) + '</span>';
    if (menu && !menu.hidden) openMenu();
  }

  function closeMenu() { if (opts.inline) return; if (menu) menu.hidden = true; if (btn) btn.setAttribute('aria-expanded', 'false'); }
  function openMenu(msg) {
    var s = t();
    if (!menu) {
      menu = document.createElement('div');
      menu.className = 'ca-menu'; menu.setAttribute('role', 'dialog'); menu.hidden = true;
      document.body.appendChild(menu);
      document.addEventListener('click', function (e) { if (!menu.hidden && !menu.contains(e.target) && !btn.contains(e.target)) closeMenu(); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });
    }
    if (!opts.inline) {
      var r = btn.getBoundingClientRect();
      menu.style.top = (r.bottom + window.scrollY + 8) + 'px';
      menu.style.right = Math.max(8, document.documentElement.clientWidth - r.right) + 'px';
      menu.hidden = false;
      btn.setAttribute('aria-expanded', 'true');
    }
    menu.innerHTML = user
      ? '<p class="ca-who"><b>' + esc(user.name) + '</b><br>' + esc(user.email) + '</p><p class="ca-note">' + esc(s.same) + '</p><button type="button" class="ca-out">' + esc(s.logout) + '</button>'
      : '<p class="ca-note">' + esc(msg || s.same) + '</p><button type="button" class="ca-in">' + esc(s.login) + '</button>';
    var out = menu.querySelector('.ca-out'), inn = menu.querySelector('.ca-in');
    if (out) out.onclick = function () { api.logout().then(closeMenu, closeMenu); };
    if (inn) inn.onclick = signIn;
  }

  function signIn() {
    var s = t();
    if (inApp()) return openMenu(s.inapp);
    if (navigator.onLine === false) return openMenu(s.offline);
    if (menu) { var b = menu.querySelector('.ca-in'); if (b) { b.disabled = true; b.textContent = s.loading; } }
    load().then(function (x) { return x.login(); }).then(closeMenu, function (e) {
      var code = e && e.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return openMenu();
      openMenu(s.fail);
    });
  }

  var CSS = '.ca-btn{display:inline-flex;align-items:center;gap:6px;min-width:44px;height:44px;padding:0 12px;border-radius:999px;border:1px solid rgba(0,0,0,.14);background:rgba(255,255,255,.9);color:#1f2a37;cursor:pointer;font:500 14px/1 inherit;flex:none}' +
    '.ca-btn svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8}.ca-btn.on{padding:0;width:44px;justify-content:center;overflow:hidden}' +
    '.ca-btn img{width:100%;height:100%;object-fit:cover}.ca-ini{font-weight:700;font-size:17px}' +
    '@media (max-width:420px){.ca-btn .ca-txt{display:none}.ca-btn{padding:0;width:44px;justify-content:center}}' +
    '.ca-menu{position:absolute;z-index:1000;width:min(300px,calc(100vw - 16px));background:#fff;color:#1f2a37;border-radius:14px;box-shadow:0 10px 30px rgba(0,0,0,.18);padding:14px 16px;font-size:15px;line-height:1.5}' +
    '.ca-menu p{margin:0 0 10px}.ca-note{color:#5b6573;font-size:14px}.ca-menu button{width:100%;min-height:44px;border-radius:10px;border:0;background:#1a73e8;color:#fff;font-size:15px;font-weight:600;cursor:pointer}' +
    '.ca-menu .ca-out{background:#eef1f5;color:#1f2a37}.ca-menu button:disabled{opacity:.6}' +
    '@media (prefers-color-scheme:dark){.ca-menu{background:#1f2630;color:#e8edf3}.ca-note{color:#aab4c0}.ca-menu .ca-out{background:#2c3542;color:#e8edf3}}';

  window.ChurchAccount = {
    _loader: null,
    /* el: 버튼을 넣을 자리. o: { app, getLang, collect(), merge(server, local), apply(merged), onUser(user) } */
    mount: function (el, o) {
      opts = o || {};
      if (!el) return;
      // 소식지에서는 기존 설정 창 안에 표시한다. 암송 앱은 독립 메뉴를 유지한다.
      if (opts.inline) {
        menu = el;
        paint();
        hasSession().then(function (yes) { if (yes) load().catch(function () {}); });
        return;
      }
      var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
      btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'ca-btn'; btn.setAttribute('aria-haspopup', 'dialog'); btn.setAttribute('aria-expanded', 'false');
      btn.onclick = function () { if (menu && !menu.hidden) return closeMenu(); if (user) return openMenu(); load().catch(function () {}); openMenu(); };
      el.appendChild(btn);
      paint();
      hasSession().then(function (yes) { if (yes) load().catch(function () {}); });
    },
    // 직접 연 메뉴에서 팝업을 누르기 전에 SDK 로드를 시작한다.
    prepare: function () { if (!api && !inApp() && navigator.onLine !== false) load().catch(function () {}); },
    /* 로그인돼 있으면 바뀐 값을 저장합니다. 아니면 아무것도 하지 않습니다 */
    save: function (patch) {
      if (!user || !api) return Promise.resolve();
      if (pendingEdits) Object.assign(pendingEdits, patch);
      return api.push(user.uid, patch).catch(function () {});
    },
    user: function () { return user; },
    /* 매일 성경 기록: 로그인 안 했으면 null */
    bible: {
      get: function () { return user && api ? api.bibleGet(user.uid) : Promise.resolve(null); },
      update: function (fn) { return user && api ? api.bibleUpdate(user.uid, fn) : Promise.resolve(null); }
    },
    repaint: paint
  };
})();
