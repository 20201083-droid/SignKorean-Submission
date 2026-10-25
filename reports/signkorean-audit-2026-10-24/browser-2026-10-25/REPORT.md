# SignKorean 실제 브라우저 최종 검수 보완

검수일: **2026-10-25 (Asia/Seoul)**. 브랜치 feature/ui-redesign, 기존 HEAD 4292142.
본 문서는 2026-10-24의 VM 모의 이벤트 검수를 대체하지 않고, 미검증이었던 실브라우저 실행 결과를 보완합니다.

## 실행 환경과 증거

- **실제 브라우저 렌더링 성공**. ChatGPT in-app browser에서 http://127.0.0.1:8765/ 접속.
- Python HTTP 서버는 프로젝트 루트 대신 비밀정보가 제외된 dist만 127.0.0.1에 제공합니다.
- dist의 index.html/app.js/theme.css/learn.css/street-content.js/i18n.js가 현재 소스와 모두 해시 일치함을 확인했습니다.
- HTTP origin은 기존 file:// 앱 저장소와 별개입니다. 첫 접속 시 신규 온보딩이 나타났고, 테스트 데이터는 이 origin에만 생성했습니다.
  기존 file:// 탭·학습 기록을 읽거나 삭제하지 않았습니다. 별도 OS/브라우저 프로필 자체를 만든 것은 아니며 **origin 단위 저장소 분리**입니다.
- 버튼은 브라우저 Playwright locator로 실제 클릭했습니다. 이번에는 앱 함수를 직접 실행하거나 DOM 이벤트를 주입하지 않았습니다.
- 학습 기록 보존은 화면의 진행 수량, learned 수, Saved 수, Needs practice와 재실행 화면으로 확인했습니다.
  숨겨진 localStorage를 직접 열어 전체 레코드를 비교한 것은 아닙니다.
- 기존 46개 자동 테스트를 반복하지 않았습니다. 기존 APK 성공 결과를 유지하며 이번에는 새 빌드를 반복하지 않았습니다.
- 콘솔 error/warn 관찰 결과는 빈 목록이었습니다. 실제 폰은 adb devices -l 결과 연결 0대입니다.

## 화면 캡처

**실제 캡처 52회**, 그중 **40개를 화면별 갤러리에 선별**했습니다.

[실제 스크린샷 갤러리](gallery.html) · [결과 JSON](results.json)

브라우저가 반환한 원본 JPEG를 그대로 저장했습니다. 생성 이미지·정적 HTML 스냅샷이 아니며, 크롭·화질 보정·리사이즈를 하지 않았습니다.
CSS 뷰포트 390×844와 320×568로 검수했고, 320×568은 DOM clientWidth/clientHeight도 확인했습니다.
원본 캡처 반환 픽셀 크기는 390×843, 320×568, 일부 초기/뷰포트 전환 시 390×679 또는 263×568입니다.
**모든 이미지가 정확히 390×844 픽셀이라고 주장하지 않습니다.** 갤러리에 각 파일의 실제 픽셀 치수를 표시했습니다.
갤러리는 이미지 표시 과정에서 CSS 너비만 조절하며 원본 JPEG는 유지합니다.
초기 전환 중 목록/교체 팝업이 찍힌 18/36/38번 캡처는 정상 사진의 증거로 사용하지 않았고,
실제 사진은 46/47/48번으로 다시 캡처했습니다. 09번 초기 홈 히어로는 로딩 중이었으며, 로딩 완료 후 50번에서 사진을 확인했습니다.

## 온보딩 판정 정정

이전 보고서의 유일한 FAIL은 **오류에서 제외하고 PASS로 정정**합니다.
4단계 완료 버튼이 Start learning이고 기존 app.js의 onboard-next는 startSession을 호출합니다.
실제 브라우저에서도 정상적으로 1 of 10 학습이 시작됩니다. 따라서 홈으로 가야 한다는 이전 검수 기대가 현재 의도와 맞지 않았습니다.
앱 동작은 수정하지 않았습니다. 이전 results.json은 당시 검수 이력으로 보존합니다.

## 이번 검수 결과

| PASS | FAIL | NOT TESTED | PROTOTYPE | 합계 |
|---:|---:|---:|---:|---:|
| 26 | 4 | 5 | 5 | 40 |

FAIL 4건은 모두 **P2 UI/안내 문제**이며 P0/P1은 이번 실행 범위에서 발견되지 않았습니다.
PROTOTYPE 5건은 이전 소스 검수 분류를 이월한 것이며 실서비스 테스트가 완료된 것이 아닙니다.
이번 건수는 이전 VM 35건 및 npm 46개와 서로 다른 집계이므로 합산하지 않습니다.

| 화면 | 실제 수행/확인 동작 | 관찰된 결과 | 상태 | 캡처 |
|---|---|---|---|---|
| 브라우저 | 로컬 HTTP 접속 | 실제 앱 실행. dist의 6개 웹 소스가 현재 원본과 해시 일치 | PASS | [화면](screenshots/50-home-loaded.jpg) |
| 저장소 | 새 HTTP origin에서 시작 | 첫 실행 온보딩 표시. 기존 file:// 탭/저장소 미조작 | PASS | [화면](screenshots/01-onboarding.jpg) |
| 온보딩 | 4단계 및 Start learning | 실제 학습 1/10 진입. CTA에 맞는 의도된 동작으로 재판정 | PASS | [화면](screenshots/04-tutorial.jpg) |
| 홈 | 카테고리 선택 및 See all | 6개 상황/3개 종류 화면 이동 | PASS | [화면](screenshots/16-categories.jpg) |
| 수량 | Food total/ready | 포장 known 1개 후 9 total / 8 ready로 구분 | PASS | [화면](screenshots/10-food-list.jpg) |
| 수량 | Shopping 시작/완료 | 7개 전부 known 후 7/7, ready 0 표시 | PASS | [화면](screenshots/15-category-complete.jpg) |
| 학습 | 개별 카드 선택·세션 교체 | 선택 간판으로 시작. 교체 확인 노출 | PASS | [화면](screenshots/12-session-confirm.jpg) |
| 학습 | 첫 카드 뜻 숨김 | 사진과 조작 버튼만 표시. 별도 의미/번역 영역 없음 | PASS | [화면](screenshots/05-learning.jpg) |
| Meaning | 열기·닫기 | 열면 뜻 노출, 닫으면 1/10 그대로·Undo 비활성 | PASS | [화면](screenshots/06-meaning.jpg) |
| 학습 | Next sign | 1/10에서 2/10으로 실제 전환 | PASS | [화면](screenshots/07-context-expanded.jpg) |
| 학습 | Undo | 2/10에서 1/10 복원, Last choice undone 안내 | PASS | [화면](screenshots/05-learning.jpg) |
| 학습 | I know this | 팝업 없이 2/10 이동, 이후 결과 known 집계 | PASS | [화면](screenshots/15-category-complete.jpg) |
| Saved | 북마크 추가 | 영업 중 저장, 언어 전환/새로고침 후 1개 유지 | PASS | [화면](screenshots/29-saved.jpg) |
| Saved | 북마크 해제 | 0 saved 및 빈 목록으로 전환 | PASS | [화면](screenshots/35-saved-empty.jpg) |
| Meaning | Context & example 펼침 | 실제 details 열림, 장소 및 문화 설명 표시 | PASS | [화면](screenshots/49-place-context-verified.jpg) |
| Meaning | 320×568 스크롤 | End 키로 내부 스크롤. Next 버튼 y498~552로 화면 안 유지 | PASS | [화면](screenshots/20-small-meaning-expanded.jpg) |
| 복습 | again 후 Needs practice | 서울역이 복습 목록에 나타남 | PASS | [화면](screenshots/30-needs-practice.jpg) |
| 학습 완료 | Shopping 끝까지 진행 | 7개 완료, known 7 / again 0, 결과 화면 | PASS | [화면](screenshots/15-category-complete.jpg) |
| 사진 | 실사 5개 로딩 | 5개 실제 카드 렌더링. 4개 complete/naturalWidth 확인, 서울역 캡처 확인 | PASS | [화면](screenshots/48-seoul-station-verified.jpg) |
| 음성 | 실사에 Listen | 올리브영에서 음성 미제공 안내. 잘못된 다른 MP3 재생 없음 | PASS | [화면](screenshots/14-daiso-photo.jpg) |
| 다국어 | en→ja→zh-Hans→en | 학습/Meaning/설정 UI와 설명 즉시 변경 | PASS | [화면](screenshots/26-chinese-expanded.jpg) |
| 다국어 | 새로고침·기록 보존 | 중국어 유지, learned 9 및 북마크 1 유지. 온보딩 반복 없음 | PASS | [화면](screenshots/28-chinese-home.jpg) |
| Profile | Profile 및 Preferences 이동 | 각 화면 실제 렌더링 및 언어 선택 | PASS | [화면](screenshots/52-profile-loaded.jpg) |
| CJK | 작은 화면 글꼴/줄바꿈 표본 | 일본어 설정·중국어 Meaning에서 글리프 정상, 해당 캡처에서 가로 넘침 없음 | PASS | [화면](screenshots/45-small-japanese-verified.jpg) |
| 음성 | 영업 중 Listen 직접 클릭 | Loading/Stop 상태 후 Listen 복귀, 관찰된 콘솔 오류 없음. 청취 판정 제외 | PASS | [화면](screenshots/39-audio-playback.jpg) |
| 출처 | Photo source & license 펼침 | Narubaru7·원본 링크·CC BY-SA 4.0 표시 | PASS | [화면](screenshots/37-photo-license.jpg) |
| 사진 | 가로형 사진의 여백·다이소 글자 크기 | P2: 가로형 실사는 상하 빈 공간이 큼. daiso 로고가 작아 기본 카드의 판독성이 낮음 | FAIL | [화면](screenshots/51-oliveyoung-verified.jpg) |
| Saved | 320×568 빈 목록 버튼 | P2: Start learning bottom=507, scroll bottom/nav top=498. 초기 위치에서 하단 약9px 잘림 | FAIL | [화면](screenshots/41-small-saved.jpg) |
| 다국어 | 음성 설정 보조 문구 | P2: ja/zh에서도 20 / 25 signs · downloaded audio가 영어로 남음. 일부 발음 aria-label도 영어 | FAIL | [화면](screenshots/32-preferences-chinese.jpg) |
| 완료 | 클라우드 저장 안내 | P2: Save your progress across devices. Sign in 문구에 데모 한정이 바로 표시되지 않음 | FAIL | [화면](screenshots/15-category-complete.jpg) |
| 기기 | 실제 스피커 출력 | 실제 청취 장비 검증 안 함 | NOT TESTED | — |
| 갤럭시 | 실제 터치/스와이프·안전 영역·하드웨어 뒤로가기 | adb 연결 기기 없음 | NOT TESTED | — |
| 브라우저 | 드래그 스와이프 | 이번 실브라우저 검수는 버튼 위주. 실제 드래그는 미실행 | NOT TESTED | — |
| 음성 | Typecast 20개 모두 실제 디코딩/청취 | 브라우저 직접 Listen은 영업 중 1개만. 기존 파일 연결 검증은 이전 자동 테스트 근거 | NOT TESTED | — |
| 콘텐츠 | 25개 모두 모바일 육안 판독 | 실사5개와 일부 AI카드 표본만 검수. 전체 사진의 완전한 가독성 보증 아님 | NOT TESTED | — |
| 로그인 | 실제 인증·클라우드 동기화 | 이전 소스 검수상 데모/로컬 상태. 이번 실브라우저에서 외부 서비스 완성을 확인한 것이 아님 | PROTOTYPE | — |
| 다운로드 | 파일 다운로드/삭제 관리 | 이전 소스 검수상 데모/로컬 상태. 이번 실브라우저에서 외부 서비스 완성을 확인한 것이 아님 | PROTOTYPE | — |
| 알림 | 예약된 OS 알림 | 이전 소스 검수상 데모/로컬 상태. 이번 실브라우저에서 외부 서비스 완성을 확인한 것이 아님 | PROTOTYPE | — |
| 신고 | 외부 서버 전송 | 이전 소스 검수상 데모/로컬 상태. 이번 실브라우저에서 외부 서비스 완성을 확인한 것이 아님 | PROTOTYPE | — |
| 약관 | 정식 법률 문서 | 이전 소스 검수상 데모/로컬 상태. 이번 실브라우저에서 외부 서비스 완성을 확인한 것이 아님 | PROTOTYPE | — |

## 발견한 P2 문제

1. **가로형 실사 카드의 큰 상하 여백과 일부 간판의 작은 크기.** OLIVE YOUNG·우체국 사진은 전체 보존으로 글자 크기가 작습니다.
   daiso는 넓은 거리 사진에서 옥상 로고가 작아 기본 카드만으로 읽기 어렵습니다. 로딩 오류나 사진 잘못 연결은 아닙니다.
2. **320×568 Saved 빈 목록 CTA 일부 잘림.** 버튼 y459~507, 스크롤 하단과 내비게이션 상단 y498.
   초기 위치에서 약9px가 스크롤 영역 아래로 잘립니다. 스크롤이 필요한 사용성 문제이며 화면 전환 자체가 막히지는 않습니다.
3. **음성 설정의 일부 영어 잔존.** ja/zh-Hans에서 20 / 25 signs · downloaded audio가 영어로 남습니다.
   Listen 접근성 이름 일부도 영어로 남지만 화면의 듣기 버튼과 핵심 설명은 번역됩니다.
4. **완료 화면의 클라우드 저장 문구가 데모임을 충분히 알리지 않음.**
   Save your progress across devices. Sign in 문구는 실제 동기화가 있는 서비스처럼 오해할 여지가 있습니다.
   Profile에는 데모/기기 내 저장 안내가 표시되므로 안내의 일관성 문제입니다.

요청한 수정 범위는 명백한 P0/P1만이므로 앱 소스·UI·데이터·음성을 수정하지 않았습니다.
Git Commit/Push도 하지 않았습니다.

## 갤럭시에서 남은 확인

- 테스트용 기기/별도 프로필에 기존 APK 설치 후 실행·재실행·하드웨어/제스처 뒤로가기.
- 실제 손가락 스와이프, 카드 스택과 모션, 안전 영역 및 글자 확대.
- Typecast 20개를 모두 실제 청취하여 한국어 간판과 일치 여부. 브라우저에서는 영업 중 1개만 재생 상태/종료 복귀를 관찰했습니다.
- 나머지 25개 전체 사진의 모바일 판독성. 이번 실브라우저 육안 검수는 실사 5개와 일부 AI 카드 표본입니다.
- 320×568 Saved의 스크롤 후 CTA 전체 접근 여부와 일본어/중국어 장문 화면 추가 점검.
- 실제 스피커 출력, 진동, 오프라인 상태 전환은 실기기에서 확인해야 합니다.
- 로그인/동기화/다운로드 관리/예약 알림/신고 전송/정식 약관은 시제품 기능으로 유지하고 정상 외부 서비스로 판정하지 않습니다.

[기존 수동 체크리스트](../MANUAL-CHECKLIST.md)를 사용하되 온보딩 완료 후 학습 진입은 정상 기대 결과로 바꿔 적용하세요.

## 로컬 실행 방법

현재 이 검수를 위해 띄운 loopback 서버가 8765 포트에서 동작합니다. 서버가 종료된 경우 프로젝트 경로에서:

```powershell
python -m http.server 8765 --bind 127.0.0.1 --directory dist
```

http://127.0.0.1:8765/ 로 접속합니다. 이미 포트가 사용 중이면 같은 서버를 중복 실행하지 마세요.
개인 데이터가 있는 프로젝트 루트 전체를 서버로 제공하지 마세요. 새 테스트 브라우저 프로필 또는 별도 origin에서만 기록을 만드세요.
기존 브라우저/앱 저장소는 초기화하지 않습니다.
