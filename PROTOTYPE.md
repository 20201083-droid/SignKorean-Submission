# SignKorean HTML 프로토타입

[index.html](index.html)을 브라우저에서 열면 된다. 별도 설치나 빌드는 필요 없다. `app.js`와 `assets/` 폴더는 `index.html`과 같은 위치에 두어야 한다.

## 동작 범위

- 4단계 온보딩, 관심사·수준 선택
- 10개 표현 기본 세션, 해설 공개 후 좌우 스와이프 또는 버튼 평가
- `Learn again`의 같은 세션 Quick retry, 다음 복습일 예약, 직전 판정 Undo
- 카드 저장, Saved 목록, 카테고리, 카드 상세, 발음 재생, 신고
- 프로필의 학습 설정, 알림·오프라인 팩·개인정보 화면
- 브라우저 `localStorage`에 학습 상태 보존
- 데스크톱 화면 목차에서 주요 화면으로 바로 이동하고 오프라인 상태를 시연 가능

계정 연결, 이메일 발송, 클라우드 동기화, 다운로드 진행률, 기기 알림은 디자인 검토용 시연 동작이다. 발음 버튼은 설치된 브라우저 음성 합성 기능을 사용한다. 콘텐츠는 11개 예시 카드이며, PRD·SRS의 300개 표현 목표를 대체하지 않는다.

## 이미지 자산

이미지 생성 스킬의 기본 제공 도구로 아래 네 장의 사진을 만들었다. 간판 면은 비워 두고 한국어 문구를 HTML 텍스트로 올려 정확한 표기와 선명한 확대를 보장했다.

| 파일 | 용도 |
|---|---|
| `assets/sign-cafe.png` | 카페 간판 카드 |
| `assets/sign-metro.png` | 지하철 안내판 카드 |
| `assets/sign-pharmacy.png` | 약국 간판 카드 |
| `assets/sign-notice.png` | 유리문 안내문 카드 |

### 생성 프롬프트 1 — 카페

```text
Use case: photorealistic-natural
Asset type: mobile language-learning sign card photograph
Primary request: candid street-level photograph of a small Korean café storefront in Seoul, with one large completely blank cream-colored rectangular signboard above the glass entrance, suitable for adding Korean lettering later in HTML
Scene/backdrop: authentic Seoul neighborhood sidewalk with subtle urban detail and warm café interior
Subject: the empty signboard dominates the upper middle of the frame
Style/medium: realistic editorial travel photography, not illustration
Composition/framing: portrait crop, straight-on slight perspective, readable flat sign face with generous open space
Lighting/mood: soft late-morning daylight, natural color
Constraints: no words, no letters, no numerals anywhere on the signboard; no people, no logos, no watermarks; no fake UI
```

### 생성 프롬프트 2 — 지하철

```text
Use case: photorealistic-natural
Asset type: mobile language-learning sign card photograph
Primary request: realistic Seoul metro station corridor with a large blank yellow wayfinding panel above an escalator, designed for adding exact Korean text later in HTML
Scene/backdrop: clean but lived-in Korean subway interior, tiled walls and commuters distant and out of focus
Subject: empty yellow rectangular sign panel prominent and nearly front-facing
Style/medium: candid architectural travel photography
Composition/framing: portrait crop with sign in top-center, escalator and corridor below, enough empty sign area
Lighting/mood: neutral transit lighting
Constraints: no legible words, letters, numerals or logos on the sign; no watermark; no UI
```

### 생성 프롬프트 3 — 약국

```text
Use case: photorealistic-natural
Asset type: mobile language-learning sign card photograph
Primary request: Korean neighborhood pharmacy storefront photographed from the sidewalk with a large blank white illuminated sign panel over the entrance, suitable for adding lettering later in HTML
Scene/backdrop: ordinary Seoul side street, glass door, medicine shelves softly visible within
Subject: empty white signboard prominent in upper middle
Style/medium: realistic editorial photography with everyday textures
Composition/framing: portrait crop, near front-facing sign face
Lighting/mood: overcast afternoon, subtle luminous sign
Constraints: no words, letters, numerals, logos or watermarks on the sign; no people in focus; no UI
```

### 생성 프롬프트 4 — 안내문

```text
Use case: photorealistic-natural
Asset type: mobile language-learning sign card photograph
Primary request: close candid photo of a plain ivory notice sign mounted on the glass door of a Korean neighborhood shop, with realistic street reflections, suitable for adding Korean text later in HTML
Scene/backdrop: everyday Seoul street reflected in the door glass
Subject: large blank notice rectangle centered at eye height
Style/medium: photorealistic documentary travel photograph
Composition/framing: portrait crop with blank notice occupying central 45 percent
Lighting/mood: natural daylight, understated
Constraints: no words, letters, numerals, logos or watermarks on the notice; no UI
```

## 확인

`node tests/prototype-smoke.test.js`로 온보딩, 첫 스와이프 해설 공개, 두 번째 스와이프 평가, Undo, 저장, 세션 요약, 카드 상세, 신고 상태 전이를 검증했다. 브라우저 자동 미리보기는 로컬 `file://` URL 접근이 정책상 차단되어 수행하지 못했다.
