# 한국어 및 Android 하단 안전 영역 검증 (2026-10-26)

## 수정
- Capacitor 8.5.3의 SystemBars 기본 제공 CSS inset 처리를 명시. 시스템 바를 숨기지 않음.
- 설치된 SystemBars.java 확인: 최신 WebView는 system bar inset을 웹에 전달하고 CSS 변수를 주입한다. 구형 WebView는 네이티브 padding으로 시스템 바를 제외하고 CSS inset은 0으로 전달한다.
- 앱은 `max(env(safe-area-inset-bottom), var(--safe-area-inset-bottom))`를 사용한다. 두 값을 합산하지 않아 중복 여백을 피한다. 네이티브에서 이미 inset을 소비한 환경에서는 12px의 작은 터치 완충 여백만 추가된다.
- 하단 탭은 flex 흐름 안에 있어 스크롤 콘텐츠가 늘어난 탭 뒤에 가려지지 않는다. 학습 버튼은 최소 48px, 팝업 footer는 시스템 inset + 16px이다.
- 영어 기본값과 기존 온보딩 완료 상태는 유지. 한국어는 사용자가 선택하는 네 번째 언어다.
- 기존 26개 카드의 존재하는 학습 필드에 한국어 설명 추가. 브랜드 원문/출처/라이선스/기존 세 언어/음성은 보존. 후보 301개는 번역 대상에서 제외.

## 실제 브라우저
격리된 HTTP origin 8767(수정 전), 8768(수정 후)을 사용. 기존 file:// 사용자 저장소는 건드리지 않았다.

| 항목 | 결과 |
|---|---|
| 320×568 하단 탭 | 수정 전 button bottom 560px, height 56.2px → 수정 후 bottom 556px, height 48.2px. 화면 끝 여백 8→12px |
| 390×844 홈·설정·학습·뜻 팝업 | 실제 렌더링 캡처 |
| 320×568 Saved·Profile·Meaning | 실제 렌더링 캡처. Next sign top498/bottom552, 화면 내부 |
| 한국어 온보딩·홈·목록·설정 | 사용자 버튼 클릭으로 확인 |
| Next sign·Undo·북마크 | 클릭 실행, Undo 복귀 및 Saved의 포장 1개 확인 |
| 네 언어 전환·새로고침 | 각각 선택 표시와 번역 확인. 한국어로 새로고침 후 홈에 이어서 학습 표시 |
| 서울역 | 뜻·철도역 설명·생활 팁과 음성 미제공 표시 확인 |

브라우저에서는 실제 Android 시스템 바가 없고 native inset 값은 0이다. 위 측정은 Android 실기기 inset 검증을 대체하지 않는다. 최신 추가 접근성 음성 라벨은 자동 테스트/코드 검토 대상이며 일부 기존 캡처에는 캐시된 영어 aria-label이 남아 있다.

## 자동 검증
- `npm test`: 51/51 PASS. 한국어 전체 UI 리소스 누락, 26개 카드의 기존 학습 필드, 4개 언어 전환·기록 유지·재실행, 기존 스와이프/평가/미디어 검증 포함.
- CSS/설정 회귀 테스트는 구조 검증이며 실제 Android inset 수치를 모사한 테스트는 아니다.
- Android debug APK 빌드 성공. 생성 APK는 Git에 포함하지 않는다.
- `adb devices`: 연결 기기 없음. 이 변경의 Galaxy S22+ 검증 및 스피커 출력은 NOT TESTED.

## 갤럭시 재검증
기존 앱을 삭제하지 않고 APK 업데이트 설치 후 확인한다.
1. 3버튼 내비게이션 및 제스처 모드에서 Learn/Saved/Profile 간격과 터치 확인.
2. 사진 학습의 네 버튼 및 Bottom Sheet Next sign이 시스템 바 위에 있는지 확인.
3. 화면 회전·키보드 표시/닫기 후 inset 중복 또는 잔여 여백 확인.
4. 기존 북마크·복습·세션 보존, 한국어 선택 후 재실행, Typecast 재생 확인.

## 실제 화면
| 수정 전 320 | 수정 후 320 |
|---|---|
| ![전](before-320.jpg) | ![후](after-home-320.jpg) |

- [390 수정 전](before-390.jpg) / [390 수정 후](after-home-390.jpg)
- [한국어 온보딩](ko-onboarding-320.jpg)
- [Saved 320](after-saved-320.jpg) / [Profile 320](after-profile-320.jpg)
- [학습 390](ko-learn-390.jpg) / [설정 390](ko-preferences-390.jpg)
- [뜻 320](ko-meaning-320.jpg) / [뜻 390](ko-meaning-390.jpg) / [장소 설명](ko-place-390.jpg)
