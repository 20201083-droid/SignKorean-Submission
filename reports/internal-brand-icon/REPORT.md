# SignKorean — 앱 내부 공식 아이콘 통일

검수일: 2026-10-28. 브랜치: `feature/personalized-learning-reminders`.
기준 커밋: `b994043`. V1.0 안정 브랜치와 태그, 다른 기능 브랜치는 변경하지 않았습니다.

## 원인과 수정

이전 Android 아이콘 교정은 네이티브 런처·Adaptive Icon·시스템 Splash만 변경하고 웹 UI 자산을 보존했습니다. 그 결과 홈·프로필·favicon이 공유하던 `assets/branding/icon-square.png`에는 이전 '간' 한 글자 디자인이 남아 있었습니다.

- 승인 원본: `branding/SignKorean_app_icon_reference02_1024.png` (1024×1024).
- 교체 자산: `assets/branding/icon-square.png` (256×256 PNG, 77,024 bytes).
- 원본 전체를 RGB/Lanczos 방식으로 축소하고 PNG optimize 옵션으로 저장했습니다. 자르기·이미지 생성·추가 마스킹·색상 보정은 하지 않았습니다.
- 기존 경로를 그대로 재사용하여 런타임 중복 자산을 추가하지 않았습니다. 이전 377,217 bytes에서 77,024 bytes로 줄었습니다.
- 프로필의 기존 72×72, 홈의 32×32 표시 크기와 둥근 모서리 CSS를 유지했습니다. 프로필 표시 크기의 3배 해상도보다 큰 파일입니다.
- 앱 코드나 전체 레이아웃은 수정하지 않았습니다. 기존 세 곳의 참조가 동일한 공식 아이콘으로 연결됩니다.

## 화면별 검사

| 위치 | 확인 결과 |
|---|---|
| 프로필 | 공식 SignKorean 한옥 간판 표시. 실제 브라우저 수정 전후 캡처 확보 |
| Learn 홈 | 동일한 공식 아이콘 정상 로딩. 256px 원본이 기존 32px 크기로 표시됨 |
| favicon | 기존 공용 PNG 경로로 공식 아이콘 참조 |
| 온보딩 | 별도 옛 브랜드 아이콘 참조 없음. 기존 학습 사진과 문구 유지 |
| 앱 내부 시작 마크업 | `launch-art.webp`는 서울 풍경 일러스트로 옛 '간' 브랜드 아이콘이 아님. 유지 |
| 설정·기타 사용자 화면 | 다른 옛 브랜드 이미지 참조 없음 |
| Android 런처·Splash | 이미 승인된 공식 리소스 유지. 기존 해시 회귀 테스트 통과 |
| 미참조 보관 이미지 | `icon-foreground.png`는 현행 화면 참조가 없어 변경하지 않음 |

## 검증

- **npm test: 92 PASS / 0 FAIL.** 기존 학습·다국어·수준별 추천·알림 테스트와 공식 웹 아이콘 회귀 테스트 포함.
- **Android debug APK: BUILD SUCCESSFUL.** APK 안의 웹 아이콘이 새 PNG와 바이트 단위로 같음을 확인했습니다. 현재 런타임 소스와 알림 플러그인의 포함도 확인했습니다.
- `app.js`, `reminders.js`, `i18n.js`, `street-content.js`, CSS, Capacitor 설정 및 Android 소스/리소스는 기준 커밋과 동일합니다.
- 따라서 120개 활성 간판·카테고리별20개·보관60개·MP3 20개·Android TTS 100개 경로, 수준 추천, 알림, 네 언어, 학습 기록 로직은 변경하지 않았습니다.
- 실제 브라우저: 프로필 수정 전/후, 홈 수정 후, 320×568 프로필 수정 후 총4장 캡처. 390×844 요청 뷰포트에서 도구가 저장한 큰 캡처는 390×843입니다.
- 검수는 별도 로컬 origin `http://127.0.0.1:8777/`에서 진행했습니다. 기존 사용자 저장소를 초기화하지 않았습니다.
- 패키지 ID `com.signkorean.app` 및 기존 debug 서명 SHA-256 `5144b3d8962dda38d2a5bea130f2f573d0275856fe062b7c28f8c333ae5385b6` 유지 확인.
- 연결된 adb 기기가 없어 **이번 APK의 Galaxy 업데이트 설치·실기기 아이콘 표시·실제 알림/발음 실행은 미검증**입니다. 동일 패키지/서명이라는 업데이트 조건만 확인했습니다.

## 파일과 APK

실제 런타임 변경은 `assets/branding/icon-square.png` 하나입니다. 제작 기록은 `branding/README.md`, 회귀 검사는 `tests/brand-ui.test.mjs`, 증빙은 이 보고서 폴더에 보존했습니다.

- APK: `android/app/build/outputs/apk/debug/app-debug.apk`
- APK SHA-256: `216c2deca81255a878e098e1dd45e9e389779213ad2ff157f9ea4dbe6a2ccc77`
- 공식 원본 SHA-256: `1ebb9bb187cfe50dea0d10f8177e340ec41d9a9aeb0e59c034d2354cc1dbe126`
- 웹 아이콘 SHA-256: `a4e3fa4c9996d0942ef80f996fff5d8a697d7bc346a3cf1899da5c2b249fe57d`
- [검증 데이터](verification.json) · [자동 테스트](test-results.txt) · [APK 빌드 로그](android-build.txt)

## 실제 브라우저 수정 전후

| 수정 전 | 수정 후 |
|---|---|
| ![프로필 수정 전](screenshots/profile-before-390.jpg) | ![프로필 수정 후](screenshots/profile-after-390.jpg) |

| 홈 수정 후 | 작은 화면 프로필 |
|---|---|
| ![홈](screenshots/home-after-390.jpg) | ![작은 화면 프로필](screenshots/profile-after-320.jpg) |

갤럭시에서는 기존 앱에 업데이트 설치한 뒤 프로필과 홈의 공식 아이콘, 기존 기록 유지, 기존 알림·발음 동작을 확인하면 됩니다. 데이터 삭제나 앱 제거 후 재설치는 필요하지 않습니다.
