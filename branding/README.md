# SignKorean 브랜드 적용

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
| ../assets/branding/icon-square.png | 웹 및 기존 런처의 공통 아이콘 |
| ../assets/branding/icon-foreground.png | Adaptive / 시스템 Splash 전경 |
| ../assets/branding/launch-art.webp | 웹 초기 화면의 압축 일러스트 |

기존 학습 사진을 변경하거나 새 학습 콘텐츠를 생성한 작업이 아닙니다.

## Android

- 5개 밀도별 일반·원형·전경 PNG를 패키징했습니다.
- Adaptive Icon의 배경은 #fff0ec이며 기존 두 adaptive XML이 새 전경을 참조합니다.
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
