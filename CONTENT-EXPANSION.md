# 간판·장소 콘텐츠 추가

## 현황

기존 20개 ID·이미지·음성은 유지합니다. `street-content.js`의 선택적 설명을
`app.js`의 기본 카드와 합칩니다. 기존 `context`, `note`, `exampleKo`, `exampleEn`은 재사용합니다.
`signType`이 없는 기존 데이터는 `everyday_sign`으로 취급합니다.
현재 콘텐츠는 **25개(기존 AI 이미지 20개 + 실제 촬영 사진 5개)**입니다.
종류별로 `everyday_sign` 12개, `place_culture` 11개, `brand_store` 2개입니다.
기존 AI 이미지는 실제 업소·촬영 위치 증거가 아닙니다. 실제 사진의 출처와 검수 범위는
[CONTENT-SOURCES.md](CONTENT-SOURCES.md)에 기록합니다.

실사 ID는 `real-oliveyoung`, `real-daiso`, `real-coffee-shop`, `real-seoul-station`,
`real-post-office`입니다. 올리브영·다이소 사진의 학습 표기는 실제 사진에 보이는
`OLIVE YOUNG`·`daiso`이고, 한국어 브랜드 명칭 `올리브영`·`다이소`는 별도로 설명합니다.

음식 간판 설명은 칼국수·비빔밥·흑돼지를 판매 장소의 간판 맥락으로 설명하며,
해당 사진이 실제 전문점·조리 방식·촬영 위치를 증명한다고 주장하지 않습니다.
접힌 설명은 What does it mean?, 선택적 장소·문화 설명, In real life 순서입니다.
카테고리 목록은 영어 뜻 대신 준비 상태를 표시하고, 선택하면 뜻이 숨겨진 학습으로 연결합니다.
미완료 세션이 있으면 기존 교체 확인을 사용합니다. 이미 학습한 간판도 목록에서 수동 연습할 수 있습니다.
`total signs`는 전체 콘텐츠 수, `ready today`는 미학습 또는 복습일이 도래한 수입니다.
일반 카테고리 시작 버튼은 준비된 간판만 최대 10개로 구성합니다.

## 추가 필드

- `signType`: everyday_sign / brand_store / place_culture
- `placeTypeEn`, `placeDescriptionEn`, `cultureTipEn`: 선택적인 업종·생활문화 설명.
- `brandNameEn`: 브랜드의 공식 영문명. `en`에 억지 직역을 넣지 않습니다.
- `imageSourceType`: ai_generated / real_photo
- `imageCredit`, `imageLicense`, `imageSourceUrl`: 실제로 확인한 출처·허락 정보만 기록합니다.
- `rightsVerified`: 실사 이미지의 권리를 사람이 검토한 경우에만 true.
- `contentStatus`: 미완성 콘텐츠는 draft로 두거나 이 파일 밖 후보 목록에서 관리합니다.
- `signText`: 사진에서 실제로 읽을 학습 대상 표기. 브랜드의 한국어 이름과 다른 경우를 구분합니다.
- `translations.en`: 새 콘텐츠의 영어 설명을 한곳에 저장합니다. 키는 `meaning`, `brandName`,
  `placeType`, `placeDescription`, `cultureTip`, `context`, `gloss`, `note`, `example`입니다.

`window.SignKoreanLocalize`는 요청 언어 → 영어(`en`) → 기존 필드 순서로 값을 찾습니다.
예를 들어 `placeType`은 기존 `placeTypeEn`, `meaning`은 `en`, `example`은 `exampleEn`과
호환됩니다. `ja`·`zh-Hans` 번역이 없거나 빈 문자열이면 영어 또는 기존 값으로 표시하여
설명이 비지 않도록 합니다. 이번 단계에는 언어 선택 UI나 일본어·중국어 번역을 추가하지 않습니다.

실사 등록에는 rightsVerified, credit, license, HTTPS 원본 URL이 필요합니다.
문자열·플래그 검사는 법적 이용 허락을 보증하지 않습니다. 실제 검토가 선행되어야 합니다.
기존 AI 아트워크의 외부 재사용 권리는 별도로 검증하지 않았다는 사실을 명시했습니다.

## 등록 순서

1. 직접 촬영·허락받은 사진 또는 공개 라이선스 원본 확보 및 표기·출처·이용 조건 검증.
2. 이미지 파일을 assets/street에 저장하고 SignKoreanImageAssets 허용 목록에 등록.
3. 고유 ID, 기존 6개 category 중 하나, 실제 간판 표기·한국어 명칭·영어·예문·선택 설명을 검수.
4. draft 해제 후 `npm run build:web`과 `npm test` 실행.

빌드는 등록 이미지 파일의 존재와 출처 필수값을 검사하며, 누락된 경우 실패합니다.
앱은 허용 목록에 없는 이미지, draft, 출처 검토가 끝나지 않은 실사 콘텐츠를 제외합니다.
파일이 배포 이후 외부에서 삭제되는 손상까지 보증하지는 않습니다.

음성 경로를 중복 필드로 만들지 않습니다. 기존 audio manifest가 유일한 연결 목록입니다.
새 ID와 정확한 한국어 텍스트에 대응하는 파일이 없으면 재생 불가 안내를 표시합니다.
다른 간판 음성으로 대체하지 않습니다. 이번에는 음성을 생성하지 않았습니다.

## 후보 목록 — 아직 학습 등록하지 않음

| 후보 | 예상 종류 | 필요한 확인 |
|---|---|---|
| 인생네컷 | Shops & brands | 실제 사진·권리·공식 표기·서비스 설명 |
| 코인노래방 | Places & culture | 실제 사진·권리·이용 방식 검수 |
| 찜질방 | Places & culture | 실제 사진·권리·시설별 차이 검수 |
| PC방 | Places & culture | 실제 사진·권리·서비스 설명 검수 |
| 분식집 | Places & culture | 실제 사진·권리·음식 설명 검수 |

후보는 검증된 콘텐츠가 아니며 이미지나 음성 경로를 임의로 지정하지 않습니다.
올리브영·다이소는 라틴 문자 간판 사진으로 등록을 완료했습니다. 향후 한글 브랜드명이
뚜렷하게 보이는 사진을 추가 확보하면 같은 출처·권리·표기 검수를 거쳐 확장할 수 있습니다.
