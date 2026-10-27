# SignKorean — 읽기 수준 맞춤 학습 및 Android 학습 알림

검수일: 2026-10-27. 작업 브랜치: `feature/personalized-learning-reminders`.
기준: 문구 정리 완료 커밋 `66812c3`. 안정 버전 `release/v1.0-demo` / `v1.0.0-demo` 및 기존 기능 브랜치는 변경하지 않았습니다.

## A. 읽기 수준별 맞춤 학습

| 난이도 | 활성 카드 수 |
|---|---:|
| Beginner | 34 |
| Intermediate | 61 |
| Advanced | 25 |
| 합계 | 120 |

- 어휘의 친숙함, 장소·행동의 구체성, 서비스 맥락, 문화적 어휘, 복합 안내의 난도를 함께 검토했습니다. 글자 수만으로 자동 분류하지 않았습니다. 분류는 학습 추천을 위한 편집 기준이며 공인 한국어 능력 등급을 의미하지 않습니다.
- 120개 카드별 난이도와 근거는 [difficulty-review.md](difficulty-review.md)에 기록했습니다. 보관 카드 60개는 활성화하지 않았습니다.
- 기존 복습 예정 카드와 순서는 그대로 우선합니다. 새 카드에서는 기존 관심 카테고리 우선순위를 유지하고, 해당 추천군 안에서 수준별 정렬을 적용합니다.
- 수준 0: Beginner → Intermediate → Advanced.
- 수준 1: Intermediate → Beginner와 Advanced 교차 배치.
- 수준 2: Advanced → Intermediate → Beginner.
- 카테고리 학습에도 같은 규칙이 적용됩니다. 개별 카드를 직접 선택하면 난이도와 관계없이 그 카드부터 시작합니다.
- 일반 학습은 최대 10개 목표 카드입니다. 기존의 모름 카드 재연습 삽입은 그대로입니다. 모든 수준×6개 카테고리에서 중복 없는 10개씩 두 세션으로 20개를 학습하는 자동 테스트가 통과했습니다.
- 설정의 읽기 수준 변경은 즉시 저장되지만 진행 중인 세션을 바꾸지 않습니다. 새 세션부터 반영됩니다. 기존 온보딩 4단계와 선택 문구를 유지했습니다.
- 수준에 따라 바뀌는 것은 추천 순서이며, 기존 뜻·문화 설명·이미지·음성은 바꾸지 않았습니다.

### 동일 조건 첫 10장 비교 — 실제 앱 로직의 자동 실행 결과

온보딩 완료, 학습 기록·복습 예정 없음, 관심 카테고리 6개 모두 선택, 동일 날짜 조건입니다.

| 수준 | 추천 순서 |
|---|---|
| 0 | 포장 → 영업 중 → 셀프 → 출구 → 약국 → 입구 → 금연 → 베이커리 → 비빔밥 → 커피숍 |
| 1 | 환승 → 무인 → 출입 금지 → 매진 → 한복 대여 → 기념품 → 환전 → 빈대떡 → 칼국수 → 흑돼지 |
| 2 | 주문하는 곳 → 음식 받는 곳 → 예약석 → 이비인후과 → 관광안내소 → 관계자 외 출입 금지 → 음식물 반입 금지 → 취사 금지 → 일방통행 → 보행자 전용 |

[원본 비교 데이터](recommendation-comparison.json). 세 수준의 추천 카드와 순서가 실제로 다릅니다. 복습 예정 카드가 있으면 그 카드가 먼저 등장하므로 일부 결과가 같을 수 있습니다.

### 저장 호환성

기존 `signkorean-prototype-v1`의 `level: 0/1/2`를 재사용합니다. 언어·북마크·events·due·streaks·진행 중 session을 초기화하거나 재계산하지 않습니다. 설정 안내는 네 언어를 지원합니다.

## B. Android 학습 알림

- 공식 `@capacitor/local-notifications@8.3.1`을 고정 설치했습니다. 현재 Capacitor core/android `8.5.3`과 호환되며 Gradle 컴파일과 APK 포함을 확인했습니다.
- [공식 문서](https://capacitorjs.com/docs/apis/local-notifications)의 예약·권한·채널·상태 조회·클릭 이벤트 API를 사용합니다.
- Profile → Study reminders. ON/OFF, 시간 선택, 권한 상태, 테스트 알림, 예약 상태 확인을 제공합니다. 추가 문구는 ko/en/ja/zh-Hans로 번역했습니다.
- 기본 OFF, 제안 시간 20:00. 실제 기능 활성화 시에만 알림 권한을 요청합니다. 과거 데모 `reminders: true`만으로는 자동 예약하지 않습니다. 새 동의 상태는 `remindersVersion: 1`로 구분하며 기존 학습 데이터는 유지합니다.
- 매일 알림 ID `730001`, 테스트 알림 ID `730002`, 전용 채널 `signkorean-study`를 사용합니다. 다른 기능의 알림을 일괄 취소하지 않습니다.
- 매일 예약은 `schedule.on: {hour, minute}`, `repeats: true`, `isExactNotification: false`입니다. merged AndroidManifest에 `SCHEDULE_EXACT_ALARM` / `USE_EXACT_ALARM` 권한이 없음을 확인했습니다.
- ON 시 앱 및 채널 권한 확인 → 필요 시 사용자에게 권한 요청 → 실제 네이티브 schedule 호출 → getPending 확인 → 설정 저장. 권한 거부 또는 예약 실패를 성공으로 표시하지 않습니다.
- 시간 변경은 동일 일일 ID를 취소·교체합니다. OFF는 반복 및 테스트 ID를 취소합니다. 빠른 설정 변경은 직렬 처리합니다.
- 테스트는 약 12초 후의 단발 알림입니다. 반복 알림과 독립적이며, 테스트만으로 일일 알림을 켜거나 권한을 요청하지 않습니다. 알림 권한은 먼저 ON을 통해 허용합니다. 이미 허용된 권한이면 OFF 상태에서도 테스트할 수 있습니다.
- 앱 재실행·포커스 복귀 시 권한과 OS 예약을 조회하고, 이미 동의한 설정에 한해 없거나 시간·언어·시간대가 다른 예약을 복원합니다. 정상 예약은 중복 생성하지 않습니다.
- 외부에서 권한이 차단되면 성공한 ON으로 표시하지 않습니다. 저장된 동의가 남아 있어도 실제 예약 상태를 구분하며, 해당 설정을 끌 수 있는 버튼을 제공합니다.
- 공식 플러그인의 재부팅 복원 receiver에 앱 업데이트·시간대·기기 시각 변경 이벤트도 연결했습니다. 실제 기기에서의 복원은 아래 미검증 항목입니다.
- 알림 탭 시 기존 온보딩 완료 사용자는 Learn 홈, 미완료 사용자는 기존 온보딩으로 이동합니다. 진행 중 학습 세션·기록·북마크는 삭제하지 않습니다. Capacitor의 초기 Intent 전달과 플러그인의 retained action 이벤트를 사용합니다.
- 알림 제목은 SignKorean, 내용은 언어별 일반적인 학습 권유입니다. 실제 학습 여부를 확인한 것처럼 단정하지 않습니다.
- 브라우저·미리보기에서는 네이티브 알림을 예약하지 않고 미지원 안내 및 비활성 컨트롤을 표시합니다. 허위 성공 메시지는 없습니다.
- 인터넷·외부 서버·Firebase가 필요하지 않습니다. Android 절전·Doze·사용자 설정으로 알림이 늦어질 수 있습니다. Android에서 앱을 **강제 중지**하면 다시 실행할 때까지 알림이 중단될 수 있습니다.

## C. 검증 결과

| 검증 | 결과와 범위 |
|---|---|
| 전체 npm test | **91 PASS / 0 FAIL** — 기존 회귀+수준별 5개+알림 15개 |
| 같은 조건 세 수준 비교 | 추천 10장 차이 확인 |
| 복습·관심·카테고리·개별 카드 | 우선순위, 날짜 보존 및 직접 접근 자동 테스트 통과 |
| 카테고리 20장 전체 접근 | 3수준×6카테고리에서 중복 없는 두 세션 확인 |
| 알림 ON/OFF·권한·시간·테스트·중복 방지 | **모의 네이티브 플러그인 자동 테스트** 통과 |
| 알림 재실행·언어·시간대·탭 이동 | 모의 API/앱 통합 테스트 통과. 실제 OS 전달·콜드 스타트는 미검증 |
| 예전 데모 동의·미리보기·데이터 삭제 | 자동 예약 방지, preview 저장소 불변, 명시적 삭제 전 예약 취소 확인 |
| 브라우저 직접 조작 | 한국어 온보딩, 수준 변경, 기존 세션 이어하기, Undo, Meaning, Next sign, 북마크·Saved, 네 언어, 새로고침 저장 유지 확인 |
| 모바일 레이아웃 | 320×568 및 요청 뷰포트 390×844 확인. 도구가 저장한 큰 캡처는 390×843으로 기록됨 |
| 알림 화면 터치 영역 | 스위치 68×48, 시간 입력 48px 높이, 테스트·상태 확인 버튼 48px 이상. 영어·일본어 긴 화면은 내부 스크롤로 하단 접근 확인 |
| 실제 브라우저 캡처 | **16장**, Android 화면을 흉내 낸 이미지 아님. 알림 화면은 실제 브라우저 미지원 상태 |
| 브라우저 오류 로그 | 검수 탭에서 error/warn 없음 |
| 콘텐츠 보존 | 활성 120개(각20), 보관60. 난이도 필드 외 기존 카드 및 학습 번역 데이터 동일 |
| 음성 보존 | Typecast MP3 20개, Android 한국어 TTS 100개 경로 유지. 실제 스피커 출력은 이번 미검증 |
| APK | debug **BUILD SUCCESSFUL**, 네이티브 플러그인 및 최신 웹 소스 일치 확인 |
| 서명/패키지 | com.signkorean.app 및 기존 debug 인증서 유지. 실제 Galaxy 업데이트 설치는 이번 미검증 |
| Galaxy S22+ | 연결된 adb 기기 없음. **알림 수신·실기기 터치·실제 발음 출력 NOT TESTED** |

실행 로그: [전체 테스트](test-results.txt), [Android 빌드](android-build.txt), [콘텐츠 보존 검증](content-verification.json), [APK 검증](verification.json).

### APK

- 경로: `android/app/build/outputs/apk/debug/app-debug.apk`
- 크기: 99,992,486 bytes (약 95.4 MiB)
- SHA-256: `ece179811871f708c90c15214301be6ae634ad8aac0ab932b7490025d44364aa`
- 소스 커밋: `5d39113b768508e82ec54caeb0e1d9b67b6356ef`
- 서명 인증서 SHA-256: `5144b3d8962dda38d2a5bea130f2f573d0275856fe062b7c28f8c333ae5385b6`
- 기존 외부 V1.0 백업 APK 해시 `a8fba3d454d78b451cc9db91faecef4a405707271607c70d67c16179fd97d6e2` 보존 확인.

### 주요 변경 파일

- `street-content.js`: 활성 카드 120개의 편집 난이도 메타데이터만 추가.
- `app.js`: 추천 정렬·수준 안내·알림 설정/이벤트 연결. 기존 평가·음성·Undo 로직은 유지.
- `reminders.js`: Android 알림 예약·상태 확인·동기화 컨트롤러.
- `i18n.js`: 네 언어 수준 안내와 알림 UI 리소스. 간판 학습 번역은 동일.
- `index.html`, `theme.css`: 알림 스크립트/벨 아이콘 및 해당 화면에만 적용한 터치 영역 스타일. 기존 안전 영역은 유지.
- `package.json`, `package-lock.json`, Android Gradle 연결 파일, `AndroidManifest.xml`, `ic_stat_signkorean.xml`: 공식 플러그인·일반 알림·복원·상태 표시 아이콘.
- `scripts/build-web.mjs`, `scripts/serve-photo-review.mjs`: 새 런타임 스크립트를 명시적 배포/검수 허용 목록에 포함.
- `tests/personalized-learning.test.mjs`, `tests/reminders.test.mjs`, 기존 번들·음성·smoke·문구 테스트: 실제 새 기능에 맞춘 회귀 검증.

### 커밋 및 보존

- `f1db583`: 난이도 검토, 수준별 추천, 설정 안내 및 수준 테스트.
- `5d39113`: 실제 Android 알림 플러그인 연결, UI·다국어·예약 및 통합 테스트.
- 검수 자료는 별도 문서 커밋으로 보존합니다. 이 기능 브랜치만 Push하며 병합·Force Push·기존 이력 변경을 하지 않습니다.
- `.env`, API 키, APK, node_modules, 빌드 캐시, Lookout 폴더/ZIP 및 기존 무관한 `scripts/download-tool.ps1`은 커밋 대상에서 제외했습니다.

## 갤럭시에서 확인할 체크리스트

1. 기존 앱에 업데이트 설치 후 언어·수준·북마크·학습 기록과 이어하기 유지 확인.
2. 동일한 학습 상태에서 읽기 수준 변경은 진행 중 세션을 보존하고 새 세션부터 반영되는지 확인.
3. 첫 알림 ON에서 Android 알림 권한 허용/거부 각각 확인. 거부 시 ON 성공처럼 보이지 않는지 확인.
4. 허용 후 테스트 알림을 누르고 기기 정책에 따른 대기 후 실제 알림 수신 확인. 화면 켜짐·잠김 상태 각각 확인.
5. 일일 시간을 가까운 미래로 변경하여 수신 확인. 재변경해 중복 알림이 없는지, OFF 후 예약이 남지 않는지 확인.
6. 정상적인 앱 종료/최근 앱에서 닫기 후 알림을 눌러 홈으로 이동하고 진행 중 세션이 보존되는지 확인. 온보딩 미완료 상태에서는 온보딩 유지 확인.
7. 재부팅·앱 업데이트·시간대 변경 후 예약 복원 확인. 강제 중지 테스트는 일반 종료와 구분하고 다시 실행한 뒤 재확인.
8. 네 언어별 알림 본문, 기존 MP3·한국어 TTS 발음, Android 시스템 하단 버튼과의 간격 확인.

## 실제 브라우저 화면

| 읽기 수준 설정 | 학습 알림(브라우저 미지원 안내) |
|---|---|
| ![읽기 수준](screenshots/03-preferences-ko-390.jpg) | ![학습 알림](screenshots/04-reminders-ko-390.jpg) |

전체 캡처 목록:

- [01-onboarding-level-ko-390.jpg](screenshots/01-onboarding-level-ko-390.jpg) — 390×843
- [02-advanced-first-390.jpg](screenshots/02-advanced-first-390.jpg) — 390×843
- [03-preferences-ko-390.jpg](screenshots/03-preferences-ko-390.jpg) — 390×843
- [04-reminders-ko-390.jpg](screenshots/04-reminders-ko-390.jpg) — 390×843
- [05-reminders-ko-320.jpg](screenshots/05-reminders-ko-320.jpg) — 320×568
- [06-preferences-ja-320.jpg](screenshots/06-preferences-ja-320.jpg) — 320×568
- [07-reminders-ja-320.jpg](screenshots/07-reminders-ja-320.jpg) — 320×568
- [08-preferences-zh-320.jpg](screenshots/08-preferences-zh-320.jpg) — 320×568
- [09-reminders-zh-320.jpg](screenshots/09-reminders-zh-320.jpg) — 320×568
- [10-preferences-en-320.jpg](screenshots/10-preferences-en-320.jpg) — 320×568
- [11-reminders-en-320.jpg](screenshots/11-reminders-en-320.jpg) — 320×568
- [12-reminders-en-320-bottom.jpg](screenshots/12-reminders-en-320-bottom.jpg) — 320×568
- [13-meaning-en-320.jpg](screenshots/13-meaning-en-320.jpg) — 320×568
- [14-beginner-first-320.jpg](screenshots/14-beginner-first-320.jpg) — 320×568
- [15-intermediate-first-320.jpg](screenshots/15-intermediate-first-320.jpg) — 320×568
- [16-saved-en-320.jpg](screenshots/16-saved-en-320.jpg) — 320×568
