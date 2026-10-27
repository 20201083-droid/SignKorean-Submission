# SignKorean 브랜드 적용

## 현재 Android 아이콘 — 2번 시안 교정

Android 런처·Adaptive Icon·시스템 Splash 로고는 한옥 나무 간판에 **SignKorean**이 적힌 디자인으로 교체했습니다.
기준 시안에서 추출한 reference-02-icon-crop.png를 참조하여 1254px 원본을 제작하고,
SignKorean_app_icon_reference02_1024.png로 배포용 마스터를 내보냈습니다.
새 생성 기록은 android-icon-reference02-generation.json, 패키징 검증은 android-icon-reference02-manifest.json에 있습니다.

당시 Android 교정에서는 웹용 자산과 앱 내부 UI를 변경하지 않았습니다. 이후 아래의 앱 내부 통일 작업을 적용했습니다.
scripts/build-brand-assets.py는 이제 Android 아이콘과 연결된 Splash 로고만 출력합니다.
런처 합성 비교는 ../reports/icon-correction/launcher-preview.png에 있으며 실기기 촬영이 아닙니다.

## 앱 내부 공식 아이콘 통일 (2026-10-28)

- 공식 원본: `SignKorean_app_icon_reference02_1024.png` (1024×1024). Android 승인 리소스와 같은 SignKorean 한옥 간판 디자인입니다.
- 공용 배포 파일: `../assets/branding/icon-square.png` (256×256, PNG). 원본 전체를 RGB/LANCZOS 방식으로 축소하고 PNG optimize 옵션으로 저장했습니다. 자르기·재생성·색상 보정·추가 마스킹은 하지 않았습니다.
- 프로필 72px 표시의 3배 해상도(216px)보다 크며, 홈 32px 심볼과 favicon도 이 파일 하나를 공유합니다. 레이아웃과 기존 둥근 모서리 CSS는 유지합니다.
- 공식 원본 SHA-256: `1ebb9bb187cfe50dea0d10f8177e340ec41d9a9aeb0e59c034d2354cc1dbe126`.
- 웹 아이콘 SHA-256: `a4e3fa4c9996d0942ef80f996fff5d8a697d7bc346a3cf1899da5c2b249fe57d`.
- Android 런처·Adaptive Icon·시스템 Splash는 이미 승인된 상태이므로 변경하지 않았습니다. `scripts/build-brand-assets.py`도 Android 전용 출력을 그대로 유지합니다.
- `icon-foreground.png`는 이전 제작 과정의 미참조 보관 자산입니다. 현재 사용자 화면에서는 참조하지 않으며 이번 작업에서 변경하지 않았습니다.

## 기존 제작 이력 및 웹 브랜드 자산

- 전체 기준: SignKorean_Reference_02_Overall.png
- 홈의 정보 배치만: SignKorean_Reference_01_Home.png
- 공통 색상: 크림 #fff9f6, 핑크 #f26387, 코랄 #ef7d87, 차콜 #2c2528.
- 기능 색상: 알고 있음 #438269. 폰트는 기기 시스템 sans-serif를 우선 사용합니다.

Downloads의 기존 SignKorean_app_icon_1024.png와 SignKorean_brand_poster.png를 확인했습니다.
방향 표지 형태의 기존 로고는 최종 한옥 간판 기준과 달라 적용하지 않았으며 원본을 변경하지 않았습니다.

새 원본은 built-in image_gen으로 생성했습니다. 생성 프롬프트와 출력 대응은 generation.json에 보존했습니다.

| 자산 | 역할 |
|---|---|
| hanok-sign-source.png | 투명한 한옥 간판 브랜드 심볼 원본 |
| launch-art-source.png | 서울 골목·한옥·벚꽃 브랜드 일러스트 원본 |
| ../assets/branding/icon-square.png | 공식 reference02 마스터의 256px 축소본 — 홈·프로필·favicon 공용 |
| ../assets/branding/icon-foreground.png | 기존 웹 브랜드 미리보기 자산 — 이번 교정에서 보존 |
| ../assets/branding/launch-art.webp | 웹 초기 화면의 압축 일러스트 |

기존 학습 사진을 변경하거나 새 학습 콘텐츠를 생성한 작업이 아닙니다.

## Android

- 5개 밀도별 일반·원형·전경 PNG를 패키징했습니다.
- Adaptive Icon의 배경은 연한 핑크에서 코랄로 이어지는 그라데이션이며 두 adaptive XML이 새 전경과 배경 drawable을 참조합니다.
- 전경은 108dp 캔버스의 중앙 66dp 안전 영역 안에 배치했습니다.
- 시스템 Splash는 단색 배경과 로고를 사용합니다. 앱 테마로 바로 전환하며 지연을 추가하지 않았습니다.
- index.html의 전체 일러스트는 스크립트가 준비되기 전 초기 마크업입니다. 준비되면 기존 온보딩/홈 분기가 즉시 렌더링합니다. 매번 일러스트를 일정 시간 보여주는 별도 화면이 아닙니다.
- 앱 패키지·버전·서명 설정·SystemBars 안전 영역 구성·KoreanTtsPlugin은 변경하지 않았습니다.

Pillow가 있는 개발 환경에서 출력 자산을 재패키징할 수 있습니다:

```
python scripts/build-brand-assets.py
npm test
npm run android:build
```

원본을 새로 생성하는 명령이 아니며 API를 호출하지 않습니다.

기준 문서: [Android Splash Screen](https://developer.android.com/develop/ui/views/launch/splash-screen),
[Adaptive icons](https://developer.android.com/develop/ui/views/launch/icon_design_adaptive).
실제 갤럭시 런처 마스크, 시작 전환, 시스템 상태/내비게이션 바는 기기에서 확인해야 합니다.
