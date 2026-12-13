/*
 * 성구암송 데이터(memory/data.json) 공통 모듈 — 성구암송 앱과 교회 소식이 같은 계산·같은 데이터를 쓴다.
 *  entryFor(data, 'YYYY-MM-DD')  → 그 주일의 암송 항목 (기준 주 anchors 에서 주 단위로 계산)
 *  parts(entry, lang)            → { ref, text, theme } (lang: ko|en|es)
 */
(function (root) {
  'use strict';
  var LI = { ko: 0, en: 1, es: 2 };
  function parseIso(s) { var p = s.split('-').map(Number); return Date.UTC(p[0], p[1] - 1, p[2]); }
  function sundayISO(iso) {
    var t = parseIso(iso), d = new Date(t);
    return new Date(t - d.getUTCDay() * 864e5).toISOString().slice(0, 10);
  }
  function addWeeks(iso, n) { return new Date(parseIso(iso) + n * 7 * 864e5).toISOString().slice(0, 10); }
  function entryFor(data, iso) {
    if (!data || !data.entries || !data.entries.length || !data.anchors || !data.anchors.length || !/^\d{4}-\d{2}-\d{2}$/.test(iso || '')) return null;
    var sun = sundayISO(iso), N = data.entries.length;
    var an = data.anchors.slice().sort(function (a, b) { return a.week < b.week ? 1 : -1; });
    var a = an.filter(function (x) { return x.week <= sun; })[0] || an[an.length - 1];
    var w = Math.round((parseIso(sun) - parseIso(a.week)) / (7 * 864e5));
    return data.entries[(((a.index + w) % N) + N) % N];
  }
  function parts(e, lang) {
    if (!e) return null;
    var i = LI[lang] == null ? 0 : LI[lang];
    return { ref: e.r[i] || e.r[0], text: e.v.map(function (v) { return v[lang] || v.ko; }).join(' '), theme: (e.c && (e.c[i] || e.c[0])) || '' };
  }
  var api = { entryFor: entryFor, parts: parts, addWeeks: addWeeks, sundayISO: sundayISO };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.MemoryData = api;
})(typeof window !== 'undefined' ? window : this);
