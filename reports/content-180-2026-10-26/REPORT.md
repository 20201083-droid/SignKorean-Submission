# 180개 콘텐츠 실제 브라우저 검증

검증일: 2026-10-26. 격리된 HTTP origin `127.0.0.1:8769`에서 실행했다. 기존 file:// 저장소는 수정하지 않았다.

## 실제 조작 결과
- PASS: 카테고리 6개 모두 30개 표시. Food/Transport/Shopping/Stays/Places/Safety 각각 목록에서 신규 카드를 선택해 학습 진입.
- PASS: 분식 Meaning/접힌 설명 펼치기, 팝업 닫기, 북마크, I know this, Undo 복귀.
- PASS: 승강장 Meaning/Next sign/Undo. 일반 진행 표시는 최대 10개.
- PASS: 관계자 외 출입 금지 320×568에서 원문이 잘리지 않음. 뜻 확인 전 번역은 노출되지 않음.
- PASS: 해당 신규 카드의 일본어/중국어/한국어 Meaning, 출처 구분 표시. 한국어 Next 버튼 top498/bottom552, 화면 내부.
- NOT TESTED: 실제 Galaxy 터치, 시스템 바와 앱 간 거리, 기기 글꼴, 스피커 출력. `adb devices` 연결 목록 없음.

브라우저에서는 대표 카드를 검증했다. 154개 각각의 동작은 자동 테스트로 검사했고, 브라우저에서 154개 전체를 하나씩 클릭해 검수한 것은 아니다. 3×10 세션 완료/전체 기록 유지/전체 번역 검사는 자동 테스트 결과다.

## 실제 캡처 (12장)
아래 JPEG는 실제 앱 화면이다. 임의 생성 목업이나 정적 HTML 스냅샷이 아니다.

| 화면 | 캡처 |
|---|---|
| 6개 카테고리 | [390](categories-390.jpg) |
| Food | [분식 카드](food-390.jpg), [설명](food-meaning-390.jpg) |
| Transport | [승강장 카드](transport-390.jpg), [Meaning 320](transport-meaning-320.jpg) |
| Shopping | [면세점 카드](shopping-390.jpg) |
| Stays | [체크인 카드](stays-390.jpg) |
| Places | [찜질방 카드](places-390.jpg) |
| Safety | [관계자 외 출입 금지 320](safety-320.jpg) |
| 다국어 Meaning | [일본어](ja-meaning-320.jpg), [중국어](zh-meaning-320.jpg), [한국어](ko-meaning-320.jpg) |

Food 설명 캡처는 마지막 업종 표현 보정 전 촬영되어 유형이 음식명으로 반복된다. 최종 데이터는 이를 Restaurant or food shop으로 구분해 수정했으며 원문/맥락은 동일하다. 대표 캡처는 브라우저 캐시를 포함한 당시 화면의 증거로 보존한다.

## 자동 검증
54개 테스트 통과. 카테고리별 30개·고유 ID·이미지·네 언어·SVG 텍스트/폭·기존 사진/음성·154개 신규 평가/Undo/북마크 및 6개 카테고리 3×10 학습을 검증한다.

최종 Android 디버그 APK 빌드 성공(35초). APK ZIP에서 SVG 154개/기존 Typecast MP3 20개 및 실제 소스 해시 일치를 확인했다.

신규 SVG 총 206,198 bytes. 외부 파일 요청 없이 번들에서 로드된다. 실제 사진 6개와 기존 AI 20개는 변경하지 않았다.
