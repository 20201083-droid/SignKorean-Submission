# SignKorean — 2번 시안 앱 아이콘 교정

기준: feature/photo-first-180 / 086dc5c. Android 런처·Adaptive Icon·연결된 시스템 Splash 로고만 교체했습니다.

## 원본과 새 아이콘

| 선택한 2번 시안의 아이콘 영역 | 새 1024px 배포 마스터 |
|---|---|
| ![원본 아이콘](../../branding/reference-02-icon-crop.png) | ![새 아이콘](../../branding/SignKorean_app_icon_reference02_1024.png) |

원본 시트에서 (16,42)–(222,238) 영역을 추출했습니다. 206×196px이어서 그대로 확대하지 않고,
이 추출본을 직접 참조하여 1254×1254px 원본과 투명 전경을 built-in image_gen으로 제작했습니다.
배포 마스터는 1024×1024px입니다. 참조 시트 전체를 아이콘에 넣지 않았습니다.

육안 검수:

- 한옥 지붕·둥근 꼭대기 장식·두 나무 지지대·크림 간판 면·하단 나무 받침·중앙 기둥을 유지했습니다.
- 간판 중앙의 표기는 정확히 **SignKorean**입니다. S와 K는 대문자이며 나머지는 소문자입니다.
- 한 글자 '간'으로 대체하지 않았습니다.
- 연한 핑크 배경, 코랄 나무 프레임과 자연스러운 벚꽃을 반영했습니다.
- 원본의 얇은 글자보다 새 표기가 굵게 재현되어 브랜드명을 구별하기 쉬워졌습니다.

생성 프롬프트: ../../branding/android-icon-reference02-generation.json.
리소스 해시와 안전 영역: ../../branding/android-icon-reference02-manifest.json.

## 런처 적용 미리보기

![런처 리소스 합성](launcher-preview.png)

이 이미지는 실제 Android PNG 리소스를 합성한 미리보기이며 갤럭시 화면 촬영이 아닙니다.
원형·둥근 사각형 마스크에서 지붕, SignKorean, 하단 받침과 기둥이 잘리지 않는 것을 확인했습니다.
핵심 간판 외곽의 검수 점은 108dp Adaptive 캔버스의 중앙 66dp 원 안에 있습니다.
바깥쪽 벚꽃 장식은 마스크 형태에 따라 일부 달라질 수 있습니다.

48·72·96·144px 원본 픽셀 크기를 함께 표시했습니다.
96·144px에서는 브랜드명을 읽을 수 있었으며, 48px에서는 전체 이름이 매우 작아집니다.
실제 S22+의 고밀도 화면과 런처에서의 가독성은 추가 확인이 필요합니다.

## 변경 파일

- Android mipmap 5개 밀도의 일반/원형/전경 PNG 15개.
- Android drawable-nodpi/brand_splash_logo.png.
- Android mipmap-anydpi-v26/ic_launcher.xml 및 ic_launcher_round.xml: 새 핑크 배경 drawable 연결.
- Android drawable/ic_launcher_blush_background.xml, values/brand_colors.xml.
- branding/reference-02-icon-crop.png, android-icon-reference02-source.png, android-icon-reference02-foreground.png.
- branding/SignKorean_app_icon_reference02_1024.png, 생성 기록·패키징 manifest, README.md.
- scripts/build-brand-assets.py: Android 아이콘만 출력하도록 범위 제한.
- tests/brand-ui.test.mjs: 승인된 자산 해시·크기·안전 영역·drawable 연결 검증.
- reports/icon-correction: 비교 이미지와 검증 결과.

app.js, index.html, theme.css, learn.css, i18n.js, street-content.js,
assets/street, assets/audio, assets/branding, Android Java 소스, 앱 build.gradle 및 capacitor.config.json은 기준 커밋과 차이가 없습니다.
전체 UI, 홈, Meaning, 120개 활성/60개 보관 콘텐츠, 네 언어, 발음, 학습 기록·북마크 구조는 그대로입니다.
기존 내부 웹 UI용 아이콘과 전체 화면 시작 일러스트는 이번 Android 한정 작업에서 변경하지 않았습니다.

## 테스트와 APK

- npm test: **68 PASS / 0 FAIL**. test-results.txt에 원본 결과를 보존했습니다.
- npm run android:build: **BUILD SUCCESSFUL**.
- APK의 아이콘·Splash PNG **16개 전부**를 열어 배포 소스와 픽셀 일치를 확인했습니다.
- APK의 기존 웹 소스 6개가 현재 소스와 같은 것도 확인했습니다.
- APK: android/app/build/outputs/apk/debug/app-debug.apk
- 크기: **99,911,285 bytes (95.3 MiB)**.
- SHA-256: a8fba3d454d78b451cc9db91faecef4a405707271607c70d67c16179fd97d6e2

업데이트 호환 조건:

- 기존과 동일한 com.signkorean.app / versionCode 1 / versionName 1.0.
- apksigner 검증 성공.
- 이전 APK와 새 APK의 인증서 SHA-256이 동일합니다:
  5144b3d8962dda38d2a5bea130f2f573d0275856fe062b7c28f8c333ae5385b6
- Android 패키지 ID나 서명 설정을 변경하지 않았습니다.

adb에 연결된 기기가 없어 **실제 갤럭시 업데이트 설치는 NOT TESTED**입니다.
기존 설치 앱의 실제 인증서·런처 캐시·마스크·Splash 전환·작은 글자 가독성·업데이트 후 기록 유지는 기기에서 확인해야 합니다.
