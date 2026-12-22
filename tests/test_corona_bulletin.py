"""scripts/corona_bulletin.py 시험. 이름·연락처·계좌는 모두 지어낸 예시다. 실행: python3 -m unittest tests/test_corona_bulletin.py"""
import contextlib
import io
import json
import os
import sys
import tempfile
import unittest
import zipfile
from datetime import date, datetime, timezone
from unittest import mock
from xml.sax.saxutils import escape

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'scripts'))
import corona_bulletin as cb  # noqa: E402

NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006"'


def p(t):
    return '<w:p><w:r><w:t>%s</w:t></w:r></w:p>' % escape(t)


def box(*lines):
    c = '<w:txbxContent>%s</w:txbxContent>' % ''.join(p(x) for x in lines)
    # Word는 같은 글상자를 Choice/Fallback 두 번 적는다 → 한 번만 읽어야 한다
    return '<w:p><w:r><mc:AlternateContent><mc:Choice>%s</mc:Choice><mc:Fallback>%s</mc:Fallback></mc:AlternateContent></w:r></w:p>' % (c, c)


def tbl(*rows):
    return '<w:tbl>%s</w:tbl>' % ''.join('<w:tr>%s</w:tr>' % ''.join('<w:tc>%s</w:tc>' % ''.join(p(x) for x in (c if isinstance(c, list) else [c])) for c in r) for r in rows)


def docx(*parts):
    f = io.BytesIO()
    with zipfile.ZipFile(f, 'w', zipfile.ZIP_DEFLATED) as z:
        z.writestr('word/document.xml', '<w:document %s><w:body>%s</w:body></w:document>' % (NS, ''.join(parts)))
    return f.getvalue()


SUN = date(2026, 12, 20)


class CoronaBulletin(unittest.TestCase):
    def test_korean(self):
        o = cb.parse_docx(docx(
            box('◀ 금주 말씀과 찬송 안내 ▶'), p('“예시 제목” (눅: 2:8-11)'), p('강사: 홍길동 목사'), p('말씀 전 찬송 : 1, 2 | 찬양대 : 예시'),
            box('◀ 성구암송 ▶'), p('지난주(12/13) – 주제'), p('지난 본문'), p('(요 14:1-3)'), p('이번주(12/20) – 주제'), p('이번 본문 (롬 5:5-6)'),
            box('◀ 교회소식 ▶'), p('오후교제'), p('점심 뒤에 있습니다. 문의 951-555-0100'),
            box('◀ 헌금안내 ▶'), p('VENMO: @Example'), p('ZELLE: pay@example.com'),
            box('◀ 월간계획 ▶'), tbl(['일', '월'], [['27', '홍길동P', '교제의 날'], ['28', '수련회', '예시교회 28~29'], ['30', '말씀', '(7pm)'], '1/1', ['2', '청년회']]),
            box('◀ 봉사당번 및 청소안내 ▶'), tbl(['날짜', '식사당번', '청소구역'], ['12/20', '1조', ['청년(주방)/ 한인(화장실)', '*청소 뒤 교제']], ['12/27', '2조', ''], ['01/03', '3조', '']),
            box('교회소식'), box('담임 : 홍길동', '(951-555-0100 / a@example.com)'), p('표지 글')), 'ko', SUN)
        self.assertEqual((o['sermonTitle'], o['scripture'], o['preacher']), ('예시 제목', '누가복음 2:8-11', '홍길동 목사'))
        self.assertEqual(o['hymns'], ['말씀 전 찬송: 1, 2', '찬양대: 예시'])
        self.assertEqual((o['memoryLastText'], o['memoryLastRef']), ('지난 본문', '요한복음 14:1-3'))
        self.assertEqual((o['memoryVerseText'], o['memoryVerseRef']), ('이번 본문', '로마서 5:5-6'))
        self.assertEqual(o['schedule'], ['12/27 | 홍길동P', '12/27 | 교제의 날', '12/28 | 수련회 예시교회 28~29', '12/30 | 말씀 (7pm)', '1/2 | 청년회'])
        self.assertEqual(o['volunteers'], ['식사당번 | 1조', '청소구역 | 청년(주방) / 한인(화장실)'])
        self.assertEqual((o['volunteersNext'], o['volunteersMonthly'], o['fellowship']), (['식사당번 | 2조'], ['1/3 식사당번 | 3조'], '청소 뒤 교제'))
        s = str(o)
        for bad in ('951', '@', 'VENMO', 'ZELLE', '담임', '표지'):
            self.assertNotIn(bad, s)

    def test_chinese_merged_cell(self):
        o = cb.parse_docx(docx(
            box('◀ 今日话语 & 赞美 ▶'), p('“示例”'), p('（路加福音 2:8-11）'), p('讲道者：示例牧师'),
            box('◀ 背诵圣经经文 ▶'), p('本周 (12/20) – 盼望'), p('【罗马书 5：5-6】“示例经文。'),
            box('◀ 月计划表 ▶'), tbl([['21-22', '培灵会（21-22）'], ['23', '周三话语', '（7pm）'], '24'])), 'zh', SUN)
        self.assertEqual((o['scripture'], o['sermonTitle'], o['preacher']), ('路加福音 2:8-11', '示例', '示例牧师'))
        self.assertEqual((o['memoryVerseRef'], o['memoryVerseText']), ('罗马书 5:5-6', '示例经文。'))
        self.assertEqual(o['schedule'], ['12/21 | 培灵会（21-22）', '12/23 | 周三话语（7pm）'])

    def test_fill_refs_only_when_others_agree(self):
        b = {'date': 'x', 'ko': {'memoryVerseText': 'a', 'memoryVerseRef': '로마서 5:5-6'}, 'es': {'memoryVerseText': 'b'}}
        cb.fill_refs(b)
        self.assertEqual(b['es']['memoryVerseRef'], 'Romanos 5:5-6')
        b = {'date': 'x', 'ko': {'memoryVerseText': 'a', 'memoryVerseRef': '로마서 5:5'}, 'en': {'memoryVerseText': 'c', 'memoryVerseRef': 'Romans 5:6'}, 'es': {'memoryVerseText': 'b'}}
        cb.fill_refs(b)
        self.assertNotIn('memoryVerseRef', b['es'])

    def test_private_formats(self):
        for bad in ('9515550100', '951 - 555 - 0100', '951–555–0100', '951·555·0100', '(951) 555-0100', '+1 951 555 0100', '010-1234-5678',
                    '벤모 @Example-Church', '젤 9515550100', 'pay＠example.com', '９５１-555-0100', 'Pay to: Example Church', '계좌번호 1234-567-8901', 'Zelle: Example'):
            self.assertEqual(cb.scrub('문의 ' + bad), '문의', bad)
        for ok in ('韩/英赞美诗377，432', '롬 5:5-6, 14:1-3', '3/8~3/14 집회', '12월 26일 10:30am', '젤 앞자리', '2026-2027', '【罗马书 5：5-6】', '(이사야 40:31)'):
            self.assertEqual(cb.scrub(ok), ok)

    def test_offering_heading_without_marks(self):
        o = cb.parse_docx(docx(box('◀ 교회소식 ▶'), p('오후교제'), p('점심 뒤에 있습니다.'), p('헌금안내'), p('Example Baptist Church'), p('비밀 문구')), 'ko', SUN)
        self.assertEqual(o['announcements'], ['오후교제 — 점심 뒤에 있습니다.'])

    def test_renamed_old_file(self):
        old = [box('NO. 2026-51', 'DATE. 12. 20. 2026'), box('◀ 금주 말씀과 찬송 안내 ▶'), p('“예시” (눅 2:8-11)'), box('◀ 성구암송 ▶'), p('이번주(12/20) – 주제'), p('본문 (롬 5:5-6)')]
        with self.assertRaises(ValueError):
            cb.parse_docx(docx(*old), 'ko', date(2026, 12, 27))
        old[4] = p('이번주(12/27) – 주제')      # 표지 날짜만 고치지 않은 새 주보는 받는다
        self.assertIn('memoryVerseText', cb.parse_docx(docx(*old), 'ko', date(2026, 12, 27)))

    def run_main(self, files, today):
        """files: {이름: 내용}. (끝 코드, 저장된 주보)"""
        with tempfile.TemporaryDirectory() as d:
            for n, data in files.items():
                with open(os.path.join(d, n), 'wb') as f:
                    f.write(data)
            out = os.path.join(d, 'out.json')
            now = datetime(today.year, today.month, today.day, 20, tzinfo=timezone.utc)
            with mock.patch.object(cb, 'OUT', out), mock.patch.object(cb, 'datetime') as dt, contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
                dt.now.return_value = now
                code = cb.main(['--local', d])
            with open(out, encoding='utf-8') as f:
                return code, json.load(f)['bulletins']

    def test_broken_file_does_not_stop_others(self):
        good = docx(box('◀ 교회소식 ▶'), p('소식'), p('내용입니다.'))
        broken = bytearray(good)
        i = good.index(b'word/document.xml') + len('word/document.xml') + 5
        broken[i:i + 20] = b'\xff' * 20
        files = {'1220CH.docx': good, '1220EN.docx': bytes(broken), '1220KR.docx': good, '1220SP.docx': b'<html>'}
        code, b = self.run_main(files, date(2026, 12, 20))
        self.assertEqual((code, sorted(b['2026-12-20'])), (1, ['date', 'ko', 'zh']))

    def test_missing_language_and_early_file(self):
        good = docx(box('◀ 교회소식 ▶'), p('소식'), p('내용입니다.'))
        full = {'1220%s.docx' % s: good for s in ('KR', 'EN', 'CH', 'SP')}
        self.assertEqual(self.run_main(full, date(2026, 12, 21))[0], 0)
        self.assertEqual(self.run_main({k: v for k, v in full.items() if 'CH' not in k}, date(2026, 12, 21))[0], 1)
        code, b = self.run_main(dict(full, **{'0103KR.docx': good}), date(2026, 12, 21))
        self.assertEqual((code, list(b)), (0, ['2026-12-20']))
        unknown = docx(box('◀ 교회소식 ▶'), p('소식'), p('내용입니다.'), box('◀ 이달의 계획 ▶'))
        self.assertEqual(self.run_main(dict(full, **{'1220KR.docx': unknown}), date(2026, 12, 21))[0], 1)

    def test_file_names(self):
        self.assertEqual([bool(cb.FILE_RE.match(n)) for n in ('1220KR.docx', '1220CH.docx', '1220SP.pdf', 'Notes.docx')], [True, True, False, False])
        self.assertEqual(cb.near_date(1, 3, SUN), date(2027, 1, 3))


if __name__ == '__main__':
    unittest.main()
