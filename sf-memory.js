// 자동 생성 파일 — 고치지 말고 apps-script/Code.gs를 고친 뒤 `node scripts/gen_sf_memory.js` 실행.
// 샌프란시스코 소식지 암송(지난주·이번주·다음주) 분석. 시트(Apps Script)가 못 읽은 값을 이 페이지에서 원문(raw)으로 다시 읽는다.
(function (root) {
  'use strict';
  const HANGUL_RE = /[가-힣]/;
  
  function sfClean_(text) {
    return String(text)
      .replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, '')   // PDF가 넣는 방향 제어 문자
      .replace(/[ \t\u00a0]+/g, ' ')
      .replace(/\\-/g, '-')
      .replace(/wee\s+k\b/gi, 'week')
      .replace(/\bL\s+ast\b/g, 'Last');
  }
  
  const SF_NAMES_RE = /(\b[BSD]\.\s|\/|Leading Praise|Meal &|Children Care|Mother|Group|Service|This Week|Next Week|어머니회|식사 및 유아봉사|찬송 및 암송 인도|이번주|다음주|봉사|CHURCH|CONFERENCE|BAPTIST)/;
  // 기도부탁 항목 줄: "B. 이름 - 내용" / "홍길동b - 내용"
  const SF_PRAYER_EN_RE = /^[BSD]\.\s*[A-Z][a-z]+\s*-\s+\S/;
  const SF_PRAYER_KO_RE = /[가-힣]{2,4}[bs]\s*-\s+\S/;
  const SF_VERSES = '(\\d{1,3})\\s*:\\s*(\\d{1,3}(?:\\s*[-–]?\\s*\\d{1,3}){0,2})';   // 장:절(여러 숫자 조각; PDF가 하이픈을 빼고 숫자를 띄워 쓰기도 함)
  const SF_MEM_HEAD_RE = new RegExp('(L\\s?ast|This|Next)\\s+week\\s*\\((\\d{1,2}\\/\\d{1,2})\\)\\s*-\\s*((?:[1-3]\\s*)?[A-Za-z]+(?:\\s+[A-Za-z]+)*)\\s*' + SF_VERSES + '\\s*((?:[가-힣]\\s*)+?)\\s*' + SF_VERSES, 'gi');
  
  // 절 조각을 "a" 또는 "a-b"로: 하이픈이 없고 한 자리 숫자 둘 뒤에 숫자가 또 있으면 앞 둘은 두 자리 절("2 8 30" → 28-30)
  function sfVerses_(s) {
    let t = String(s).match(/\d+/g) || [];
    // 하이픈이 사라지고 두 자리 절이 갈라진 경우("2 830" → 28-30): 절은 176을 넘지 않으므로 끝 조각의 첫 숫자를 앞 조각에 붙인다
    if (t.length === 2 && !/[-–]/.test(s) && t[1].length === 3 && +t[1] > 176) t = [t[0] + t[1][0], t[1].slice(1)];
    if (t.length === 3 && !/[-–]/.test(s) && t[0].length === 1 && t[1].length === 1) return t[0] + t[1] + '-' + t[2];
    if (t.length === 1) return t[0];
    return t[0] + '-' + t[t.length - 1];
  }
  
  function sfMemory_(text) {
    const out = { en: {}, ko: {} };
    const zoneEnd = text.search(/SAN\s+(?:JESUS\s+)?FRANCISCO\s+(?:BAPTIST\s+)?(?:U\.S\.A\s+)?(?:CONFERENCE\s+)?CHURCH|ㅣ\s*[A-Za-z]+\s*-\s*[A-Za-z]+\s*Monthly|Monthly Plan/);
    const zone = zoneEnd === -1 ? text : text.slice(0, zoneEnd);
    const heads = [];
    let m;
    SF_MEM_HEAD_RE.lastIndex = 0;
    while ((m = SF_MEM_HEAD_RE.exec(zone))) heads.push({ m: m, start: m.index, end: SF_MEM_HEAD_RE.lastIndex });
    heads.forEach((h, n) => {
      const g = h.m;
      const key = /^l/i.test(g[1]) ? 'memoryLast' : /^next/i.test(g[1]) ? 'memoryNext' : 'memoryVerse';
      out.en[key + 'Ref'] = g[3].replace(/\s+/g, ' ').trim() + ' ' + g[4] + ':' + sfVerses_(g[5]);
      out.ko[key + 'Ref'] = g[6].replace(/\s+/g, '') + ' ' + g[7] + ':' + sfVerses_(g[8]);
      const body = zone.slice(h.end, n + 1 < heads.length ? heads[n + 1].start : zone.length);
      const en = [], ko = [];
      body.split(/\n+/).forEach(line => {
        line = line.trim();
        if (!line || /ㅣ/.test(line) || SF_PRAYER_EN_RE.test(line) || SF_PRAYER_KO_RE.test(line)) return;
        if (HANGUL_RE.test(line)) {
          const k = line
            .replace(/[가-힣]{2,4}[bs](?:\(\d부\))?(?=\s|\/|$)/g, ' ')
            .replace(/어머니회|식사 및 유아봉사|찬송 및 암송 인도|이번주|다음주|봉사/g, ' ')
            .replace(/[A-Za-z][A-Za-z.&’'()]*/g, ' ')
            .replace(/[\/]/g, ' ').replace(/\s+/g, ' ').trim();
          if ((k.match(/[가-힣]/g) || []).length >= 4) ko.push(k);
        } else if (!SF_NAMES_RE.test(line) && /[a-z]{3,}/.test(line) && !/^(keep|please)\b/i.test(line)) {
          en.push(line);
        }
      });
      if (en.length) out.en[key + 'Text'] = en.join(' ').replace(/\s+/g, ' ').trim();
      if (ko.length) out.ko[key + 'Text'] = ko.join(' ').replace(/\s+/g, ' ').trim();
    });
    return out;
  }
  // raw(영·한 병기 원문) → { en: {memory*Ref/Text}, ko: {...} }
  function parse(raw) { return sfMemory_(sfClean_(raw || '')); }
  var api = { parse: parse };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SfMemory = api;
})(typeof window !== 'undefined' ? window : this);
