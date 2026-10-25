# 대량 콘텐츠 등록 절차

후보는 candidates.json에서 관리하며 앱에 로드하지 않습니다. 기존 ID는 baseline-25.json으로 보존 검증합니다.
카드의 단일 원본은 street-content.js입니다. 신규 카드는 translations.en/ja/zh-Hans로 설명을 분리하고 기존 SignKoreanLocalize를 재사용합니다.
기존 i18n.js를 통해 새 카드의 ja/zh-Hans를 노출하며 기존 영어/번역을 변경하지 않습니다.

1. 후보의 한국어 표기·업종·이용 맥락 확인. 숫자만 다른 표지나 브랜드 별칭은 한 학습 대상으로 묶습니다.
2. 원본 파일 페이지에서 저작자·라이선스·원본 URL·촬영일 확인. 출처 문서에 기록합니다.
3. 간판 글자를 직접 확인하고 사진과 signText/ko가 일치하는지 검토합니다. 브랜드 원문은 signText, 한국어 명칭은 ko에 구분합니다.
4. 간판이 충분히 보이는 작은 파일/허용된 썸네일을 우선 확보하고 이미지 변경 사실·동일조건변경허락을 표시합니다.
5. imageSourceType/credit/license/licenseUrl/sourceUrl/originalUrl/changes/sha256와 review(textMatch,legible,placeContext,reviewer,date)를 기록합니다.
6. en/ja/zh-Hans 의미·맥락, 장소일 때만 업종/설명을 작성합니다. 일반 경고문에 장소를 꾸며내지 않습니다.
7. 음성이 없으면 audioStatus=unavailable. 기존 audio manifest의 ID+한국어 일치만 재생합니다. audioPath는 실제 파일이 있을 때만 기록합니다.
8. 파일 확보 후 SignKoreanImageAssets 등록. node scripts/validate-content.mjs, npm test, npm run android:build 실행 후 후보 status/publishedId 갱신합니다.

검증기는 ID·정규화한 학습 문구 중복, 카테고리·종류, 이미지 경로·존재·해시·재사용, 기존 ID/분류/이미지 경로 보존,
기존 설명 필드의 ja/zh 번역 누락, 신규 카드의 세 언어·편집 검토, Typecast 텍스트/파일 해시를 검사합니다.
같은 사진을 다른 대상으로 쓸 때는 review.distinctTarget과 textMatch 검토가 필요합니다.
문자열 검사와 true 플래그만으로 라이선스나 실제 가독성이 보증되지 않으므로 사진 육안 검토는 필수입니다.
baseline의 기존 AI 20개는 외부 재사용 권리 미검증 상태를 그대로 보존합니다. 신규 실사 검증 완료와 혼동하지 않습니다.

성능: 카테고리 목록의 사진은 loading=lazy로 화면 근처에서만 로드합니다. 학습은 현재+다음2장만 표시하고 세션은 최대10개입니다.
카테고리 ready 집합은 행마다 재계산하지 않고 한 번 계산합니다. 후보 301개는 배포 번들에 복사하지 않습니다.
300개 테스트는 메모리 전용 가상 카드로 실행하며 실제 등록 수나 사진 확보 실적으로 계산하지 않습니다.
실제 300개 고해상도 콘텐츠의 기기 시작시간/메모리 벤치마크는 아직 수행하지 않았습니다.
