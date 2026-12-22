/**
 * LA 중앙교회 모바일 주보 — Google Apps Script 백엔드
 *
 * 하는 일
 *  1) 매주 토·일요일 (LA 시간) 매시간 구글 드라이브 주보 폴더를 확인합니다.
 *  2) 새로 올라온/수정된 주보 파일(PDF, 이미지, 구글문서, Word)의 글자를 읽어
 *     설교 제목·본문·찬양·암송·소식·일정·봉사·기도제목을 자동으로 찾아냅니다.
 *  3) 결과를 구글 시트(주차별 탭)에 정리합니다. → 사무실에서 틀린 부분만 고치면 됩니다.
 *  4) 웹앱(doGet)으로 JSON을 공개하여 모바일 주보 페이지가 읽어 갑니다.
 *
 * 처음 한 번: setup() 실행 → 권한 허용 → [배포 > 새 배포 > 웹 앱] (실행: 나, 액세스: 모든 사용자)
 */

// 교회별 설정. 같은 Code.gs를 교회마다 따로 배포하고, 그 교회는 setupChurch_<슬러그>()를 한 번 실행한다.
// (스크립트 속성 CHURCH 에 슬러그가 저장된다. 비어 있으면 LA 중앙교회 — 기존 배포는 그대로 동작)
const PROFILES = {
  lacc: {
    FOLDER_ID: '19HEEkhf4BLC8tjOvx7Lg3dJsVbKHyFn9', // 주보 폴더
    START_DATE: '2026-11-08',                       // 이 날짜(주일)부터 표시
    TIMEZONE: 'America/Los_Angeles',
    CHURCH_NAME: { ko: 'LA 중앙교회', en: 'LA Central Church', es: 'LA Central Church' },
    SHARE_FILES_PUBLICLY: true, // 원본 주보 파일을 "링크가 있는 모든 사용자 보기"로 공유 (원본 보기 버튼용)
    // 소식지 확인 시간 (LA 시간, 24시간제). 0=일 1=월 ... 6=토
    CHECK_SCHEDULE: [
      { day: 6, hours: [19, 20, 21, 23] }, // 토요일 저녁 7·8·9·11시
      { day: 0, hours: [9, 10] },          // 일요일 오전 9·10시
    ],
    CACHE_SECONDS: 120,
    LANGS: ['ko', 'en', 'es'],
    PARSER: 'lacc',
    SHEET_TITLE: 'LA중앙교회 모바일주보 데이터',
  },
  // 샌프란시스코 교회: 영·한 병기 PDF 1개(1쪽 소식지 + 2쪽 월간계획). 폴더는 교회 소식 드라이브(2026/2027 하위 폴더).
  sf: {
    FOLDER_ID: '1H22fiAu-sQQzBqGTCT3hVuYapuKMUJPK',
    START_DATE: '2026-12-13',
    TIMEZONE: 'America/Los_Angeles',
    CHURCH_NAME: { ko: '샌프란시스코 교회', en: 'San Francisco Church' },
    SHARE_FILES_PUBLICLY: false, // 폴더 주인이 교회 계정이라 공유 설정은 건드리지 않는다(이미 링크 공유된 폴더)
    CHECK_SCHEDULE: [
      { day: 6, hours: [12, 16, 19, 21, 23] },
      { day: 0, hours: [7, 9, 11, 14] },
      { day: 3, hours: [12] },
    ],
    CACHE_SECONDS: 120,
    LANGS: ['ko', 'en'],
    PARSER: 'sf',
    SHEET_TITLE: '샌프란시스코교회 교회소식 데이터',
  },
};
const CHURCH_SLUG = (function () {
  try { const v = PropertiesService.getScriptProperties().getProperty('CHURCH'); return PROFILES[v] ? v : 'lacc'; } catch (e) { return 'lacc'; }
})();
const CONFIG = PROFILES[CHURCH_SLUG];

const LANGS = CONFIG.LANGS;
const LANG_COL = { ko: 3, en: 4, es: 5 }; // 시트 열: C=한국어, D=English, E=Español

// 시트 행 구성 (key, 사무실용 설명)
const FIELDS = [
  ['sermonTitle', '설교 제목'],
  ['scripture', '성경 본문 (예: 요한복음 3:16-18)'],
  ['scriptureText', '본문 말씀 (선택)'],
  ['preacher', '설교자'],
  ['hymns', '찬양/찬송 — 한 줄에 하나'],
  ['memoryVerseRef', '암송 구절 (장:절)'],
  ['memoryVerseText', '암송 말씀 내용'],
  ['announcements', '교회 소식 — 한 줄에 하나'],
  ['schedule', '일정 — "날짜 | 내용" 한 줄에 하나'],
  ['volunteers', '봉사 — "역할 | 이름" 한 줄에 하나'],
  ['prayer', '기도 제목 — 한 줄에 하나'],
  ['worshipOrder', '예배 순서 — "순서 | 내용 | 담당" 한 줄에 하나'],
  ['fileUrl', '원본 파일 링크 (자동)'],
  ['fileName', '원본 파일 이름 (자동)'],
  ['locked', '잠금 — Y 입력 시 자동 덮어쓰기 안 함'],
  ['raw', '주보 전체 글 (자동 추출)'],
];
// 샌프란시스코 양식에만 있는 칸(주간·월간 계획, 헌금, 지난주·다음주 암송, 다음주 봉사)
if (CONFIG.PARSER === 'sf') {
  FIELDS.splice(FIELDS.length - 4, 0,
    ['memoryLastRef', '지난주 암송 구절'], ['memoryLastText', '지난주 암송 말씀'],
    ['memoryNextRef', '다음주 암송 구절'], ['memoryNextText', '다음주 암송 말씀'],
    ['volunteersNext', '다음주 봉사 — "역할 | 이름" 한 줄에 하나'],
    ['weekPlan', '주간 계획 — "요일/날짜 | 내용" 한 줄에 하나'],
    ['monthPlan', '월간 계획 — "날짜 | 내용" 한 줄에 하나'],
    ['offering', '헌금 안내 — 한 줄에 하나'],
    ['offeringQr', '헌금 QR 이미지 주소 (https, 선택)']);
}
const LIST_FIELDS = ['hymns', 'announcements', 'schedule', 'volunteers', 'prayer', 'worshipOrder', 'volunteersNext', 'weekPlan', 'monthPlan', 'offering'];

/* ======================================================================
 * 설치 / 트리거
 * ==================================================================== */

function setup() {
  getSpreadsheet_(); // 데이터 시트 생성
  installTriggers();
  const result = checkForUpdates(true);
  Logger.log('설치 완료. 데이터 시트: ' + getSpreadsheet_().getUrl());
  Logger.log(JSON.stringify(result, null, 2));
}

/** 샌프란시스코 교회용 배포에서 처음 한 번 실행: 교회를 sf로 정하고 setup까지 진행 */
function setupChurch_sf() { setupChurch_('sf'); }
function setupChurch_(slug) {
  if (!PROFILES[slug]) throw new Error('알 수 없는 교회: ' + slug);
  PropertiesService.getScriptProperties().setProperty('CHURCH', slug);
  // 이번 실행은 이미 LA 설정으로 읽혔으므로, 다음 실행부터 적용되도록 안내한다.
  if (CHURCH_SLUG !== slug) { Logger.log('교회를 ' + slug + '(으)로 정했습니다. 이제 setup을 한 번 실행하세요.'); return; }
  setup();
}

/**
 * 확인 예약 설치: CHECK_SCHEDULE의 요일·시각마다 매주 한 번씩 실행되는 트리거를 만듭니다.
 * (예전의 '매시간' 트리거는 지웁니다. 시간을 바꾼 뒤에는 이 함수를 한 번 실행하세요.)
 * 구글 정책상 실제 실행은 지정 시각부터 15분 안에 시작됩니다.
 */
function installTriggers() {
  ScriptApp.getProjectTriggers().forEach(t => {
    if (t.getHandlerFunction() === 'scheduledCheck') ScriptApp.deleteTrigger(t);
  });
  const WD = [ScriptApp.WeekDay.SUNDAY, ScriptApp.WeekDay.MONDAY, ScriptApp.WeekDay.TUESDAY, ScriptApp.WeekDay.WEDNESDAY,
              ScriptApp.WeekDay.THURSDAY, ScriptApp.WeekDay.FRIDAY, ScriptApp.WeekDay.SATURDAY];
  const made = [];
  CONFIG.CHECK_SCHEDULE.forEach(s => s.hours.forEach(h => {
    ScriptApp.newTrigger('scheduledCheck').timeBased().onWeekDay(WD[s.day]).atHour(h).nearMinute(0)
      .inTimezone(CONFIG.TIMEZONE).create();
    made.push(['일', '월', '화', '수', '목', '금', '토'][s.day] + ' ' + h + ':00');
  }));
  Logger.log('확인 예약 ' + made.length + '개 설치 (LA 시간): ' + made.join(', '));
}

/** 예약된 시각에 실행. 혹시 예전 '매시간' 트리거가 남아 있어도 지정된 요일·시각에만 확인합니다. */
function scheduledCheck() {
  const now = new Date();
  const day = Number(Utilities.formatDate(now, CONFIG.TIMEZONE, 'u')) % 7; // 1=월..7=일 → 0=일
  const hour = Number(Utilities.formatDate(now, CONFIG.TIMEZONE, 'H'));
  const ok = CONFIG.CHECK_SCHEDULE.some(s => s.day === day && s.hours.indexOf(hour) !== -1);
  if (!ok) return;
  checkForUpdates(false);
}

/** 지금 바로 확인 (수동 실행용) */
function checkNow() { return checkForUpdates(false); }

/** 전체 다시 읽기 (잠금되지 않은 칸은 다시 채워짐) */
function reprocessAll() { return checkForUpdates(true); }

/* ======================================================================
 * 폴더 확인 → 추출 → 시트 기록
 * ==================================================================== */

function checkForUpdates(force) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) return { skipped: 'busy' };
  const props = PropertiesService.getScriptProperties();
  const report = { processed: [], skipped: 0, errors: [] };
  try {
    const files = listFilesRecursive_(DriveApp.getFolderById(CONFIG.FOLDER_ID), '');
    files.forEach(item => {
      const f = item.file;
      const key = 'f_' + f.getId();
      const stamp = f.getLastUpdated().toISOString();
      if (!force && props.getProperty(key) === stamp) { report.skipped++; return; }
      try {
        const week = detectWeek_(f.getName() + ' ' + item.path, f.getDateCreated());
        if (!week || week < CONFIG.START_DATE) { props.setProperty(key, stamp); report.skipped++; return; }
        const hintLang = CONFIG.PARSER === 'sf' ? '' : detectLangFromName_(f.getName() + ' ' + item.path);
        const text = extractText_(f, hintLang);
        if (!text || text.trim().length < 10) { report.errors.push(f.getName() + ': 글자를 읽지 못함'); return; }
        if (CONFIG.SHARE_FILES_PUBLICLY) {
          try { f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) { /* 도메인 정책상 불가할 수 있음 */ }
        }
        // 영·한 병기 소식지(샌프란시스코)는 한 파일에서 두 언어 칸을 함께 채운다.
        const byLang = {};
        if (CONFIG.PARSER === 'sf') {
          const both = parseSF(text);
          CONFIG.LANGS.forEach(l => { byLang[l] = both[l]; });
        } else {
          const lang = hintLang || detectLangFromText_(text);
          byLang[lang] = parseBulletin(text, lang);
        }
        Object.keys(byLang).forEach(lang => {
          const parsed = byLang[lang];
          parsed.fileUrl = 'https://drive.google.com/file/d/' + f.getId() + '/view';
          parsed.fileName = f.getName();
          writeWeek_(week, lang, parsed);
        });
        props.setProperty(key, stamp);
        report.processed.push({ file: f.getName(), week: week, lang: Object.keys(byLang).join('+') });
      } catch (e) {
        report.errors.push(f.getName() + ': ' + e.message);
      }
    });
    if (report.processed.length) {
      props.setProperty('lastUpdated', new Date().toISOString());
      CacheService.getScriptCache().removeAll(['weeks', 'latest']);
    }
    props.setProperty('lastChecked', new Date().toISOString());
  } finally {
    lock.releaseLock();
  }
  return report;
}

function listFilesRecursive_(folder, path) {
  const out = [];
  const it = folder.getFiles();
  while (it.hasNext()) {
    const f = it.next();
    const mt = f.getMimeType();
    if (/pdf|image\/|google-apps\.document|wordprocessingml|msword|google-apps\.presentation|text\/plain/.test(mt)) {
      out.push({ file: f, path: path });
    }
  }
  const sub = folder.getFolders();
  while (sub.hasNext()) {
    const s = sub.next();
    Array.prototype.push.apply(out, listFilesRecursive_(s, path + ' ' + s.getName()));
  }
  return out;
}

function extractText_(file, hintLang) {
  const mt = file.getMimeType();
  if (mt === MimeType.GOOGLE_DOCS) return DocumentApp.openById(file.getId()).getBody().getText();
  if (mt === MimeType.GOOGLE_SLIDES) return slidesText_(file.getId());
  if (mt === MimeType.PLAIN_TEXT) return file.getBlob().getDataAsString('UTF-8');
  // PDF · 이미지 · Word → 구글 문서로 임시 변환(OCR) 후 글자 추출
  const copy = Drive.Files.copy(
    { name: '__tmp_ocr_' + file.getName(), mimeType: MimeType.GOOGLE_DOCS },
    file.getId(),
    { ocrLanguage: hintLang || 'ko' }
  );
  try {
    return DocumentApp.openById(copy.id).getBody().getText();
  } finally {
    try { DriveApp.getFileById(copy.id).setTrashed(true); } catch (e) {}
  }
}

function slidesText_(id) {
  const lines = [];
  SlidesApp.openById(id).getSlides().forEach(slide => {
    slide.getShapes().forEach(sh => {
      try { lines.push(sh.getText().asString()); } catch (e) {}
    });
    slide.getTables().forEach(tb => {
      for (let r = 0; r < tb.getNumRows(); r++) {
        const cells = [];
        for (let c = 0; c < tb.getNumColumns(); c++) {
          try { cells.push(tb.getCell(r, c).getText().asString().trim()); } catch (e) {}
        }
        lines.push(cells.join(' | '));
      }
    });
  });
  return lines.join('\n');
}

/* ======================================================================
 * 시트
 * ==================================================================== */

// 시트를 못 열었다고 새로 만들면 안 된다: 빈 시트로 연결이 바뀌어 소식지가 모두 사라져 보인다(2026-12-21 LA).
// 새 시트는 연결된 시트가 한 번도 없을 때만 만든다.
function getSpreadsheet_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('sheetId');
  if (id) {
    let last;
    for (let i = 0; i < 3; i++) {
      if (i) Utilities.sleep(1000 * i);
      try { return SpreadsheetApp.openById(id); } catch (e) { last = e; }
    }
    throw new Error('데이터 시트를 열지 못했습니다(' + id + '). 시트를 정말 새로 만들려면 스크립트 속성 sheetId를 지우고 setup을 실행하세요. ' + (last && last.message || ''));
  }
  const ss = SpreadsheetApp.create(CONFIG.SHEET_TITLE);
  const guide = ss.getSheets()[0];
  guide.setName('사용법');
  guide.getRange(1, 1, 8, 1).setValues([
    ['■ 모바일 주보 데이터 시트'],
    ['주차마다 탭(예: 2026-11-08)이 자동으로 생깁니다.'],
    [CONFIG.LANGS.length === 2 ? 'C열=한국어, D열=English 내용이 모바일 소식지에 그대로 표시됩니다.' : 'C열=한국어, D열=English, E열=Español 내용이 모바일 주보에 그대로 표시됩니다.'],
    ['자동 추출이 틀린 곳은 이 칸에서 바로 고치세요. 약 2분 안에 반영됩니다.'],
    ['고친 뒤 원본 파일이 다시 올라와도 덮어쓰지 않으려면 "잠금" 행에 Y 를 입력하세요.'],
    ['여러 항목은 한 줄에 하나씩 (칸 안에서 줄바꿈: Ctrl+Enter / ⌘+Enter).'],
    ['일정은 "11/15(일) | 추수감사주일", 봉사는 "안내 | 김OO, 이OO" 처럼 | 로 구분합니다.'],
    ['탭을 삭제하면 그 주는 표시되지 않습니다.'],
  ]);
  guide.setColumnWidth(1, 700);
  guide.getRange(1, 1).setFontWeight('bold').setFontSize(14);
  props.setProperty('sheetId', ss.getId());
  try { DriveApp.getFileById(ss.getId()).moveTo(DriveApp.getFolderById(CONFIG.FOLDER_ID)); } catch (e) {}
  return ss;
}

function getWeekSheet_(week) {
  const ss = getSpreadsheet_();
  let sh = ss.getSheetByName(week);
  if (!sh) {
    sh = ss.insertSheet(week);
    const rows = [['key', '항목', '한국어', 'English', 'Español']]
      .concat(FIELDS.map(f => [f[0], f[1], '', '', '']));
    sh.getRange(1, 1, rows.length, 5).setValues(rows);
    sh.getRange(1, 1, 1, 5).setFontWeight('bold').setBackground('#e8eef7');
    sh.hideColumns(1);
    sh.setColumnWidth(2, 210);
    [3, 4, 5].forEach(c => sh.setColumnWidth(c, 380));
    sh.getRange(2, 3, FIELDS.length, 3).setWrap(true).setVerticalAlignment('top');
    sh.setFrozenRows(1);
    // 최신 주가 앞으로 오도록 정렬
    const tabs = ss.getSheets().filter(s => /^\d{4}-\d{2}-\d{2}$/.test(s.getName()));
    const pos = tabs.map(s => s.getName()).sort().reverse().indexOf(week);
    ss.setActiveSheet(sh);
    ss.moveActiveSheet(2 + Math.max(0, pos));
  }
  return sh;
}

function writeWeek_(week, lang, parsed) {
  const sh = getWeekSheet_(week);
  const col = LANG_COL[lang] || LANG_COL.ko;
  const data = sh.getRange(1, 1, sh.getLastRow(), 5).getValues();
  const rowOf = {};
  data.forEach((r, i) => { rowOf[r[0]] = i + 1; });
  const locked = String(data[rowOf.locked - 1][col - 1]).trim().toUpperCase() === 'Y';
  FIELDS.forEach(f => {
    const k = f[0];
    if (k === 'locked') return;
    if (locked && k !== 'raw' && k !== 'fileUrl' && k !== 'fileName') return;
    if (!rowOf[k]) return; // 예전에 만든 탭에 없는 칸
    let v = parsed[k];
    // 샌프란시스코 표 칸은 좌표 분석(doPost)이 채운다: 문장 분석 값이 비었거나 표 값이 이미 왔으면 그대로 둔다
    if (CONFIG.PARSER === 'sf' && LAYOUT_FIELDS.indexOf(k) !== -1) {
      if (!v || !v.length) return;
      const lp = PropertiesService.getScriptProperties().getProperty('lay_' + week + '_' + lang + '_' + k);
      if (lp) return;
    }
    if (Array.isArray(v)) v = v.join('\n');
    v = String(v == null ? '' : v);
    if (v.length > 45000) v = v.slice(0, 45000);
    sh.getRange(rowOf[k], col).setValue(v);
  });
}

/* ======================================================================
 * 웹앱 (JSON 공개)
 *   ?            → 최신 주보 + 주차 목록
 *   ?week=YYYY-MM-DD → 해당 주
 *   ?live=교회슬러그 → 현재 방송 확인 (조회수·주보와 분리)
 * ==================================================================== */

// 주보·조회수와 분리한다. 요청에서 채널이나 영상 ID를 받지 않는다.
// scripts/fetch_videos.py의 공식 채널만 허용. 새 교회는 별도 등록 전까지 비활성.
const LIVE_CHANNELS = {
  lacc: 'UC3g04WOzL8r_g45tASh3xFw',
  sf: 'UC20Oc6YQ0tNgH0uxNyBi1vQ',
  corona: 'UCTd213XEf0s-cL6CpZXDoAQ'
};

function youtubeItems_(path, key) {
  const res = UrlFetchApp.fetch('https://www.googleapis.com/youtube/v3/' + path, {
    headers: { 'X-Goog-Api-Key': key }, followRedirects: false, muteHttpExceptions: true
  });
  if (res.getResponseCode() !== 200) throw new Error('YouTube unavailable');
  const items = JSON.parse(res.getContentText()).items;
  if (!Array.isArray(items)) throw new Error('Invalid YouTube response');
  return items;
}

function liveCandidates_(channel, key, cache) {
  // 검색은 프로젝트당 기본 하루 100회. 빈 결과도 저장하고 최근 업로드는 따로 자주 확인한다.
  const searchKey = 'search:' + channel;
  let found = cache.get(searchKey);
  if (!found) {
    found = '[]';
    cache.put(searchKey, found, 3600);
    try {
      const matches = youtubeItems_('search?part=snippet&type=video&eventType=live&channelId=' + channel, key);
      found = JSON.stringify(matches.filter(m => m.snippet.channelId === channel).map(m => m.id.videoId));
      cache.put(searchKey, found, 3600);
    } catch (_) { /* 검색 한도 초과 시에도 업로드 목록의 후보를 검증한다. */ }
  }
  const ids = JSON.parse(found);
  try {
    const listKey = 'uploads:' + channel;
    let playlist = cache.get(listKey);
    if (!playlist) {
      const channels = youtubeItems_('channels?part=contentDetails&id=' + channel, key);
      const mine = channels.find(c => c.id === channel);
      playlist = mine.contentDetails.relatedPlaylists.uploads;
      if (!/^[\w-]+$/.test(playlist)) throw new Error('Invalid playlist');
      cache.put(listKey, playlist, 21600);
    }
    const recent = youtubeItems_('playlistItems?part=contentDetails&maxResults=10&playlistId=' + playlist, key);
    recent.forEach(v => ids.push(v.contentDetails.videoId));
  } catch (_) { /* 검색으로 얻은 후보만 검증 */ }
  return [...new Set(ids.filter(id => typeof id === 'string' && /^[\w-]{11}$/.test(id)))];
}

function liveStatus_(requested) {
  const off = { live: false };
  try {
    const props = PropertiesService.getScriptProperties();
    const slug = props.getProperty('CHURCH') || 'lacc';
    if (requested !== slug || !Object.prototype.hasOwnProperty.call(LIVE_CHANNELS, slug)) return off;
    const key = props.getProperty('YOUTUBE_API_KEY');
    if (!key) return off;
    const channel = LIVE_CHANNELS[slug];
    const cache = CacheService.getScriptCache();
    const statusKey = 'live:' + channel;
    const cached = cache.get(statusKey);
    if (cached) return JSON.parse(cached);
    // 동시 방문의 중복 조회 방지. 외부 호출 중에는 주보 쓰기 잠금을 점유하지 않는다.
    const lock = LockService.getScriptLock();
    const pending = { checking: true, church: slug, channelId: channel };
    if (!lock.tryLock(300)) return pending;
    try {
      const previous = cache.get(statusKey);
      if (previous) return JSON.parse(previous);
      cache.put(statusKey, JSON.stringify(pending), 15);
    } finally { lock.releaseLock(); }

    const idKey = 'broadcast:' + channel;
    const known = cache.get(idKey);
    const ids = known ? [known] : liveCandidates_(channel, key, cache);
    const checkedAt = Date.now();
    const videos = ids.length ? youtubeItems_('videos?part=snippet,status,liveStreamingDetails&id=' + ids.join(','), key) : [];
    const active = videos.filter(v => {
      const details = v.liveStreamingDetails;
      return ids.includes(v.id) && v.snippet.channelId === channel && v.snippet.liveBroadcastContent === 'live'
        && v.status.privacyStatus === 'public' && v.status.embeddable === true
        && details && Date.parse(details.actualStartTime) <= checkedAt && !details.actualEndTime;
    });
    const result = active.length === 1
      ? { live: true, church: slug, channelId: channel, videoId: active[0].id, checkedAt } : off;
    if (result.live) cache.put(idKey, result.videoId, 300);
    else cache.remove(idKey);
    cache.put(statusKey, JSON.stringify(result), result.live ? 20 : 90);
    return result;
  } catch (_) { return off; } // 예외·외부 응답·설정값은 공개하거나 기록하지 않는다.
}

function doGet(e) {
  if (e && e.parameter && e.parameter.live) {
    return ContentService.createTextOutput(JSON.stringify(liveStatus_(e.parameter.live)))
      .setMimeType(ContentService.MimeType.JSON);
  }
  const week = (e && e.parameter && e.parameter.week) || '';
  const cache = CacheService.getScriptCache();
  const ck = week ? 'w_' + week : 'latest';
  let body = cache.get(ck);
  if (!body) {
    body = JSON.stringify(buildResponse_(week));
    if (body.length < 95000) cache.put(ck, body, CONFIG.CACHE_SECONDS);
  }
  body = withViews_(body, e && e.parameter);
  const cb = e && e.parameter && e.parameter.callback;
  if (cb && /^[\w$.]+$/.test(cb)) {
    return ContentService.createTextOutput(cb + '(' + body + ')').setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(body).setMimeType(ContentService.MimeType.JSON);
}

/* 표 칸(주간계획·월간계획·봉사표) 받기 — 샌프란시스코만.
 * PDF 글자 좌표로 표를 읽는 일은 GitHub Actions(scripts/sf_layout_sync.py, 무료)가 하고 결과를 여기로 보낸다.
 * 비밀값 없이 받기 때문에, 보낸 글의 모든 낱말이 그 주 소식지 원문(raw)에 실제로 있는지 확인한 뒤에만 쓴다.
 * 사무실이 고친 칸(자동으로 쓴 값과 다른 칸)과 잠금(Y)된 주는 건드리지 않는다. */
const LAYOUT_FIELDS = ['weekPlan', 'monthPlan', 'volunteers', 'volunteersNext'];

function doPost(e) {
  let res;
  try { res = receiveLayout_(JSON.parse((e && e.postData && e.postData.contents) || '{}')); }
  catch (err) { res = { ok: false, error: String(err && err.message || err) }; }
  return ContentService.createTextOutput(JSON.stringify(res)).setMimeType(ContentService.MimeType.JSON);
}

// 낱말 비교용: 방향 제어 문자·공백·따옴표 차이를 없앤다
function layoutNorm_(s) {
  return String(s || '').replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, '').replace(/[’'`]/g, '').replace(/\s+/g, '').toLowerCase();
}

// 값의 낱말이 모두 원문에 있는가(날짜·요일·구분 기호는 형식이라 제외)
function layoutTokensOk_(value, rawNorm) {
  const tokens = String(value).split(/[\s|,]+/).filter(Boolean)
    .filter(t => !/^\d{1,2}\/\d{1,2}(\([일월화수목금토]\))?$/.test(t) && !/^(Sun|Mon|Tue|Wed|Thu|Fri|Sat)$/.test(t) && !/^[-\/&·]$/.test(t));
  return tokens.every(t => rawNorm.indexOf(layoutNorm_(t)) !== -1);
}

function receiveLayout_(body) {
  if (CONFIG.PARSER !== 'sf') return { ok: false, error: 'not enabled' };
  const week = String(body.week || '');
  const fileId = String(body.fileId || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(week) || !/^[\w-]{10,}$/.test(fileId)) return { ok: false, error: 'bad request' };
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { ok: false, error: 'busy' };
  try {
    const sh = getSpreadsheet_().getSheetByName(week);
    if (!sh) return { ok: false, error: 'no week' };
    const data = sh.getRange(1, 1, sh.getLastRow(), 5).getValues();
    const rowOf = {};
    data.forEach((r, i) => { rowOf[r[0]] = i + 1; });
    const cell = (k, l) => (rowOf[k] ? String(data[rowOf[k] - 1][LANG_COL[l] - 1] || '') : '');
    if (cell('fileUrl', 'ko').indexOf(fileId) === -1 && cell('fileUrl', 'en').indexOf(fileId) === -1) return { ok: false, error: 'file mismatch' };
    const rawNorm = layoutNorm_(cell('raw', 'ko') + ' ' + cell('raw', 'en'));
    const props = PropertiesService.getScriptProperties();
    const written = [], skipped = [];
    CONFIG.LANGS.forEach(l => {
      if (String(cell('locked', l)).trim().toUpperCase() === 'Y') { skipped.push(l + ':locked'); return; }
      const src = (body.data && body.data[l]) || {};
      LAYOUT_FIELDS.forEach(k => {
        if (!rowOf[k] || !Array.isArray(src[k])) return;
        const lines = src[k].map(v => String(v).trim()).filter(Boolean).slice(0, 60);
        if (!lines.length) return;
        if (!lines.every(v => v.length <= 300 && layoutTokensOk_(v, rawNorm))) { skipped.push(l + '.' + k + ':not in bulletin'); return; }
        const value = lines.join('\n');
        const cur = cell(k, l);
        const pk = 'lay_' + week + '_' + l + '_' + k;
        const prev = props.getProperty(pk);
        // 비어 있거나, 지난번 자동 값 그대로이거나, 문장 분석기가 넣은 주간 일정(weekPlan)이면 바꾼다
        const auto = !cur.trim() || cur === prev || (k === 'weekPlan' && cur === cell('schedule', l));
        if (!auto) { skipped.push(l + '.' + k + ':edited'); return; }
        if (cur !== value) sh.getRange(rowOf[k], LANG_COL[l]).setValue(value);
        props.setProperty(pk, value);
        written.push(l + '.' + k);
      });
    });
    if (written.length) CacheService.getScriptCache().removeAll(['latest', 'w_' + week]);
    return { ok: true, written: written, skipped: skipped };
  } finally {
    lock.releaseLock();
  }
}

/* 주일 소식 방문자 수 (그 주 소식지만). 페이지가 hit=1 을 보낼 때만 셉니다.
 * seen = 이 기기에서 이미 센 주 목록 → 같은 기기는 한 주에 한 번만. 이름·IP 같은 개인 정보는 저장하지 않습니다. */
function withViews_(body, p) {
  try {
    const target = (JSON.parse(body).bulletin || {}).date;
    if (!target || !/^\d{4}-\d{2}-\d{2}$/.test(target)) return body;
    const props = PropertiesService.getScriptProperties(), key = 'views_' + target;
    let n = Number(props.getProperty(key) || 0);
    const seen = String((p && p.seen) || '').split(',');
    if (p && p.hit === '1' && seen.indexOf(target) === -1) {
      const lock = LockService.getScriptLock();
      if (lock.tryLock(3000)) {
        try { n = Number(props.getProperty(key) || 0) + 1; props.setProperty(key, String(n)); } finally { lock.releaseLock(); }
      }
    }
    return '{"views":' + n + ',' + body.slice(1);
  } catch (err) { return body; }
}

function buildResponse_(week) {
  const ss = getSpreadsheet_();
  const weeks = ss.getSheets().map(s => s.getName())
    .filter(n => /^\d{4}-\d{2}-\d{2}$/.test(n) && n >= CONFIG.START_DATE)
    .sort().reverse();
  const props = PropertiesService.getScriptProperties();
  const target = week && weeks.indexOf(week) !== -1 ? week : weeks[0];
  return {
    church: CONFIG.CHURCH_NAME,
    weeks: weeks,
    lastUpdated: props.getProperty('lastUpdated'),
    lastChecked: props.getProperty('lastChecked'),
    bulletin: target ? readWeek_(ss.getSheetByName(target), target) : null,
  };
}

function readWeek_(sh, week) {
  const data = sh.getRange(1, 1, sh.getLastRow(), 5).getDisplayValues();
  const out = { date: week };
  LANGS.forEach(lang => {
    const col = LANG_COL[lang] - 1;
    const obj = {};
    let filled = false;
    data.slice(1).forEach(r => {
      const k = r[0];
      if (!k || k === 'locked') return;
      const v = String(r[col] || '').trim();
      if (v && k !== 'fileUrl' && k !== 'fileName' && k !== 'raw') filled = true;
      obj[k] = LIST_FIELDS.indexOf(k) !== -1 ? v.split(/\n+/).map(s => s.trim()).filter(Boolean) : v;
    });
    out[lang] = (filled || obj.raw) ? obj : null;
  });
  return out;
}

/* ======================================================================
 * 날짜 / 언어 감지
 * ==================================================================== */

function detectWeek_(name, created) {
  const s = String(name);
  let m, y, mo, d;
  if ((m = s.match(/(20\d{2})[.\-_\/\s년]*(\d{1,2})[.\-_\/\s월]*(\d{1,2})/))) { y = +m[1]; mo = +m[2]; d = +m[3]; }
  else if ((m = s.match(/(\d{1,2})[.\-_\/](\d{1,2})[.\-_\/](20\d{2}|\d{2})(?!\d)/))) { mo = +m[1]; d = +m[2]; y = +m[3] < 100 ? 2000 + +m[3] : +m[3]; }
  else if ((m = s.match(/(?:^|\D)(\d{2})(\d{2})(\d{2})(?!\d)/))) { y = 2000 + +m[1]; mo = +m[2]; d = +m[3]; }
  else if ((m = s.match(/(\d{1,2})\s*월\s*(\d{1,2})\s*일/))) { mo = +m[1]; d = +m[2]; }
  if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) {
    if (!y) {
      const now = new Date();
      y = now.getFullYear();
      if (mo === 1 && now.getMonth() === 11) y++;
    }
    return nextSunday_(new Date(Date.UTC(y, mo - 1, d)));
  }
  // 파일 이름에 날짜가 없으면: 만든 날짜(LA) 기준 다가오는 주일
  const local = Utilities.formatDate(created, CONFIG.TIMEZONE, 'yyyy-MM-dd').split('-').map(Number);
  return nextSunday_(new Date(Date.UTC(local[0], local[1] - 1, local[2])));
}

function nextSunday_(utcDate) {
  const add = (7 - utcDate.getUTCDay()) % 7;
  const t = new Date(utcDate.getTime() + add * 86400000);
  return t.toISOString().slice(0, 10);
}

function detectLangFromName_(name) {
  const s = ' ' + String(name).toLowerCase().replace(/[_\-.()\[\]]/g, ' ') + ' ';
  if (/(spanish|español|espanol|spa|esp|스페인|스페니쉬|스패니쉬|서반아| es )/.test(s)) return 'es';
  if (/(english|eng|영어|영문| en )/.test(s)) return 'en';
  if (/(korean|kor|한국어|한글|국문| ko | kr )/.test(s)) return 'ko';
  return '';
}

function detectLangFromText_(text) {
  const hangul = (text.match(/[가-힣]/g) || []).length;
  const latin = (text.match(/[a-zA-Z]/g) || []).length;
  if (hangul > latin * 0.3) return 'ko';
  const t = ' ' + text.toLowerCase() + ' ';
  const es = (t.match(/ (el|la|los|las|de|del|y|para|iglesia|domingo|señor|dios) /g) || []).length + (t.match(/[ñáéíóú¿¡]/g) || []).length;
  const en = (t.match(/ (the|and|of|for|church|sunday|lord|god|with|will) /g) || []).length;
  return es > en ? 'es' : 'en';
}

/* ======================================================================
 * 주보 글 분석 (언어 공통)
 * ==================================================================== */

const SECTION_KEYS = [
  ['memoryVerse', ['성구암송', '금주의 암송', '이번주 암송', '이번 주 암송', '암송 말씀', '암송구절', '암송', 'memory verse', 'verse of the week', 'scripture memory', 'memorize', 'versículo para memorizar', 'versiculo para memorizar', 'versículo de memoria', 'versículo de la semana', 'texto para memorizar', 'memorizar']],
  ['worshipOrder', ['예배순서', '예배 순서', '주일예배', '주일 예배', 'order of worship', 'order of service', 'worship order', 'worship service', 'orden del culto', 'orden de culto', 'orden de servicio', 'orden del servicio']],
  ['prayer', ['기도제목', '기도 제목', '중보기도', '함께 기도', 'prayer requests', 'prayer request', 'prayer list', 'pray for', 'peticiones de oración', 'peticiones de oracion', 'motivos de oración', 'motivos de oracion', 'oremos por']],
  ['volunteers', ['봉사자', '봉사 안내', '봉사안내', '이번주 봉사', '금주 봉사', '봉사', '섬기는 이', '섬기는 분', '섬김이', 'volunteers', 'volunteer', 'serving team', 'serving this week', 'ministry team', 'voluntarios', 'servidores', 'equipo de servicio']],
  ['schedule', ['교회 일정', '교회일정', '이번주 일정', '이번 주 일정', '금주 일정', '행사 일정', '일정', 'upcoming events', 'schedule', 'calendar', 'this week', 'events', 'calendario', 'próximos eventos', 'proximos eventos', 'eventos', 'horario', 'agenda']],
  ['announcements', ['교회소식', '교회 소식', '광고', '알림', '소식', 'announcements', 'announcement', 'church news', 'news', 'anuncios', 'avisos', 'noticias']],
  ['scripture', ['성경봉독', '성경 봉독', '성경말씀', '본문', 'scripture reading', 'scripture', 'bible reading', 'lectura bíblica', 'lectura biblica', 'texto bíblico', 'texto biblico', 'lectura']],
  ['sermon', ['설교', '말씀', 'sermon', 'message', 'sermón', 'predicación', 'predicacion', 'mensaje']],
  ['hymns', ['찬송', '찬양', 'hymns', 'hymn', 'songs', 'praise', 'himnos', 'himno', 'alabanzas', 'alabanza', 'cantos']],
];

const BOOKS_KO = '창세기|출애굽기|레위기|민수기|신명기|여호수아|사사기|룻기|사무엘상|사무엘하|열왕기상|열왕기하|역대상|역대하|에스라|느헤미야|에스더|욥기|시편|잠언|전도서|아가|이사야|예레미야애가|예레미야|에스겔|다니엘|호세아|요엘|아모스|오바댜|요나|미가|나훔|하박국|스바냐|학개|스가랴|말라기|마태복음|마가복음|누가복음|요한복음|사도행전|로마서|고린도전서|고린도후서|갈라디아서|에베소서|빌립보서|골로새서|데살로니가전서|데살로니가후서|디모데전서|디모데후서|디도서|빌레몬서|히브리서|야고보서|베드로전서|베드로후서|요한일서|요한이서|요한삼서|유다서|요한계시록';
const BOOKS_EN = 'Genesis|Exodus|Leviticus|Numbers|Deuteronomy|Joshua|Judges|Ruth|Samuel|Kings|Chronicles|Ezra|Nehemiah|Esther|Job|Psalms?|Proverbs|Ecclesiastes|Song of Solomon|Song of Songs|Isaiah|Jeremiah|Lamentations|Ezekiel|Daniel|Hosea|Joel|Amos|Obadiah|Jonah|Micah|Nahum|Habakkuk|Zephaniah|Haggai|Zechariah|Malachi|Matthew|Mark|Luke|John|Acts|Romans|Corinthians|Galatians|Ephesians|Philippians|Colossians|Thessalonians|Timothy|Titus|Philemon|Hebrews|James|Peter|Jude|Revelation|Gen|Exod?|Lev|Num|Deut|Josh|Judg|Sam|Kgs|Chron|Neh|Esth|Ps|Psa|Prov|Eccl|Isa|Jer|Lam|Ezek|Dan|Hos|Obad|Mic|Hab|Zeph|Hag|Zech|Mal|Matt|Mt|Mk|Lk|Jn|Rom|Cor|Gal|Eph|Phil|Col|Thess|Tim|Phlm|Heb|Jas|Pet|Rev';
const BOOKS_ES = 'Génesis|Genesis|Éxodo|Exodo|Levítico|Levitico|Números|Numeros|Deuteronomio|Josué|Josue|Jueces|Rut|Samuel|Reyes|Crónicas|Cronicas|Esdras|Nehemías|Nehemias|Ester|Job|Salmos?|Proverbios|Eclesiastés|Eclesiastes|Cantares|Isaías|Isaias|Jeremías|Jeremias|Lamentaciones|Ezequiel|Daniel|Oseas|Joel|Amós|Amos|Abdías|Abdias|Jonás|Jonas|Miqueas|Nahúm|Nahum|Habacuc|Sofonías|Sofonias|Hageo|Zacarías|Zacarias|Malaquías|Malaquias|Mateo|Marcos|Lucas|Juan|Hechos|Romanos|Corintios|Gálatas|Galatas|Efesios|Filipenses|Colosenses|Tesalonicenses|Timoteo|Tito|Filemón|Filemon|Hebreos|Santiago|Pedro|Judas|Apocalipsis';

const VERSE_TAIL = '\\s*\\d{1,3}\\s*(?::|장|편|,)\\s*\\d{1,3}(?:\\s*절)?(?:\\s*[-~–—]\\s*(?:\\d{1,3}\\s*(?::|장)\\s*)?\\d{1,3}(?:\\s*절)?)?(?:\\s*[,;]\\s*\\d{1,3}(?:\\s*[-~–—]\\s*\\d{1,3})?)*';
const REF_RE = new RegExp(
  '(?:(?:' + BOOKS_KO + ')' + VERSE_TAIL + ')' +
  '|(?:(?<![A-Za-zÀ-ÿ])(?:(?:[1-3]|I{1,3})\\s*)?(?:' + BOOKS_EN + '|' + BOOKS_ES + ')\\.?' + VERSE_TAIL + ')',
  'i'
);
const REF_RE_G = new RegExp(REF_RE.source, 'gi');

const PREACHER_RE = /(목사|전도사|강도사|장로|선교사|pastor|rev\.?|reverend|elder|minister|pr\.|hno\.|hermano|obispo|evangelista)/i;
const LEADER_RE = /^(다같이|다 같이|일동|회중|성가대|찬양대|사회자|인도자|all|congregation|everyone|choir|todos|congregación|coro)$/i;
const BULLET_RE = /^\s*(?:\d{1,2}\s*[.)]|[①-⑳]|[•·\-\*▪■●◆◇▶▷☞✓✔○◎□❖➤►]|\(\d{1,2}\))\s*/;
const SPLIT_RE = /\s*(?:\.{2,}|·{2,}|…+|_{2,}|-{3,}|—{2,}|\t|\s{3,}|\s\|\s|\|)\s*/;
const DATE_START_RE = /^\s*((?:\d{1,2}\s*[\/.]\s*\d{1,2}(?:\s*[\/.]\s*\d{2,4})?|\d{1,2}\s*월\s*\d{1,2}\s*일|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+\d{1,2}|\d{1,2}\s+de\s+[a-záéíóú]+)(?:\s*[(（][^)）]{1,6}[)）])?(?:\s*[-~–]\s*\d{1,2}(?:\s*[\/.]\s*\d{1,2})?(?:\s*[(（][^)）]{1,6}[)）])?)?(?:\s*(?:오전|오후|am|pm)?\s*\d{1,2}(?::\d{2})?\s*(?:am|pm|시)?)?)\s*[:：\-–]?\s*(.*)$/i;

function normalizeLine_(s) {
  return String(s).replace(/[ 　]/g, ' ').replace(/[ \t]+$/g, '').replace(/^\s+/, '');
}

const FILLER_RE = /^(?:\s*(?:순서|말씀|구절|안내|위원|일정|소식|제목|내용|성경|및|와|this week|of the week|verse|verses|schedule|news|list|team|requests?|de la semana|del culto|semanal)\s*)+$/i;

function headingOf_(line) {
  const clean = line.replace(/^[\s■●◆◇▶▷☞※★☆♣♠◎○□\[\]【】<>《》〈〉「」『』"“”'*#|\d.)]+/, '').trim();
  if (!clean) return null;
  const lower = clean.toLowerCase();
  for (let i = 0; i < SECTION_KEYS.length; i++) {
    const keys = SECTION_KEYS[i][1];
    for (let j = 0; j < keys.length; j++) {
      const k = keys[j];
      if (lower.indexOf(k) !== 0) continue;
      const rest = clean.slice(k.length);
      const sep = /^\s*[:：\-–—|\]】>》〉」』)]/.test(rest);
      // 제목 줄로 인정: 짧은 줄 + (뒤가 비었거나 / 구분기호 / 짧은 꼬리), 또는 "키워드:" 로 시작하는 줄
      const short = clean.length <= 40 && (/^\s*$/.test(rest) || sep || (rest.length < 12 && !/[가-힣a-z]{3,}\s+[가-힣a-z]{3,}/i.test(rest)));
      if (short || (sep && /^\s*[:：]/.test(rest))) {
        let remainder = rest.replace(/^\s*[:：\-–—|\]】>》〉」』)]+\s*/, '').trim();
        if (FILLER_RE.test(remainder)) remainder = '';
        return { section: SECTION_KEYS[i][0], rest: remainder };
      }
    }
  }
  return null;
}

function stripQuotes_(s) {
  return String(s).replace(/^[\s"“”'‘’「」『』《》<>«»]+|[\s"“”'‘’「」『』《》<>«»]+$/g, '').trim();
}

function itemsFrom_(lines) {
  const items = [];
  const hasBullets = lines.some(l => BULLET_RE.test(l));
  lines.forEach(l => {
    if (!l.trim()) return;
    if (!hasBullets || BULLET_RE.test(l) || !items.length) items.push(l.replace(BULLET_RE, '').trim());
    else items[items.length - 1] += ' ' + l.trim();
  });
  return items.filter(Boolean);
}

function isHymnLine_(l) {
  return /(찬송|찬양|hymn|himno|song|canto|alabanza|praise)/i.test(l) && /\d/.test(l);
}

function parseBulletin(text, lang) {
  const lines = String(text).split(/\r?\n/).map(normalizeLine_);
  const sections = {};
  let current = 'intro';
  sections[current] = [];
  lines.forEach(line => {
    if (!line.trim()) return;
    const h = headingOf_(line);
    if (h) {
      current = h.section;
      sections[current] = sections[current] || [];
      if (h.rest) sections[current].push(h.rest);
    } else {
      sections[current].push(line);
    }
  });

  const out = {
    sermonTitle: '', scripture: '', scriptureText: '', preacher: '', hymns: [],
    memoryVerseRef: '', memoryVerseText: '', announcements: [], schedule: [],
    volunteers: [], prayer: [], worshipOrder: [], raw: String(text).trim(),
  };

  // 예배 순서: "설교 ...... 제목 ...... 설교자"
  (sections.worshipOrder || []).forEach(l => {
    const parts = l.split(SPLIT_RE).map(s => s.trim()).filter(Boolean);
    out.worshipOrder.push(parts.join(' | '));
    const head = (parts[0] || '').toLowerCase();
    if (/^(설교|말씀|sermon|message|sermón|predicación|mensaje)/i.test(head)) {
      const rest = parts.slice(1);
      const ref = rest.join(' ').match(REF_RE);
      if (ref && !out.scripture) out.scripture = ref[0].trim();
      const t = rest.filter(p => !REF_RE.test(p) && !PREACHER_RE.test(p));
      if (t[0] && !out.sermonTitle) out.sermonTitle = stripQuotes_(t[0]);
      const p = rest.filter(x => PREACHER_RE.test(x));
      if (p[0] && !out.preacher) out.preacher = p[0];
    } else if (/^(본문|성경|scripture|bible|lectura|texto)/i.test(head)) {
      const ref = l.match(REF_RE);
      if (ref && !out.scripture) out.scripture = ref[0].trim();
    } else if (/^(찬송|찬양|hymn|song|praise|himno|canto|alabanza)/i.test(head)) {
      const h = parts.slice(1).filter(p => !LEADER_RE.test(p)).join(' ');
      if (h) out.hymns.push(h);
    }
  });

  // 설교 단락
  (sections.sermon || []).forEach(l => {
    const ref = l.match(REF_RE);
    if (ref && !out.scripture) out.scripture = ref[0].trim();
    const rest = l.replace(REF_RE, '').replace(/[()（）]/g, ' ').trim();
    if (PREACHER_RE.test(l) && rest.length < 30) { if (!out.preacher) out.preacher = rest; return; }
    if (rest && !out.sermonTitle && rest.length <= 80) out.sermonTitle = stripQuotes_(rest);
  });

  // 성경 본문 단락
  const scr = sections.scripture || [];
  if (scr.length) {
    const ref = scr.join(' ').match(REF_RE);
    if (ref && !out.scripture) out.scripture = ref[0].trim();
    const body = scr.join(' ').replace(REF_RE, '').trim();
    if (body.length > 15) out.scriptureText = body;
  }

  // 찬양
  (sections.hymns || []).forEach(l => out.hymns.push(l.replace(BULLET_RE, '').trim()));
  if (!out.hymns.length) lines.filter(isHymnLine_).slice(0, 6).forEach(l => out.hymns.push(l.split(SPLIT_RE).join(' ').trim()));
  out.hymns = out.hymns.filter((v, i, a) => v && a.indexOf(v) === i);

  // 암송
  const mv = (sections.memoryVerse || []).join(' ').trim();
  if (mv) {
    const ref = mv.match(REF_RE);
    out.memoryVerseRef = ref ? ref[0].trim() : '';
    out.memoryVerseText = stripQuotes_(mv.replace(REF_RE, '').replace(/[()（）\[\]]\s*[()（）\[\]]/g, '').trim());
  }

  out.announcements = itemsFrom_(sections.announcements || []);
  out.prayer = itemsFrom_(sections.prayer || []);

  out.schedule = (sections.schedule || []).map(l => {
    const s = l.replace(BULLET_RE, '').trim();
    const m = s.match(DATE_START_RE);
    return m && m[2] ? m[1].trim() + ' | ' + m[2].trim() : s;
  }).filter(Boolean);

  out.volunteers = (sections.volunteers || []).map(l => {
    const s = l.replace(BULLET_RE, '').trim();
    const m = s.match(/^([^:：|]{1,20})\s*[:：|]\s*(.+)$/);
    if (m) return m[1].trim() + ' | ' + m[2].trim();
    const parts = s.split(SPLIT_RE).filter(Boolean);
    return parts.length > 1 ? parts[0] + ' | ' + parts.slice(1).join(', ') : s;
  }).filter(Boolean);

  // 마지막 보정: 본문 구절이 없으면 전체에서 첫 성경 구절(암송 구절 제외)
  if (!out.scripture) {
    const all = String(text).match(REF_RE_G) || [];
    const cand = all.find(r => r.trim() !== out.memoryVerseRef);
    if (cand) out.scripture = cand.trim();
  }
  return out;
}

/* ======================================================================
 * 샌프란시스코 교회 소식지 (영·한 병기) 분석
 *   PDF 글자는 표·칸 배치 때문에 순서가 섞여 나온다. 확실히 찾을 수 있는 것만 채우고
 *   (암송 3주, 기도부탁, 주간 상세 일정, 헌금), 나머지는 시트에서 사무실이 고친다. 원문은 raw에 남는다.
 * ==================================================================== */
const SF_HEAD_RE = /ㅣ\s*[A-Za-z][A-Za-z &\-]*\s*·/;   // "ㅣ Prayer request · 기도부탁" 같은 칸 제목
const HANGUL_RE = /[가-힣]/;

function sfClean_(text) {
  return String(text)
    .replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, '')   // PDF가 넣는 방향 제어 문자
    .replace(/[ \t\u00a0]+/g, ' ')
    .replace(/\\-/g, '-')
    .replace(/wee\s+k\b/gi, 'week')
    .replace(/\bL\s+ast\b/g, 'Last');
}

// 영어 구간과 한국어 구간 나누기: 한국어 글자가 처음 나오는 단어 앞에서 자른다.
function sfSplitLang_(s) {
  s = String(s || '').trim();
  const words = s.split(/\s+/);
  let i = words.findIndex(w => HANGUL_RE.test(w));
  if (i === -1) return { en: s, ko: '' };
  // "진성우b - ..." 처럼 한국어 이름으로 시작하는 한국어 문장 앞까지가 영어
  return { en: words.slice(0, i).join(' ').trim(), ko: words.slice(i).join(' ').trim() };
}

// 이름 줄·표 제목 줄(봉사표 조각)인지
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

// 기도부탁: 칸 제목 뒤 어디에 흩어져 있어도 "이름 - 내용" 줄을 모은다(영어 줄이 다음 줄로 이어지면 붙인다)
function sfPrayer_(text) {
  const out = { en: [], ko: [] };
  const i = text.search(/ㅣ\s*Prayer request/i);
  if (i === -1) return out;
  let zone = text.slice(i);
  const end = zone.search(/Monthly Plan|ㅣ\s*Events/);
  if (end !== -1) zone = zone.slice(0, end);
  let lastEn = -1;
  zone.split(/\n+/).forEach(line => {
    line = line.replace(/\s+/g, ' ').trim();
    if (!line) return;
    const kIdx = line.search(SF_PRAYER_KO_RE);
    if (SF_PRAYER_EN_RE.test(line)) {
      const enPart = kIdx > 0 ? line.slice(0, kIdx).trim() : line;
      out.en.push(enPart); lastEn = out.en.length - 1;
      if (kIdx > 0) { out.ko.push(line.slice(kIdx).trim()); lastEn = -1; }
      return;
    }
    if (kIdx !== -1) {
      const before = line.slice(0, kIdx).trim();
      if (before && lastEn !== -1 && !HANGUL_RE.test(before)) out.en[lastEn] += ' ' + before;
      out.ko.push(line.slice(kIdx).trim());
      lastEn = -1;
      return;
    }
    // 앞 영어 항목의 이어지는 줄("keep pray.")
    if (lastEn !== -1 && /^[a-z]/.test(line) && !HANGUL_RE.test(line) && line.length < 80) { out.en[lastEn] += ' ' + line; return; }
    lastEn = -1;
  });
  return out;
}

function parseSF(rawText) {
  const text = sfClean_(rawText);
  const blank = () => ({
    sermonTitle: '', scripture: '', scriptureText: '', preacher: '', hymns: [],
    memoryVerseRef: '', memoryVerseText: '', announcements: [], schedule: [],
    volunteers: [], prayer: [], worshipOrder: [], raw: String(rawText).trim(),
    memoryLastRef: '', memoryLastText: '', memoryNextRef: '', memoryNextText: '',
    volunteersNext: [], weekPlan: [], monthPlan: [], offering: [], offeringQr: '',
  });
  const out = { en: blank(), ko: blank() };

  // 암송(지난주·이번주·다음주)
  const mem = sfMemory_(text);
  ['en', 'ko'].forEach(l => Object.keys(mem[l]).forEach(k => { out[l][k] = mem[l][k]; }));

  // 기도부탁
  const pr = sfPrayer_(text);
  out.en.prayer = pr.en;
  out.ko.prayer = pr.ko;

  // 주간 상세 일정: "12/16 Wednesday sermon - 7:30PM, San Francisco Church"
  const seen = { en: {}, ko: {} };
  const SCH = /(\d{1,2}\/\d{1,2})\s+([^\n]+?)\s+-\s+([^,\n]+?),\s*([^\n]+?)(?=\s+\d{1,2}\/\d{1,2}\s|\n|$)/g;
  let m;
  while ((m = SCH.exec(text))) {
    const l = HANGUL_RE.test(m[2]) ? 'ko' : 'en';
    const row = m[1] + ' | ' + m[2].trim() + ' - ' + m[3].trim() + ', ' + m[4].trim();
    if (!seen[l][row]) { seen[l][row] = 1; out[l].schedule.push(row); }
  }
  ['en', 'ko'].forEach(l => { out[l].weekPlan = out[l].schedule.slice(); });

  // 행사(일정안내 칸 제목)
  // 행사: 일정안내·헌금안내 제목 다음 줄(한국어 이름, 영어 이름이 한 줄 또는 두 줄)
  const evm = /ㅣ\s*Events\s*·\s*일정안내[^\n]*\n+([^\n]+)(?:\n+([^\n]+))?/i.exec(text);
  if (evm && !/Pay with|ㅣ/.test(evm[1])) {
    let line = evm[1].trim();
    if (!/[A-Za-z]/.test(line) && evm[2] && !/Pay with|ㅣ|[가-힣]/.test(evm[2])) line += ' ' + evm[2].trim();
    const mm = /^([^A-Za-z]+?)\s+([A-Za-z].*)$/.exec(line);
    if (mm && HANGUL_RE.test(mm[1])) { out.ko.announcements.push(mm[1].trim()); out.en.announcements.push(mm[2].trim()); }
    else {
      const sp = sfSplitLang_(line);
      if (sp.en) out.en.announcements.push(sp.en);
      if (sp.ko) out.ko.announcements.push(sp.ko);
    }
  }

  // 헌금: Zelle 받는 이메일(교회 공용 주소)
  const zelle = /Pay with[\s\S]{0,80}?([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})/i.exec(text);
  if (zelle) {
    out.en.offering = ['Zelle | ' + zelle[1], 'Scan the QR code in the original newsletter with your phone'];
    out.ko.offering = ['Zelle | ' + zelle[1], '원본 소식지의 QR 코드를 휴대폰으로 스캔해 주세요'];
  }
  return out;
}

/* ======================================================================
 * 테스트용 (편집기에서 실행해 로그 확인)
 * ==================================================================== */
function testLatestFile() {
  const files = listFilesRecursive_(DriveApp.getFolderById(CONFIG.FOLDER_ID), '');
  files.sort((a, b) => b.file.getLastUpdated() - a.file.getLastUpdated());
  const f = files[0].file;
  const hint = detectLangFromName_(f.getName());
  const text = extractText_(f, hint);
  Logger.log('파일: ' + f.getName() + ' / 주일: ' + detectWeek_(f.getName(), f.getDateCreated()) + ' / 언어: ' + (hint || detectLangFromText_(text)));
  Logger.log(JSON.stringify(parseBulletin(text, hint), null, 2));
}
