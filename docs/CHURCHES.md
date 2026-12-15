# 교회 레지스트리 (여러 교회 추가 방법)

코드 복제 없이 `churches.js`의 `CHURCHES`에 교회를 추가한다. 교회 선택은 주소 `?church=슬러그`(한 번 열면 기억), 없으면 LA(`lacc`).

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

## 남은 작업 (이 PR 범위 밖)
- 교회별 홈 화면 매니페스트(설치 이름·아이콘), 교회별 영상 갱신 워크플로(`scripts/fetch_videos.py`), 구글 로그인(account.js) 교회별 분리.
- 설계: 160행 마스터 설계(church-platform-design-20261211). 이 PR은 그중 공개 교회소식 앱의 레지스트리 1단계다.
