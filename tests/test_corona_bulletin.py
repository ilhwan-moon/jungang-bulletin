"""scripts/corona_bulletin.py 시험. 이름·연락처·계좌는 모두 지어낸 예시다. 실행: python3 -m unittest tests/test_corona_bulletin.py"""
import io
import os
import sys
import unittest
import zipfile
from datetime import date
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
    with zipfile.ZipFile(f, 'w') as z:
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

    def test_file_names(self):
        self.assertEqual([bool(cb.FILE_RE.match(n)) for n in ('1220KR.docx', '1220CH.docx', '1220SP.pdf', 'Notes.docx')], [True, True, False, False])
        self.assertEqual(cb.near_date(1, 3, SUN), date(2027, 1, 3))


if __name__ == '__main__':
    unittest.main()
