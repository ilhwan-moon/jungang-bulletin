# 주보의 YouTube 미리보기

최신 주보 또는 LA 현지 이번 주 주보에서 기존 설교 카드와 별도로 표시한다. 재생할 근거가 없으면 앱에 포함된 `img/bg/dawn.svg`에서 그 교회의 기존 `/live` 주소로 이동한다. 과거 주보 제목과 다시보기의 데이터는 방송 판정에 사용하지 않는다.

## 승인 후 연결

1. 교회별 Apps Script 배포본의 기존 `CHURCH`를 확인한다. 기존 LA 배포의 빈 값은 `lacc`다. `sf`는 SF 전용 배포를 사용한다. 코로나는 채널 매핑만 준비되어 있으며 주보가 준비 중인 동안에는 활성화하지 않는다. 새 교회는 `scripts/fetch_videos.py`, `apps-script/Code.gs`, `live-preview.js`와 앱의 공식 채널 주소가 일치해야 한다.
2. YouTube Data API v3로 사용처를 제한한 키를 교회별 스크립트 속성 `YOUTUBE_API_KEY`에만 설정한다. 브라우저 설정, 소스, 시트, 로그에는 넣지 않는다. 서버는 Google API 요청 헤더로만 보낸다. 이 기능은 Apps Script의 외부 요청 권한이 필요하다. 권한 승인과 웹 앱 새 버전 게시 전에는 기존 이미지 링크가 동작한다.
3. 기존 웹 앱 URL을 유지한 채 서버 버전을 게시하고 `?live=sf` 등 해당 교회 슬러그로 JSON 응답을 확인한다. 다른 교회 요청은 `{"live":false}`여야 한다. 주보 API나 조회수는 건드리지 않는다. 승인된 웹 버전을 게시한 뒤 실제 방송의 채널과 영상 ID, 모바일 무음·재생 버튼, 종료 후 이미지, 352행의 주보 제목을 확인한다. main 병합 뒤 예약 영상 갱신으로 Pages에 공개될 수 있으므로 병합 전 배포 승인도 필요하다.

## 판정과 제한

- [실시간 검색](https://developers.google.com/youtube/data/reference/rest/v3/search/list) 결과를 빈 경우까지 한 시간 캐시한다. [검색 할당량](https://developers.google.com/youtube/data/determine_quota_cost)을 아끼기 위해 최근 업로드 10개도 후보로 쓴다. [영상 상세](https://developers.google.com/youtube/data/reference/rest/v3/videos)에서 소속·영상 ID·live·실제 시작·종료 없음·공개·임베드 가능 조건을 모두 만족하는 단일 후보만 재생한다. 목록 노출 지연, API 장애나 할당량 소진 시 실제 방송도 이미지로 보일 수 있다.
- 서버는 방송 중 20초, 미방송 90초를 캐시하며 감지된 영상은 ID로 재확인한다. 화면은 보일 때만 각각 25초와 90초 뒤 재조회한다. 동시 조회 중에는 3초 뒤 다시 확인하며 마지막 확인 시각에서 60초가 지나면 재생을 중단한다. 기기 시계가 크게 다르면 안전하게 이미지를 유지한다.
- [YouTube 플레이어 요건](https://developers.google.com/youtube/terms/required-minimum-functionality)에 따라 16:9 공간의 높이가 200px 미만이면 이미지 링크를 유지한다. 절반 넘게 보일 때 무음 재생을 시도하고 [자동 재생 제한](https://developers.google.com/youtube/iframe_api_reference#onAutoplayBlocked)에는 재생 버튼을 제공한다.

## 시험과 복구

`node --test tests/*.test.js`로 서버·화면 상태를 검증한다. `sermon-title.yml`의 로컬 HTTP와 Chrome 단계는 가상 응답으로 `tests/sermon-title.cjs`와 `tests/live-preview.cjs`를 실행한다. 실제 YouTube 전송과 실물 기기는 별도 확인 대상이다.

아직 게시 전이면 PR을 병합하지 않는다. 게시 후에는 해당 서버의 이전 배포 버전을 복원하고 PR 변경을 되돌린 브랜치를 검증한 뒤 승인된 Pages 버전으로 복원한다. 주보, 시트, 영상 목록의 데이터 복구는 필요 없다.
