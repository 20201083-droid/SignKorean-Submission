# SignKorean UI 기능 검수 보고서

> 2026-10-25 보완: [실제 브라우저 결과·스크린샷 갤러리](browser-2026-10-25/REPORT.md)를 확인하세요. 아래는 10월 24일 VM 검수 이력입니다. 온보딩 완료 후 Start learning에 따른 학습 진입은 정상 의도로 재판정하여 당시 FAIL을 정정했습니다. 실제 스크린샷 0장이라는 아래 설명도 당시 기준이며, 보완 검수에서는 52회 캡처했습니다.

검수일: 2026-10-24 (Asia/Seoul). 경로 C:/path/to/SignKorean, 브랜치 feature/ui-redesign, HEAD 4292142.

## 결론과 검증 범위

기존 자동 회귀 테스트 **46/46 PASS**. 별도 기능 검수 **35건: PASS 22 / FAIL 1 / NOT TESTED 7 / PROTOTYPE 5**.
두 건수는 다른 집계입니다. 회귀 테스트에는 API 생성기 모의 테스트도 포함되며, 실제 API를 호출하지 않았습니다.

별도 검수는 앱의 실제 app.js 이벤트 핸들러를 Node VM에서 실행했습니다. 버튼 클릭과 포인터 이벤트를 호출하고,
세션·평가·복습일·북마크·언어 값을 실행 전후 비교했습니다. DOM과 Audio는 모의 객체이며
브라우저의 실제 클릭·레이아웃·미디어 재생을 확인한 것으로 해석하면 안 됩니다.
모든 테스트 저장소는 메모리 Map이며 사용자 브라우저 localStorage를 읽거나 초기화하지 않았습니다.
실제 팝업 details 펼침, 폰트, 스크롤, CSS 잘림, 실제 터치는 NOT TESTED입니다.

현재 file:// 페이지는 브라우저 도구 접근 제한이 있어 직접 렌더링과 캡처를 수행하지 않았습니다.
adb devices -l 결과 연결 기기 0대입니다. 갤럭시 테스트를 수행하지 않았습니다.

## 결과물

- [화면 안내 갤러리](gallery.html): 주요 화면·상태 **25개 HTML 스냅샷**. 정적 문서이고 앱 저장소에 접근하지 않습니다.
- **실제 UI 스크린샷: 0장**. HTML 스냅샷을 스크린샷으로 취급하지 않습니다. 기존 스크린샷 갤러리는 이번 범위에서 찾지 못했습니다.
- [상세 실행 결과 JSON](results.json)
- [수동·갤럭시 체크리스트](MANUAL-CHECKLIST.md)
- 재현: 프로젝트에서 `node scripts/audit-ui.cjs`. 갤러리와 results.json을 재생성합니다.
- 앱 소스 변경 없음. 검수 스크립트와 보고서만 신규 추가. Android 빌드가 dist 및 native 번들을 갱신합니다.
- Commit / Push / 브랜치 변경 없음. 프로젝트 내 Lookout-Windows 폴더·ZIP은 이 앱 검수에서 제외했습니다.

## 판정 기준

PASS는 해당 행의 자동 실행·assertion 범위만 확인한 것입니다.
FAIL은 명시한 예상 결과와 실제 실행 결과가 다른 경우입니다.
NOT TESTED는 도구·장치 제약으로 실행하지 않은 항목입니다.
PROTOTYPE은 화면/설정 상태는 존재하지만 외부 서비스는 구현되지 않은 항목입니다.

| 화면 | 실행한 동작 | 예상 결과 | 실제 결과 | 판정 | 방법 |
|---|---|---|---|---|---|
| 온보딩 | 다음 → 이전 | 2단계 후 1단계로 복귀 | 해당 조건의 assertion 통과 | PASS | VM 실행·상태 비교 |
| 온보딩 | 일본어 선택·저장 | ja 저장, 즉시 번역 | 해당 조건의 assertion 통과 | PASS | VM 실행·상태 비교 |
| 온보딩 | 4단계 완료 → 홈 | 홈 화면으로 이동 | onboardDone=true, session=10 cards, screen=learn: 홈 대신 즉시 학습 시작 | FAIL (P2) | VM 실행·상태 비교 |
| 온보딩 | 완료 후 재실행 | 온보딩 반복 없음 | 해당 조건의 assertion 통과 | PASS | VM 실행·상태 비교 |
| 학습 | 첫 카드 | 영어 뜻 숨김, 일반 세션 10개 | 해당 조건의 assertion 통과 | PASS | VM 실행·상태 비교 |
| 학습 | 왼쪽 스와이프 | Meaning 표시, 평가 없이 index 유지 | 해당 조건의 assertion 통과 | PASS | VM 실행·상태 비교 |
| Meaning | Context & example 펼침 | 네이티브 details가 열리고 설명 스크롤 | details HTML과 텍스트 존재는 확인. 실제 브라우저 펼침·스크롤 미실행 | NOT TESTED | 미실행 |
| 학습 | 팝업 닫기 | 평가 없이 현재 카드로 복귀 | 해당 조건의 assertion 통과 | PASS | VM 실행·상태 비교 |
| 학습 | Meaning → Next sign | again 기록·복습일·다음 카드 | 해당 조건의 assertion 통과 | PASS | VM 실행·상태 비교 |
| 학습 | Undo | 이전 카드·평가·복습일 복원 | 해당 조건의 assertion 통과 | PASS | VM 실행·상태 비교 |
| 학습 | 오른쪽 스와이프 | known 기록·이동 | 해당 조건의 assertion 통과 | PASS | VM 실행·상태 비교 |
| Saved | 북마크 → Saved → 상세 → 해제 | 저장·상세·해제 반영 | 해당 조건의 assertion 통과 | PASS | VM 실행·상태 비교 |
| 홈 | 중단 → Resume | 세션·인덱스 유지 | 해당 조건의 assertion 통과 | PASS | VM 실행·상태 비교 |
| 학습 | 마지막 카드까지 known으로 완료 | 결과 화면 및 10개 평가 | 해당 조건의 assertion 통과 | PASS | VM 실행·상태 비교 |
| 홈 | See all | 상황 6개·종류 3개 | 해당 조건의 assertion 통과 | PASS | VM 실행·상태 비교 |
| 카테고리 | 6개 상황 및 3개 종류를 시작 | 목록 수량과 학습 카드 소속 일치 | 해당 조건의 assertion 통과 | PASS | VM 실행·상태 비교 |
| 카테고리 | 개별 선택·세션 교체 확인 | 선택 카드로 시작, 이전 평가 유지 | 해당 조건의 assertion 통과 | PASS | VM 실행·상태 비교 |
| Saved | again 평가 후 Needs practice | 해당 카드가 복습 목록에 포함 | 해당 조건의 assertion 통과 | PASS | VM 실행·상태 비교 |
| 다국어 | en/ja/zh-Hans 전환 및 재실행 | 언어 유지, 이벤트·북마크·복습 보존 | 해당 조건의 assertion 통과 | PASS | VM 실행·상태 비교 |
| 설정 | 읽기 수준·로마자·진동·관심 분야 변경 | 설정이 저장되고 재실행 후 유지 | 해당 조건의 assertion 통과 | PASS | VM 실행·상태 비교 |
| Profile | 설정·알림·다운로드·개인정보·도움말 이동 | 각 화면 전환 정상 | 해당 조건의 assertion 통과 | PASS | VM 실행·상태 비교 |
| 발음 | 실제 manifest의 20개 ID에 Listen 이벤트 실행 | 각 ID 전용 MP3 경로와 play 호출 | 20/20 matching paths; Audio API mocked (no actual decoding) | PASS | VM 실행·상태 비교 |
| 발음 | 전용 음성이 없는 실사 5개 Listen | 다른 음성 미호출·안내 | 해당 조건의 assertion 통과 | PASS | VM 실행·상태 비교 |
| 로그인 | Google 데모 로그인 실행 | 데모 계정만 로컬 저장 | 해당 조건의 assertion 통과 | PASS | VM 실행·상태 비교 |
| 로그인 | 실제 인증·클라우드 동기화 | 실제 서비스 동작 | 계정 문자열만 로컬 저장. 인증 요청·서버 동기화 없음 | PROTOTYPE | 소스 확인·관련 화면 이동 |
| 다운로드 | 팩 다운로드·삭제 | 실제 서비스 동작 | downloads 배열의 상태 변경. 번들 사진·음성을 실제 다운로드/삭제하지 않음 | PROTOTYPE | 소스 확인·관련 화면 이동 |
| 알림 | 예약 알림 발송 | 실제 서비스 동작 | 설정 상태 저장만 구현. OS 알림 요청·스케줄러 없음 | PROTOTYPE | 소스 확인·관련 화면 이동 |
| 문제 신고 | 외부 전송 | 실제 서비스 동작 | reports 배열에만 저장. 실제 전송 없음 | PROTOTYPE | 소스 확인·관련 화면 이동 |
| 개인정보 | 약관·개인정보 정책 | 실제 서비스 동작 | 미완성 문서 안내 팝업 | PROTOTYPE | 소스 확인·관련 화면 이동 |
| 전체 UI | 390×844 및 320×568 실제 레이아웃·스크린샷 | 실제 렌더링/장치 동작 확인 | file:// 브라우저 도구 접근 제한; adb 연결 기기 없음 | NOT TESTED | 미실행 |
| 다국어 | 일본어·중국어 글꼴 및 줄바꿈 육안 검수 | 실제 렌더링/장치 동작 확인 | file:// 브라우저 도구 접근 제한; adb 연결 기기 없음 | NOT TESTED | 미실행 |
| 학습 | 실제 터치 스와이프·애니메이션·하단 고정 버튼 | 실제 렌더링/장치 동작 확인 | file:// 브라우저 도구 접근 제한; adb 연결 기기 없음 | NOT TESTED | 미실행 |
| 사진 | 모바일 25개 사진의 가독성·크롭·로딩 | 실제 렌더링/장치 동작 확인 | file:// 브라우저 도구 접근 제한; adb 연결 기기 없음 | NOT TESTED | 미실행 |
| 발음 | 실제 브라우저 미디어 디코딩 및 스피커 청취 | 실제 렌더링/장치 동작 확인 | file:// 브라우저 도구 접근 제한; adb 연결 기기 없음 | NOT TESTED | 미실행 |
| 갤럭시 | 설치·재실행·안전 영역·뒤로가기 | 실제 렌더링/장치 동작 확인 | file:// 브라우저 도구 접근 제한; adb 연결 기기 없음 | NOT TESTED | 미실행 |

## 발견 문제와 우선순위

- **P2 / 온보딩 완료 후 목적지 불일치**: 새 사용자로 4단계 완료 버튼을 누르면 onboardDone=true가 저장되고
  10개 세션이 만들어져 학습 화면으로 즉시 이동합니다. 이번 검수의 예상은 홈 이동이었습니다.
  `app.js`의 onboard-next가 startSession을 호출하는 동작이며, 학습 진행 자체는 가능합니다.
  현재 CTA가 Start learning이므로 기존 설계와 이번 기대의 차이일 수 있습니다. 홈 이동을 원하는지 제품 흐름 결정이 필요합니다.
  별도 재현: 온보딩 1→2→3→4→완료, 실제 screen=learn. 검수 단계이므로 수정하지 않았습니다.
- **P0/P1: 이번 실행 범위에서 확인된 오류 없음**. 실제 기기·브라우저 미검증 구간에 오류가 없다는 뜻은 아닙니다.
- 클라우드 로그인·파일 다운로드 관리·OS 알림·신고 서버 전송·정식 약관은 PROTOTYPE으로 별도 분류했습니다.

## 기존 자동 테스트가 확인한 추가 근거

- prototype-smoke: 좌·우 포인터 이벤트, 정답 숨김, Meaning 닫기, Next sign, Undo, quick retry, 10개 세션 완료, 요약.
- place-learning: 카테고리 분류, total/ready 구분, 다른 세션 교체, 선택 카드 학습, 기존 이벤트·저장 보존, preview 저장소 격리.
- i18n: 25개 카드의 존재하는 설명 필드 번역 검사 및 ja/zh-Hans Meaning 출력, 문화/장소 설명, 언어 재실행·기록 보존.
- prototype-audio: Audio mock의 play/stop/buffer/error/overlap 및 누락 파일 안내. **실제 음성 디코딩/청취 아님**.
- content-assets: 원래 20개 이미지와 Typecast MP3 해시·바이트·텍스트 매칭, 실사 5개 출처·원본 해시.
- android-bundle: 정적 소스·미디어 번들 및 비밀정보 제외 검사.

## Android 빌드·번들

`npm run android:build` **BUILD SUCCESSFUL in 43s**.
APK: `android/app/build/outputs/apk/debug/app-debug.apk`.
ZIP 내부 **사진 25개, 은경 MP3 20개, .env 항목 0개** 확인.
index.html, app.js, theme.css, learn.css, street-content.js, i18n.js **6개 모두 현재 원본과 내용 일치** 확인.
설치·실행·갤럭시 미디어 재생은 미검증입니다.
빌드 경고: SDK XML 도구 버전 차이, flatDir, overridePathCheck 실험 옵션. 빌드는 성공했습니다.

## 갤러리 화면 설명

- [온보딩 1](screens/onboarding-1.html): 언어 선택, 서비스 소개. HTML 정적 스냅샷이며 렌더링 미검증.
- [온보딩 2](screens/onboarding-2.html): 읽기 수준 선택. HTML 정적 스냅샷이며 렌더링 미검증.
- [온보딩 3](screens/onboarding-3.html): 관심 분야 선택. HTML 정적 스냅샷이며 렌더링 미검증.
- [온보딩 4](screens/onboarding-4.html): 스와이프 연습. HTML 정적 스냅샷이며 렌더링 미검증.
- [간판 학습](screens/learn.html): 사진 퀴즈·Meaning·Known·Undo·음성. HTML 정적 스냅샷이며 렌더링 미검증.
- [Meaning](screens/meaning.html): 뜻·접힌 설명·하단 Next sign. HTML 정적 스냅샷이며 렌더링 미검증.
- [Saved 목록](screens/saved.html): 북마크·복습 필터. HTML 정적 스냅샷이며 렌더링 미검증.
- [간판 상세](screens/detail.html): 뜻·예문·출처. HTML 정적 스냅샷이며 렌더링 미검증.
- [Learn 홈](screens/home.html): 이어하기·통계·대표 카테고리. HTML 정적 스냅샷이며 렌더링 미검증.
- [학습 완료](screens/summary.html): 평가 합계·복습 안내. HTML 정적 스냅샷이며 렌더링 미검증.
- [상황별 탐색](screens/categories.html): 6개 카테고리. HTML 정적 스냅샷이며 렌더링 미검증.
- [종류별 탐색](screens/types.html): 일상·브랜드·장소 문화. HTML 정적 스냅샷이며 렌더링 미검증.
- [카테고리 목록](screens/category.html): 총수·오늘 가능 수량·개별 사진 학습. HTML 정적 스냅샷이며 렌더링 미검증.
- [세션 교체 확인](screens/conflict.html): 기존 기록 보존 안내. HTML 정적 스냅샷이며 렌더링 미검증.
- [실사 장소 설명](screens/place-meaning.html): 서울역 설명·사진 저작자·라이선스. HTML 정적 스냅샷이며 렌더링 미검증.
- [Needs practice](screens/needs-practice.html): 반복 학습이 필요한 간판. HTML 정적 스냅샷이며 렌더링 미검증.
- [학습 설정 en](screens/preferences-en.html): 언어·관심 분야·로마자·음성 설정. HTML 정적 스냅샷이며 렌더링 미검증.
- [학습 설정 ja](screens/preferences-ja.html): 언어·관심 분야·로마자·음성 설정. HTML 정적 스냅샷이며 렌더링 미검증.
- [학습 설정 zh-Hans](screens/preferences-zh-Hans.html): 언어·관심 분야·로마자·음성 설정. HTML 정적 스냅샷이며 렌더링 미검증.
- [Profile](screens/profile.html): 기기 내 기록·설정·게스트. HTML 정적 스냅샷이며 렌더링 미검증.
- [Notifications](screens/notifications.html): 설정 화면: 실제 서비스 여부는 결과표 참고. HTML 정적 스냅샷이며 렌더링 미검증.
- [Offline downloads](screens/downloads.html): 설정 화면: 실제 서비스 여부는 결과표 참고. HTML 정적 스냅샷이며 렌더링 미검증.
- [Privacy &amp; data](screens/privacy.html): 설정 화면: 실제 서비스 여부는 결과표 참고. HTML 정적 스냅샷이며 렌더링 미검증.
- [Help](screens/help.html): 설정 화면: 실제 서비스 여부는 결과표 참고. HTML 정적 스냅샷이며 렌더링 미검증.
- [로그인 데모](screens/login.html): 실제 인증·클라우드 동기화 없음. HTML 정적 스냅샷이며 렌더링 미검증.
