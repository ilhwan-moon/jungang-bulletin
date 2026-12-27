# 교회 레지스트리 (여러 교회 추가 방법)

코드 복제 없이 `churches.js`의 `CHURCHES`에 교회를 추가한다. 교회 선택은 아래 "기본 교회" 규칙을 따른다.

## 기본 교회 (295행)
- 성도는 자기 교회(기본 교회) 소식을 바로 본다. 접속 때마다 고르게 하지 않는다.
- 기본 교회가 없을 때 처음 연 전용 링크(`/sf/`, `?church=sf`)가 기본 교회로 기억된다(`bb_church`, 로그인하면 계정 `defaultChurch`에도 저장·다른 기기와 공유). 주소 없이 처음 열면(저장·이전 사용 흔적 모두 없음) **교회 선택 화면**(301행): 큰 카드 4개(LA Central·San Francisco·Las Vegas·Corona)를 한 번 보여 주고, 열린 교회를 고르면 `?church=슬러그`로 이동하며 기본 교회로 저장돼 다시 묻지 않는다. 준비 중 교회 카드는 안내 화면으로만 가고 저장하지 않는다. 성도에게는 늘 교회가 붙은 링크를 배포해 이 화면을 거의 안 보게 한다.
- 이미 기본 교회가 있는데 다른 교회 주소로 열면 "둘러보기": 상단 띠에 안내와 "내 교회로 돌아가기"가 보이고 기본 교회는 바뀌지 않는다. 기본 교회는 설정 창의 "내 교회"에서만 바꾼다.
- 선택 화면은 앱 데이터를 읽지 않는다(`CFG.PICK`). 알려진 한계: 선택 화면에는 로그인이 없어, 새 기기에서 계정의 기본 교회를 불러오려면 먼저 아무 교회를 고른 뒤 로그인해야 한다(계정 값이 있으면 다음 접속부터 적용). 후속 개선 후보.
- 이전부터 앱을 쓰던 기기(저장 흔적 있음)는 처음 연 링크가 다른 교회여도 기본은 LA.
- 준비 중(pending) 교회는 기본 교회가 될 수 없다. 홈 화면 바로가기(매니페스트)는 둘러보는 교회가 아니라 기본 교회 것을 쓴다.
- 홈 화면 바로가기 이름은 화면 언어와 상관없이 영어 하나다(`APP_NAME` = `manifest.*.webmanifest`의 `short_name`): LA Central · SF Church · Corona Church · Las Vegas Church(준비 중). 처음 교회 선택 화면의 교회 이름도 늘 영어다. (2026-12-27 일환님)
- 메뉴: 설정 창 안의 작은 "다른 교회 소식 보기".
- 시험: `tests/church-registry.test.js`, `tests/default-church-browser.test.js`, `tests/church-picker-render.test.js`.

## 격리 원칙
- 교회마다 **전용 Apps Script·시트**(`API_URL`)와 영상 목록(`VIDEOS_URL`)을 쓴다. LA 값은 다른 교회로 상속되지 않는다(`build()`가 비움).
- 브라우저 저장(캐시·읽음·내 이름)은 교회 슬러그 접두사로 분리. LA는 예전 키 그대로라 기존 사용자 기록이 보존된다. 언어·글씨·화면 모드는 공통.
- `status: 'pending'`이면 안내 화면만 보이고 어떤 데이터도 읽지 않는다. LA 예시 데이터(sample-data.json)도 쓰지 않는다.

## 교회를 켜는 순서 (pending → active)
1. 정식 이름·주보 출처(Drive 폴더 등)·유튜브 채널·관리자 계정을 일환님께 확인한다.
2. 그 교회 전용 시트에 `apps-script/Code.gs`를 배포해 웹앱 주소를 받는다(무료 한도 안).
3. `CHURCHES.<슬러그>`에 `API_URL`, `VIDEOS_URL`(`data/<슬러그>/videos.json`), `YT_CHANNEL`을 채우고 `status: 'active'`.
4. 주보 양식이 LA와 다르면 `PARSER: 'generic'` 유지(LA 전용 분석기 미사용). 필요하면 교회별 파서를 추가.
5. `node tests/church-registry.test.js`와 화면(`?church=슬러그`)을 확인한다.

## 성구암송 (모든 교회가 앱 하나, 2026-12-27 일환님)
- `memory/` 앱 하나를 모든 교회가 쓴다. 모든 교회가 같은 244개 말씀을 같은 순서로 외우고 지금 차례만 다르므로, `memory/data.json`의 `entries`는 함께 쓰고 기준 주만 교회마다 둔다(LA `anchors`, 다른 교회 `churches.<슬러그>`).
- 여는 교회: 주소의 `?church=` → 내 교회(`bb_church`) → LA. 언어는 그 교회의 `LANGS`. 화면 맨 아래에서 다른 교회를 고를 수 있고, 둘러봐도 내 교회는 바뀌지 않는다. 내 교회를 정한 적 없는 기기에서 처음 고른 교회만 내 교회로 기억한다(성구암송만 쓰던 기기는 LA 성도로 본다).
- 교회소식 암송 카드: 말씀에는 링크가 없고 맨 아래 앱 단추로만 이동한다. 주보에 암송이 어느 언어에도 없을 때만 그 교회 일정으로 채운다.
- 「외웠어요」는 교회마다 따로다(`2026-12-27`은 LA, `sf_2026-12-27`은 SF).
- `memory-sync.yml`이 교회마다 주보와 비교해 기준 주를 고친다. 언어마다 구절이 다르면 많은 쪽을 따르고, 반반이면 건너뛴다.
- 교회 추가: 주보에서 `python3 scripts/sync_memory.py --church <슬러그> --file …`로 첫 기준 주를 넣고, `MEMORY: false`를 지우고, `memory/manifest.<슬러그>.webmanifest`를 만들고, `memory-sync.yml`의 교회 목록에 더한다.
- 중국어 본문은 매일 성경 앱과 같은 和合本 1919(퍼블릭 도메인). 역주(或译·原文 등)와 짝이 안 맞는 따옴표만 뺐다. 영어·스페인어는 King James Version·Reina-Valera 1909라, 다른 번역을 쓰는 SF·코로나 주보와 글자가 다르다.

## 남은 작업 (이 PR 범위 밖)
- 교회별 홈 화면 매니페스트(설치 이름·아이콘), 교회별 영상 갱신 워크플로(`scripts/fetch_videos.py`), 구글 로그인(account.js) 교회별 분리.
- 설계: 160행 마스터 설계(church-platform-design-20261211). 이 PR은 그중 공개 교회소식 앱의 레지스트리 1단계다.

## 샌프란시스코(sf) 현황 — 263행
- 열림(active): `?church=sf`. 영·한 2개 언어, 예시 데이터(`data/sf/sample-data.json`)로 화면 표시. LA 데이터·읽기표는 쓰지 않는다(암송은 아래 「성구암송」).
- 새 칸: 주간 계획(`weekPlan`), 월간 계획(`monthPlan`), 헌금 안내(`offering`, QR은 `offeringQr`). 형식은 "요일/날짜 | 내용" 한 줄씩. 기도 부탁은 기존 `prayer`.
- 설정값(지금은 비어 있음, 나중에 `churches.js`의 `sf`에 채우면 됨): `DRIVE_FOLDER_ID`(소식지 드라이브 폴더), `ADMIN_EMAILS`(관리자), `API_URL`(그 교회 Apps Script 주소). `CHURCH_ID: 'sf'`는 공용 Firebase(bible-app-c778a)에서 교회별 데이터를 나누는 값.
- 남은 일: 드라이브 연결 뒤 Apps Script가 PDF에서 SF 양식을 읽도록 SF 파서 추가(PDF가 디자인 이미지라 폴더 확정 후 실측), 교회별 og/홈 화면 이름, 관리자 기능은 통합 관리자 페이지(churchId)와 연결.

## 샌프란시스코 드라이브 연결 (2026-12-16)
- 소식지 폴더: `1H22fiAu-sQQzBqGTCT3hVuYapuKMUJPK` ("샌프란시스코교회 교회소식", 연도별 하위 폴더 2026·2027, 파일 이름은 `YYYYMMDD.pdf`). `churches.js`의 `sf.DRIVE_FOLDER_ID`와 `apps-script/Code.gs`의 `PROFILES.sf`에 넣었다.
- Apps Script는 LA와 같은 `Code.gs`를 **따로 한 번 더** 배포한다(코드 복제 없음). 새 프로젝트에 붙여 넣고 `setupChurch_sf` 실행 → `setup` 실행 → 웹 앱 배포(실행: 나, 액세스: 모든 사용자). 스크립트 속성 `CHURCH=sf`가 교회를 정한다. 속성이 없으면 LA 설정이라 기존 LA 배포는 영향 없음.
- 영·한 병기 PDF 1개에서 두 언어 칸을 같이 채운다(`parseSF`). 자동으로 찾는 것: 암송 3주(지난·이번·다음, 구절+본문), 기도부탁, 주간 상세 일정(→ 일정·주간 계획), 행사, 헌금(Zelle 주소). 봉사표와 월간 달력은 PDF 글자 순서가 섞여 자동으로 못 읽으므로 시트에서 사무실이 채운다. 원본 PDF 링크는 늘 표시된다.
- 2026-12-17 배포 완료(일환님 계정, 프로젝트 이름 "제목 없는 프로젝트"→ 필요하면 바꿈). 데이터 시트 "샌프란시스코교회 교회소식 데이터"는 소식지 폴더 안. 웹 앱 주소를 `sf.API_URL`에 넣었다. 코드를 바꾸면 편집기에 다시 붙여 넣고 배포 관리에서 새 버전.
- 시험: `tests/sf-parser.test.js` (실제 글자 순서, 이름·주소는 예시로 바꾼 `tests/fixtures/sf-bulletin-text.txt`).

## 코로나(corona) — 2026-12-22
- 열림(active): `/corona/`, `?church=corona`. 한국어·영어·중국어(간체, `zh`)·스페인어 4개 언어. 중국어는 `LANGS`에 `zh`가 있는 교회에서만 고를 수 있다.
- 주보 출처: 교회가 링크로 공개한 드라이브 폴더의 `KR·EN·CN·SP` 하위 폴더, 파일 이름 `MMDD`+`KR·EN·CH·SP`+`.docx`(중국어는 폴더 CN, 파일 끝 CH). 드라이브에는 쓰지 않고 공유 설정도 바꾸지 않는다.
- Apps Script 없이 `.github/workflows/corona-bulletin.yml`이 토·일 30분마다(평일 하루 한 번) `scripts/corona_bulletin.py`를 돌려 `data/corona/bulletins.json`(`DATA_URL`)을 만든다. 바로 반영하려면 Actions에서 수동 실행.
- 원문에 있는 글만 옮긴다. 언어 하나가 아직 없으면 앱이 "다른 언어로 보여 드립니다"라고 알린다. 암송 장·절만 빠진 언어는 다른 언어들의 장·절이 서로 같을 때만 그 언어 책 이름으로 채운다(본문은 채우지 않음).
- 공개하지 않는 것: 헌금 안내(Venmo·Zelle), 담임목사 전화·이메일. 다른 칸에 섞여 있어도 지운다(`tests/corona-data.test.js`가 한 번 더 막는다).
- 봉사표에 개인 이름이 없어 이름 찾기·내 봉사는 끈다(`SERVE_NAMES: false`). 유튜브 실시간 여부 확인은 교회 서버(Apps Script)가 있어야 해서 채널 바로가기와 주일 영상만 보인다. 캘린더 연결은 보류.
- 발표 화면(`present.html`)은 `church` 값으로 교회를 고른다. 값이 없는 예전 주소는 LA.
- 시험: `python3 -m unittest tests/test_corona_bulletin.py`, `node tests/corona-data.test.js`.
