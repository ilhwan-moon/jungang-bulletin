/*
 * 묵상 말씀 읽기
 *  - "겔 34-35, 시 17, 빌 3" / "Ezekiel 34-35, Psalms 17" / "Ezequiel 34-35, Salmo 17" → 성경 구절 목록
 *  - 한국어: 이 사이트에 있는 개역한글(bible/krv) 본문을 바로 보여 줌
 *  - 영어·스페인어: Bible Gateway에서 NKJV / RVR1960으로 한 페이지에 모두 보여 줌
 *    (성구암송에 쓰인 번역본과 같은 판)
 */
(function (root) {
  'use strict';

  // [영어(Bible Gateway 검색), 파일명, 한국어, 한국어 약어, 스페인어, 중국어(간체)]
  var BOOKS = [
    ['Genesis', 'Genesis', '창세기', '창', 'Génesis', '创世记'], ['Exodus', 'Exodus', '출애굽기', '출', 'Éxodo', '出埃及记'],
    ['Leviticus', 'Leviticus', '레위기', '레', 'Levítico', '利未记'], ['Numbers', 'Numbers', '민수기', '민', 'Números', '民数记'],
    ['Deuteronomy', 'Deuteronomy', '신명기', '신', 'Deuteronomio', '申命记'], ['Joshua', 'Joshua', '여호수아', '수', 'Josué', '约书亚记'],
    ['Judges', 'Judges', '사사기', '삿', 'Jueces', '士师记'], ['Ruth', 'Ruth', '룻기', '룻', 'Rut', '路得记'],
    ['1 Samuel', '1Samuel', '사무엘상', '삼상', '1 Samuel', '撒母耳记上'], ['2 Samuel', '2Samuel', '사무엘하', '삼하', '2 Samuel', '撒母耳记下'],
    ['1 Kings', '1Kings', '열왕기상', '왕상', '1 Reyes', '列王纪上'], ['2 Kings', '2Kings', '열왕기하', '왕하', '2 Reyes', '列王纪下'],
    ['1 Chronicles', '1Chronicles', '역대상', '대상', '1 Crónicas', '历代志上'], ['2 Chronicles', '2Chronicles', '역대하', '대하', '2 Crónicas', '历代志下'],
    ['Ezra', 'Ezra', '에스라', '스', 'Esdras', '以斯拉记'], ['Nehemiah', 'Nehemiah', '느헤미야', '느', 'Nehemías', '尼希米记'],
    ['Esther', 'Esther', '에스더', '에', 'Ester', '以斯帖记'], ['Job', 'Job', '욥기', '욥', 'Job', '约伯记'],
    ['Psalm', 'Psalms', '시편', '시', 'Salmos', '诗篇'], ['Proverbs', 'Proverbs', '잠언', '잠', 'Proverbios', '箴言'],
    ['Ecclesiastes', 'Ecclesiastes', '전도서', '전', 'Eclesiastés', '传道书'], ['Song of Solomon', 'SongofSolomon', '아가', '아', 'Cantares', '雅歌'],
    ['Isaiah', 'Isaiah', '이사야', '사', 'Isaías', '以赛亚书'], ['Jeremiah', 'Jeremiah', '예레미야', '렘', 'Jeremías', '耶利米书'],
    ['Lamentations', 'Lamentations', '예레미야애가', '애', 'Lamentaciones', '耶利米哀歌'], ['Ezekiel', 'Ezekiel', '에스겔', '겔', 'Ezequiel', '以西结书'],
    ['Daniel', 'Daniel', '다니엘', '단', 'Daniel', '但以理书'], ['Hosea', 'Hosea', '호세아', '호', 'Oseas', '何西阿书'],
    ['Joel', 'Joel', '요엘', '욜', 'Joel', '约珥书'], ['Amos', 'Amos', '아모스', '암', 'Amós', '阿摩司书'],
    ['Obadiah', 'Obadiah', '오바댜', '옵', 'Abdías', '俄巴底亚书'], ['Jonah', 'Jonah', '요나', '욘', 'Jonás', '约拿书'],
    ['Micah', 'Micah', '미가', '미', 'Miqueas', '弥迦书'], ['Nahum', 'Nahum', '나훔', '나', 'Nahúm', '那鸿书'],
    ['Habakkuk', 'Habakkuk', '하박국', '합', 'Habacuc', '哈巴谷书'], ['Zephaniah', 'Zephaniah', '스바냐', '습', 'Sofonías', '西番雅书'],
    ['Haggai', 'Haggai', '학개', '학', 'Hageo', '哈该书'], ['Zechariah', 'Zechariah', '스가랴', '슥', 'Zacarías', '撒迦利亚书'],
    ['Malachi', 'Malachi', '말라기', '말', 'Malaquías', '玛拉基书'], ['Matthew', 'Matthew', '마태복음', '마', 'Mateo', '马太福音'],
    ['Mark', 'Mark', '마가복음', '막', 'Marcos', '马可福音'], ['Luke', 'Luke', '누가복음', '눅', 'Lucas', '路加福音'],
    ['John', 'John', '요한복음', '요', 'Juan', '约翰福音'], ['Acts', 'Acts', '사도행전', '행', 'Hechos', '使徒行传'],
    ['Romans', 'Romans', '로마서', '롬', 'Romanos', '罗马书'], ['1 Corinthians', '1Corinthians', '고린도전서', '고전', '1 Corintios', '哥林多前书'],
    ['2 Corinthians', '2Corinthians', '고린도후서', '고후', '2 Corintios', '哥林多后书'], ['Galatians', 'Galatians', '갈라디아서', '갈', 'Gálatas', '加拉太书'],
    ['Ephesians', 'Ephesians', '에베소서', '엡', 'Efesios', '以弗所书'], ['Philippians', 'Philippians', '빌립보서', '빌', 'Filipenses', '腓立比书'],
    ['Colossians', 'Colossians', '골로새서', '골', 'Colosenses', '歌罗西书'], ['1 Thessalonians', '1Thessalonians', '데살로니가전서', '살전', '1 Tesalonicenses', '帖撒罗尼迦前书'],
    ['2 Thessalonians', '2Thessalonians', '데살로니가후서', '살후', '2 Tesalonicenses', '帖撒罗尼迦后书'], ['1 Timothy', '1Timothy', '디모데전서', '딤전', '1 Timoteo', '提摩太前书'],
    ['2 Timothy', '2Timothy', '디모데후서', '딤후', '2 Timoteo', '提摩太后书'], ['Titus', 'Titus', '디도서', '딛', 'Tito', '提多书'],
    ['Philemon', 'Philemon', '빌레몬서', '몬', 'Filemón', '腓利门书'], ['Hebrews', 'Hebrews', '히브리서', '히', 'Hebreos', '希伯来书'],
    ['James', 'James', '야고보서', '약', 'Santiago', '雅各书'], ['1 Peter', '1Peter', '베드로전서', '벧전', '1 Pedro', '彼得前书'],
    ['2 Peter', '2Peter', '베드로후서', '벧후', '2 Pedro', '彼得后书'], ['1 John', '1John', '요한일서', '요일', '1 Juan', '约翰一书'],
    ['2 John', '2John', '요한이서', '요이', '2 Juan', '约翰二书'], ['3 John', '3John', '요한삼서', '요삼', '3 Juan', '约翰三书'],
    ['Jude', 'Jude', '유다서', '유', 'Judas', '犹大书'], ['Revelation', 'Revelation', '요한계시록', '계', 'Apocalipsis', '启示录'],
  ];

  function key(s) {
    return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/^san\s+/, '').replace(/[\s.]/g, '').replace(/^i{1,3}(?=[a-z])/, function (m) { return String(m.length); });
  }
  var INDEX = {};
  BOOKS.forEach(function (b, i) {
    [b[0], b[1], b[2], b[3], b[4], b[5]].forEach(function (n) { INDEX[key(n)] = i; });
  });
  // 자주 쓰는 다른 이름들
  [['psalms', 18], ['ps', 18], ['psa', 18], ['salmo', 18], ['songofsongs', 21], ['song', 21], ['cantardeloscantares', 21],
   ['revelations', 65], ['apoc', 65], ['matt', 39], ['mt', 39], ['mk', 40], ['lk', 41], ['jn', 42], ['rom', 44],
   ['gen', 0], ['ex', 1], ['isa', 22], ['jer', 23], ['ezek', 25], ['dan', 26], ['phil', 49], ['heb', 57], ['rev', 65]]
    .forEach(function (p) { INDEX[p[0]] = p[1]; });

  /* "겔 34-35, 시 17, 빌 3" → [{book, c1, c2, v1, v2}] */
  function parse(str) {
    // '요한1서'처럼 숫자로 적은 책 이름도 읽는다
    str = String(str || '').replace(/요한\s*([123])\s*서/g, function (_, n) { return '요한' + '일이삼'[n - 1] + '서'; });
    var out = [];
    String(str || '').split(/[,;，\/]/).forEach(function (part) {
      part = part.trim();
      if (!part) return;
      var m = part.match(/^((?:[1-3]\s*)?[^\d]+?)\s*(\d{1,3})(?:\s*(?:장|편))?(?:\s*[:：]\s*(\d{1,3}))?(?:\s*(?:절)?\s*[-~–—]\s*(\d{1,3})(?:\s*[:：]\s*(\d{1,3}))?)?\s*(?:장|편|절)?$/);
      if (!m) {
        // "34-35"처럼 책 이름 없이 이어지는 경우: 앞 책을 이어 씀
        var n = part.match(/^(\d{1,3})(?:\s*[-~–]\s*(\d{1,3}))?$/);
        if (n && out.length) out.push({ book: out[out.length - 1].book, c1: +n[1], c2: +(n[2] || n[1]) });
        return;
      }
      var bi = INDEX[key(m[1])];
      if (bi == null) return;
      var c1 = +m[2], v1 = m[3] ? +m[3] : null, c2 = c1, v2 = null;
      if (m[4]) {
        if (m[5]) { c2 = +m[4]; v2 = +m[5]; }       // 3:16-4:2
        else if (v1) { v2 = +m[4]; }                // 3:16-18
        else { c2 = +m[4]; }                        // 34-35 (장)
      }
      out.push({ book: bi, c1: c1, c2: c2, v1: v1, v2: v2 });
    });
    return out;
  }

  function label(ref, lang) {
    var b = BOOKS[ref.book];
    var name = lang === 'ko' ? b[2] : lang === 'es' ? b[4] : lang === 'zh' ? b[5] : (b[0] === 'Psalm' ? 'Psalms' : b[0]);
    var r = ref.c1 + (ref.v1 ? ':' + ref.v1 : '') + (ref.v2 ? '-' + (ref.c2 !== ref.c1 ? ref.c2 + ':' : '') + ref.v2 : (ref.c2 !== ref.c1 ? '-' + ref.c2 : ''));
    return name + ' ' + r + (lang === 'ko' && !ref.v1 ? (b[0] === 'Psalm' ? '편' : '장') : '');
  }

  var VERSION = { en: 'NKJV', es: 'RVR1960' };
  function gatewayUrl(refs, lang) {
    var q = refs.map(function (r) {
      var b = BOOKS[r.book][0];
      return b + ' ' + r.c1 + (r.v1 ? ':' + r.v1 : '') + (r.v2 ? '-' + (r.c2 !== r.c1 ? r.c2 + ':' : '') + r.v2 : (r.c2 !== r.c1 ? '-' + r.c2 : ''));
    }).join('; ');
    return 'https://www.biblegateway.com/passage/?search=' + encodeURIComponent(q) + '&version=' + (VERSION[lang] || 'NKJV');
  }

  /* 매일 성경 앱 바로가기: 첫 장(절)으로 열림. 앱의 book은 0부터 시작하는 책 번호(이 표와 같은 순서) */
  var APP_URL = 'https://ilhwan-moon.github.io/bible/';
  // 중국어로 보면 본문도 중국어(和合本)로 열어 달라고 함께 보낸다
  // sameLang: 읽는 사람이 매일 성경에서 고른 번역 대신, 교회소식 언어의 번역으로 연다(그 화면에서만. 고른 번역은 바뀌지 않는다)
  var LANG_VERSION = { ko: 'krv', en: 'kjv', es: 'rvr', zh: 'cuv' };   // LA 암송 말씀과 같은 번역(샌프란시스코·코로나의 영어 주보는 다른 번역을 쓴다)
  function appUrl(refs, lang, sameLang) {
    var r = refs && refs[0], ver = sameLang || lang === 'zh' ? LANG_VERSION[lang] : '', vq = ver ? 'version=' + ver : '';
    if (!r || !(r.book >= 0 && r.book < BOOKS.length)) return APP_URL + (vq && '?' + vq);
    return APP_URL + '?book=' + r.book + '&chapter=' + r.c1 + (r.v1 ? '&verse=' + r.v1 : '') + (vq && '&' + vq);
  }

  /* 개역한글 본문 불러오기 */
  var cache = {};
  function loadBook(i) {
    var f = BOOKS[i][1];
    if (!cache[f]) {
      cache[f] = fetch('bible/krv/' + f + '.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
      cache[f].catch(function () { delete cache[f]; });
    }
    return cache[f];
  }
  /* → Promise<[{title, chapters:[{c, verses:[{n, t}]}]}]> */
  function loadKorean(refs) {
    return Promise.all(refs.map(function (r) {
      return loadBook(r.book).then(function (book) {
        var chs = [];
        for (var c = r.c1; c <= r.c2 && c <= book.length; c++) {
          var vs = book[c - 1] || [];
          var from = c === r.c1 && r.v1 ? r.v1 : 1;
          var to = c === r.c2 && r.v2 ? r.v2 : (r.v1 && !r.v2 && r.c1 === r.c2 ? r.v1 : vs.length);
          var list = [];
          for (var n = from; n <= Math.min(to, vs.length); n++) list.push({ n: n, t: vs[n - 1] });
          chs.push({ c: c, verses: list });
        }
        return { title: label(r, 'ko'), book: BOOKS[r.book][2], chapters: chs };
      });
    }));
  }

  var api = { parse: parse, label: label, gatewayUrl: gatewayUrl, appUrl: appUrl, loadKorean: loadKorean, VERSION: VERSION, BOOKS: BOOKS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BibleReader = api;
})(typeof window !== 'undefined' ? window : this);
