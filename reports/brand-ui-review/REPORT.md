# SignKorean UI/브랜딩 검수 — 2026-10-27

기준: feature/photo-first-180 / f80cd54. 기존 사용자 파일과 미커밋 무관 파일을 보존했습니다.

소스 커밋: 1837b67 (UI), d8d9a52 (Android 브랜딩). 검수 문서는 별도 테스트 커밋에 기록합니다.

## 디자인 적용

| 화면 | 적용 |
|---|---|
| Learn 홈 | 1번의 간결한 정보 배치. 오늘의 10개 진행도, 이어하기, 새 학습/복습/Saved/통계 카드, 실제 데이터의 6개 카테고리. 색상과 버튼은 2번 공통 테마 |
| 온보딩 | 2번의 사진·핑크 CTA·선택 카드. 기존 언어/읽기 수준/관심 분야/연습의 4단계와 완료 분기 유지 |
| 카테고리/목록 | 2번의 2열 사진 카드와 정돈된 목록. 각 20개, 학습 가능 수량 별도 표시. 학습 전 번역 숨김 |
| 학습 카드 | 2번의 최소 헤더와 핑크/녹색 조작. contain, 두 장 스택, 사진 확대 유지. 가로 원본도 자르지 않고 하단 조작 위치 통일 |
| Meaning | 한국어/선택 언어 의미/Listen/펼치는 설명/고정 Next sign. 설명 내부만 스크롤 |
| Saved/프로필/설정 | 사진 목록과 발음 진입, 작은 빈 상태, 게스트 브랜드 카드, 실제 4개 통계, 일관된 설정 카드 |
| 완료/데모 화면 | 공통 크림/핑크 표면. 기기 내 저장과 로그인·클라우드 데모 안내 유지 |
| 아이콘/초기 화면 | 새 한옥 간판 심볼, 서울 일러스트. 시스템 Splash는 단색+로고, 웹 초기 마크업에만 전체 일러스트 |

큰 홈 히어로와 여권형 프로필 장식을 제거했습니다. 상세 정보에서 데이터가 없는 설명 섹션을 숨겼습니다.
Saved의 스피커는 기존 상세 화면으로 이동하여 해당 간판의 기존 발음 경로를 실행합니다.
홈 복습은 기존 Needs practice 목록, 통계는 기존 Profile 통계로 연결합니다.
학습 세션 생성·평가·스와이프·Undo·복습 알고리즘 및 네이티브 TTS를 재구현하지 않았습니다.

## 보존 확인

- 활성 120개, 카테고리별 20개, 보관 60개 유지.
- 실제 사진 6개 + 기존 AI 장면 20개 + 사진형 AI 장면 94개 유지.
- Typecast MP3 20개와 Android 기기 TTS 경로 100개 유지.
- street-content.js, assets/street, assets/audio, KoreanTtsPlugin.java, Android build.gradle, capacitor.config.json은 기준 커밋과 차이가 없습니다.
- 기존 모든 간판 번역 객체와 기존 UI 문자열 값은 기준 커밋과 동일합니다. 홈용 UI 문구 8개만 기존 문자열 리소스에 추가했습니다.
- 언어 변경/세션 전환에서 카드 ID·이벤트·due·북마크 호환성 검사를 통과했습니다. 일반 사용자의 저장소를 지우지 않았습니다.

## 실제 브라우저

기존 file:// 저장소와 다른 127.0.0.1:8773 및 :8774에서 검수했습니다.
앱 렌더링 캡처 35장과 브랜드 자산 미리보기 3장을 [갤러리](index.html)에 구분했습니다.
브라우저 뷰포트는 390×844 및 320×568입니다. 일부 390px 이미지 파일은 높이 843px로 저장되었습니다.
정적 HTML 스냅샷을 실제 앱 캡처로 사용하지 않았습니다. 자산 미리보기는 네이티브 화면 촬영이 아닙니다.

| 실제 사용자 조작 | 결과 |
|---|---|
| 온보딩 이전/다음/Start learning/재실행 | PASS — 기존 4단계, 완료 후 학습 진입, 재실행 시 홈 |
| 홈 이어하기·복습·통계·카테고리 진입 | PASS — 기존 화면과 세션으로 연결 |
| Meaning 열기·닫기 | PASS — 닫은 뒤 동일 카드 및 진행도 |
| 설명 펼치기·스크롤 | PASS — 내부 설명만 스크롤, Next sign 유지 |
| Next sign·I know this·Undo | PASS — 다음 카드/진행도 변경 및 이전 카드 복원 |
| 실제 왼쪽/오른쪽 드래그 | PASS — 뜻 열기 / 알고 있음 이동. 이후 Undo 복원 |
| 북마크 추가·해제·해제 Undo | PASS — Saved 반영 및 복원 |
| Saved의 발음 버튼 | PASS — 상세 이동 후 해당 Typecast 재생 상태 확인. 스피커의 실제 소리는 미검증 |
| 사진 확대·닫기 | PASS — 기존 사진과 신규 사진형 카드. 기존 일부 사진의 숨겨진 확대 버튼 노출 보정 |
| 10장 학습 완료 | PASS — 실제 완료 화면과 통계 10/10, 평가 결과 표시 |
| 카테고리 개별 선택·세션 교체 | PASS — 확인 팝업을 거쳐 선택 카드로 시작, 전체 20/오늘 가능 수 구분 |
| en/ko/ja/zh-Hans 변경·새로고침 | PASS — 문구 즉시 변경, 언어 유지, 기존 학습·저장 유지 |
| 320px 대표 화면 | PASS — 하단 탭·학습 버튼 높이 48px 이상, 가로 넘침 없음, Meaning CTA 화면 안에 유지 |

측정 예: 320×568에서 하단 탭 하단 556px, 학습 버튼 하단 552px, Meaning CTA 하단 552px.
측정 원본은 screenshots/layout-checks.json과 screenshots/final-small-checks.json에 있습니다. 소형 캡처 파일의 실제 픽셀도 320×568인지 검사했습니다. Android 시스템 inset의 실제 픽셀 측정은 아닙니다.
가로 사진은 글자를 자르지 않기 때문에 세로 여백이 남습니다. 확대 버튼으로 원본을 확인할 수 있습니다.

## 자동 테스트 / APK

- npm test: **68 PASS / 0 FAIL**. 기존 65건과 새 브랜드/홈 회귀 3건.
- 새 검증: 런처 5밀도/원형/adaptive 자산, Splash 테마, 패키지·safe area 보존, 4언어 홈의 실제 수량과 저장 데이터 유지.
- npm run android:build: **BUILD SUCCESSFUL**.
- APK: android/app/build/outputs/apk/debug/app-debug.apk
- 크기: **99,619,818 bytes (95.0 MiB)**.
- SHA-256: f415e79d4f9c6ce1712c7512fd2f18cb8b3244f2add377f23dc74fbdb0ff1255
- APK 안의 app.js/theme.css/learn.css가 현재 소스와 일치하며 MP3 20개 및 새 브랜드 자산이 포함됨을 확인했습니다.
- aapt2: com.signkorean.app / versionCode 1 / versionName 1.0 / SignKorean.
- SDK XML 버전 차이와 flatDir 관련 기존 경고가 있으나 빌드는 성공했습니다.

## 변경 파일

- app.js, theme.css, learn.css, index.html: 공통 테마와 화면 표현/진입 연결.
- i18n.js: 홈 UI 문구 8개 추가. 기존 학습 번역 보존.
- assets/branding, branding: 새 웹 자산, 원본/프롬프트/참고 시안/설명.
- 기존 AndroidManifest.xml의 roundIcon 연결 보존. 변경 리소스: res/mipmap-* 15개 PNG, drawable-nodpi/brand_splash_logo.png, values/brand_colors.xml, values/ic_launcher_background.xml, values/styles.xml.
- scripts/build-brand-assets.py: 자산 패키징.
- tests/brand-ui.test.mjs, tests/prototype-smoke.test.js: 새 표현 검증 및 변경된 화면 기대값.
- scripts/serve-photo-review.mjs, reports/brand-ui-review: 비밀 파일을 제공하지 않는 로컬 검수 경로와 실제 검수 결과.

## 갤럭시에서 남은 검증

adb에 연결된 기기가 없어 다음은 **NOT TESTED**입니다.

1. 기존 설치 앱을 삭제하지 않고 APK 업데이트 후 실제 학습/저장 기록 유지.
2. S22+ 런처의 일반/원형/adaptive 마스크 및 작은 아이콘 가독성.
3. Android 12+ 실제 시스템 Splash, 앱 초기 전환과 다크 모드.
4. 상태 표시줄, 제스처/3버튼 내비게이션, 키보드가 열린 상태의 안전 영역.
5. 실제 터치 스와이프·사진 확대·진동 및 접근성 폰트 크기.
6. Typecast 스피커 출력, 설치된 한국어 기기 TTS의 100개 발음·취소·오프라인 동작.

로그인/클라우드 동기화/알림 예약/다운로드 선택 상태는 기존 **PROTOTYPE**입니다.
실제 서버 기능으로 검증하지 않았습니다. 자동 테스트의 음성 생성기는 모의 응답을 사용하며 유료 음성 API를 호출하지 않았습니다.
