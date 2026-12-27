/*
 * 성구암송 데이터(memory/data.json) 공통 모듈 — 성구암송 앱과 교회 소식이 같은 계산·같은 데이터를 쓴다.
 *  모든 교회가 같은 말씀 목록(entries)을 같은 순서로 외우고, 지금 차례만 교회마다 다르다.
 *  기준 주: LA 중앙교회는 anchors, 다른 교회는 churches[슬러그]
 *  entryFor(data, 'YYYY-MM-DD', 슬러그) → 그 주일의 암송 항목 (기준 주에서 주 단위로 계산. 슬러그가 없으면 LA, 일정이 없는 교회는 null)
 *  parts(entry, lang)            → { ref, text, theme } (lang: ko|en|es|zh)
 */
(function (root) {
  'use strict';
  var LI = { ko: 0, en: 1, es: 2, zh: 3 };
  function parseIso(s) { var p = s.split('-').map(Number); return Date.UTC(p[0], p[1] - 1, p[2]); }
  function sundayISO(iso) {
    var t = parseIso(iso), d = new Date(t);
    return new Date(t - d.getUTCDay() * 864e5).toISOString().slice(0, 10);
  }
  function addWeeks(iso, n) { return new Date(parseIso(iso) + n * 7 * 864e5).toISOString().slice(0, 10); }
  function anchorsOf(data, church) { return (!church || church === 'lacc' ? data.anchors : (data.churches || {})[church]) || []; }
  function entryFor(data, iso, church) {
    if (!data || !data.entries || !data.entries.length || !anchorsOf(data, church).length || !/^\d{4}-\d{2}-\d{2}$/.test(iso || '')) return null;
    var sun = sundayISO(iso), N = data.entries.length;
    var an = anchorsOf(data, church).slice().sort(function (a, b) { return a.week < b.week ? 1 : -1; });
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
