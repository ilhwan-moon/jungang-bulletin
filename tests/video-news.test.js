// 설교 영상 고르기(findVideo)·영상 제목 다듬기·코로나 소식 모양(titledNews)
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');

function cut(name) {
  const start = app.indexOf('  function ' + name + '(');
  assert.ok(start >= 0, name);
  const line = app.slice(start, app.indexOf('\n', start));
  return line.endsWith('}') ? line : app.slice(start, app.indexOf('\n  }\n', start) + 4);
}
const make = new Function('state', 'LANGS', 'esc', 'linkify',
  ['norm', 'findVideo', 'videoTitle', 'titledNews'].map(cut).join('\n') + '\nreturn { findVideo, videoTitle, titledNews };');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const use = (videos, view, lang) => make({ videos, view, lang }, ['ko', 'en', 'es', 'zh'], esc, s => s);
const sunday = { date: '2026-12-20' };
const at = '2026-12-21T09:00:00Z';
const pick = (videos, view, lang) => use(videos, view, lang).findVideo(sunday)?.id;

test('SF: finds the sermon video without a title in the bulletin, in the viewer language', () => {
  const videos = [
    { id: 'en', title: '[Sunday Service] (12/20) Born to You a Savior', published: at },
    { id: 'ko', title: '[말씀 다시듣기] 너희를 위하여 구주가 나셨으니 - 문동찬 목사 (JBCH 샌프란시스코교회 주일말씀)', published: at },
  ];
  assert.equal(pick(videos, { ko: {}, en: {} }, 'ko'), 'ko');
  assert.equal(pick(videos, { ko: {}, en: {} }, 'en'), 'en');
  assert.equal(pick(videos.slice(0, 1), {}, 'ko'), 'en');
});

test('a video dated another day, a special meeting, or a broken entry is not the Sunday sermon', () => {
  const v = (title, published = at) => [{ id: 'x', title, published }];
  assert.equal(pick(v('[Sunday Service] (12/13) Old'), {}, 'en'), undefined);
  assert.equal(pick(v('[12/21/2026] 성경강연회 #1_P Joel Park'), { en: { preacher: 'Pastor Joel Park' } }, 'en'), undefined);
  assert.equal(pick(v('[12/20/2026] 성경강연회 #7_P Sangwon Kim'), { ko: { sermonTitle: '큰 기쁨의 좋은 소식' } }, 'ko'), undefined);
  assert.equal(pick(v('[12/20/26] 큰 기쁨의 좋은 소식_P Joel Park'), {}, 'ko'), 'x');
  assert.equal(pick(v('Winter retreat highlights'), {}, 'en'), undefined);
  assert.equal(pick(v('[Sunday Service] (12/20) Late', '2026-12-28T00:00:00Z'), {}, 'en'), undefined);
  assert.equal(pick(v(['[Sunday Service] (12/20) x']), {}, 'en'), undefined);
  assert.equal(pick(v('[12/20/2026] 큰 기쁨의 좋은 소식_P Joel Park'), { ko: { sermonTitle: '큰 기쁨의 좋은 소식' } }, 'ko'), 'x');
});

test('video titles drop file-name marks only', () => {
  const { videoTitle } = use([], {}, 'ko');
  assert.equal(videoTitle('[12/20/2026] 큰 기쁨의 좋은 소식/Nuevas de Gran Gozo_P Joel Park'), '큰 기쁨의 좋은 소식/Nuevas de Gran Gozo · P Joel Park');
  assert.equal(videoTitle('[Sunday Service] (12/20) Born to You a Savior'), 'Born to You a Savior');
  assert.equal(videoTitle('[12/20/2026]'), '[12/20/2026]');
});

test('Corona announcements: every published item keeps all its words, with a heading', () => {
  const { titledNews } = use([], {}, 'ko');
  const data = JSON.parse(fs.readFileSync(path.join(root, 'data/corona/bulletins.json'), 'utf8'));
  const letters = s => s.replace(/&lt;/g, '<').replace(/&amp;/g, '&').replace(/[\s·|ㅣ:：—]/g, '');
  for (const b of Object.values(data.bulletins)) for (const lang of ['ko', 'en', 'es', 'zh']) for (const s of (b[lang] || {}).announcements || [])
    assert.equal(letters(titledNews(s).replace(/<[^>]+>/g, '')), letters(s));
  assert.equal(titledNews('모임 — 토요일 10:30am · 점심'), '<li><h3>모임</h3><p>토요일 10:30am · 점심</p></li>');
  assert.equal(titledNews('일정 — 10:30am 예배 · 12:00pm 점심'), '<li><h3>일정</h3><p>10:30am 예배 · 12:00pm 점심</p></li>');
  assert.doesNotMatch(titledNews('링크 — https://a.com/x · https://b.com/y'), /<dt>/);
  assert.equal(titledNews('제목 없는 <소식>'), '<li><p>제목 없는 &lt;소식></p></li>');
  assert.match(titledNews('한마디 — 영어: Hi · 중국어: 你好'), /<dt>영어<\/dt><dd>Hi<\/dd>.*<dt>중국어<\/dt>/);
});
