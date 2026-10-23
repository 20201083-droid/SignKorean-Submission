# 간판 사진 생성 기록

내장 image_gen 도구 사용. 각 사진은 실제 관광 지역에서 영감을 받은 합성 이미지이며 실제 업소 사진이나 방문 후기·별점이 아니다. 한국관광공사의 명동·성수 쇼핑 자료, 익선동과 전주 소개를 배경 선정에 참고했다.

- https://english.visitkorea.or.kr/public/internal/ShoppingSpecial/files/kshopping_leaflet_english.pdf
- https://english1.visitkorea.or.kr/enu/ATR/SI_EN_3_6.jsp?cid=2495065
- https://english.visitkorea.or.kr/svc/contents/contentsView.do?vcontsId=110848

공통 프롬프트:

```text
Use case: photorealistic-natural. Asset type: portrait mobile Korean language learning photograph, 2:3 composition. Generate ONE candid travel photograph of the following Korean street scene. Photorealistic smartphone travel photography, natural everyday wear, ordinary plausible architecture, real street perspective. Main target sign must be clearly legible, naturally attached to a storefront/window/post, in the upper 20–40 percent of the portrait with enough street context. Render the exact Hangul text VERBATIM as physical lettering IN the photo, correct Korean spelling, not a UI overlay. Keep the main sign within central 65 percent width so it survives mobile crop. No English translation of the target word anywhere; other incidental writing small or softly out of focus. No blank oversized board, no artificial clean sign mockup, no isolated sign on plain background, no app UI, no collage, no watermark, no imaginary landmark or named real business/logo. People if present are incidental distant passersby. This is a generated plausible scene inspired by the district, not a claim to document an actual business.
```

개별 프롬프트 (공통 프롬프트에 다음 내용을 덧붙임):

## takeout — 포장

저장: assets/street/takeout.png

```text
Place inspiration: Seongsu, Seoul.
Scene: a real-looking busy red-brick Seongsu cafe exterior, takeaway drinks at service window, a small naturally printed menu placard near entrance with the Korean word "포장".
Text (verbatim): "포장".
```

## open — 영업 중

저장: assets/street/open.png

```text
Place inspiration: Ikseon-dong, Seoul.
Scene: wooden door of a warm hanok alley tea cafe, small hanging business-hours sign on the open door with the Korean words "영업 중".
Text (verbatim): "영업 중".
```

## self — 셀프

저장: assets/street/self.png

```text
Place inspiration: Mangwon Market, Seoul.
Scene: an everyday Korean snack shop open toward market alley, stainless water dispenser and utensil station with a small practical sign reading "셀프".
Text (verbatim): "셀프".
```

## exit — 출구

저장: assets/street/exit.png

```text
Place inspiration: Hongik University subway station, Seoul.
Scene: authentic Seoul subway station stairway with standard yellow wayfinding exit board above stairs, the main Korean word "출구".
Text (verbatim): "출구".
```

## transfer — 환승

저장: assets/street/transfer.png

```text
Place inspiration: Seoul Station subway concourse.
Scene: authentic Korean metro corridor, blue and green line wayfinding board fixed to tiled wall with directional arrow and main Korean text "환승".
Text (verbatim): "환승".
```

## pharmacy — 약국

저장: assets/street/pharmacy.png

```text
Place inspiration: Myeongdong, Seoul.
Scene: a working neighborhood pharmacy storefront amidst dense Myeongdong shop street, glass doors and lit green cross, large conventional Korean shop sign reading "약국".
Text (verbatim): "약국".
```

## entrance — 입구

저장: assets/street/entrance.png

```text
Place inspiration: Bukchon, Seoul.
Scene: wooden gate to a traditional hanok cultural courtyard off Bukchon alley, small practical wooden direction plaque beside gate reading "입구".
Text (verbatim): "입구".
```

## unmanned — 무인

저장: assets/street/unmanned.png

```text
Place inspiration: Hongdae, Seoul.
Scene: an everyday self-service photo booth shop at street level with photo strip display and kiosk visible, simple Korean window decal reading "무인".
Text (verbatim): "무인".
```

## no-smoking — 금연

저장: assets/street/no-smoking.png

```text
Place inspiration: Haeundae, Busan.
Scene: coastal pedestrian street beside Haeundae beach, a normal municipal no-smoking sign mounted to a post with red crossed cigarette pictogram and large Korean text "금연".
Text (verbatim): "금연".
```

## no-entry — 출입 금지

저장: assets/street/no-entry.png

```text
Place inspiration: Gyeongbokgung area, Seoul.
Scene: quiet side gate in traditional palace-area street, a maintenance-only closed side passage with normal modest warning plate on wood barrier, Korean text "출입 금지".
Text (verbatim): "출입 금지".
```

## sold-out — 매진

저장: assets/street/sold-out.png

```text
Place inspiration: Anguk bakery street, Seoul.
Scene: small attractive Anguk neighborhood bakery at late afternoon, empty bread trays visible through window, small handwritten card attached to glass naturally reading "매진".
Text (verbatim): "매진".
```

## bakery — 베이커리

저장: assets/street/bakery.png

```text
Place inspiration: Seongsu, Seoul.
Scene: converted industrial red-brick bakery storefront along Seongsu walking street, large simple cream shop fascia, baked goods through glass, Korean main sign "베이커리".
Text (verbatim): "베이커리".
```

## hanbok — 한복 대여

저장: assets/street/hanbok.png

```text
Place inspiration: Gyeongbokgung neighborhood, Seoul.
Scene: hanbok rental storefront along a real narrow street near palace, colorful hanbok garments inside open door, ordinary vertical shop sign with Korean words "한복 대여".
Text (verbatim): "한복 대여".
```

## souvenirs — 기념품

저장: assets/street/souvenirs.png

```text
Place inspiration: Insadong, Seoul.
Scene: cozy Insadong craft and souvenir shop with postcards ceramic cups and cloth pouches on shelves near entrance, small wooden shop sign reading "기념품".
Text (verbatim): "기념품".
```

## exchange — 환전

저장: assets/street/exchange.png

```text
Place inspiration: Myeongdong, Seoul.
Scene: a compact currency exchange storefront on Myeongdong walking alley, an exchange-rate board in background softly out of focus, conventional yellow shop sign with main Korean word "환전".
Text (verbatim): "환전".
```

## bindaetteok — 빈대떡

저장: assets/street/bindaetteok.png

```text
Place inspiration: Gwangjang Market, Seoul.
Scene: lively covered Gwangjang Market food stall, golden mung bean pancakes sizzling on broad griddle, hanging fabric stall banner with main Korean word "빈대떡".
Text (verbatim): "빈대떡".
```

## noodles — 칼국수

저장: assets/street/noodles.png

```text
Place inspiration: Namdaemun Market, Seoul.
Scene: everyday narrow Namdaemun Market noodle alley restaurant, steaming bowl and stainless counter visible, weathered red-on-white hanging restaurant sign with main Korean word "칼국수".
Text (verbatim): "칼국수".
```

## bibimbap — 비빔밥

저장: assets/street/bibimbap.png

```text
Place inspiration: Jeonju Hanok Village.
Scene: traditional Jeonju restaurant facing hanok walking street, tiled roof and timber front, a realistic wood sign with Korean food name "비빔밥".
Text (verbatim): "비빔밥".
```

## black-pork — 흑돼지

저장: assets/street/black-pork.png

```text
Place inspiration: Jeju City.
Scene: lived-in Jeju black pork grill restaurant along volcanic-stone street wall at blue hour, warm interior and stainless grill tables visible, conventional illuminated shop sign reading "흑돼지".
Text (verbatim): "흑돼지".
```

## teahouse — 찻집

저장: assets/street/teahouse.png

```text
Place inspiration: Gamcheon Culture Village, Busan.
Scene: small hillside tea shop beside colorful Gamcheon houses and steep alley, ocean glimpse in distance, modest painted wood hanging sign with Korean word "찻집".
Text (verbatim): "찻집".
```

