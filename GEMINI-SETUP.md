# Gemini Flash TTS 음성 준비

현재 Typecast 은경 MP3 20개는 실제 다운로드되어 앱에서 재생된다. Gemini 음성 선택 UI와 다운로드 코드는 준비됐지만, Gemini API 키 설정과 모델 목록 조회(HTTP 200)는 확인했으나, Google이 음성 생성 요청을 `403: Your project has been denied access. Please contact support.`로 거절해 실제 Gemini MP3는 아직 생성되지 않았다.

## 현재 필요한 조치

Google AI Studio의 해당 프로젝트 상태를 확인하고 Google 지원에 위 접근 거부 메시지로 문의해야 한다. API 키를 다시 공유할 필요는 없다. 앱·다운로드 코드에서 제한을 우회하거나 프로젝트 결제 설정을 변경하지 않는다.

## 키 설정과 재개 방법

1. [Google AI Studio](https://aistudio.google.com/api-keys)에서 Gemini API 키를 만든다. 사용 가능한 프로젝트와 TTS 모델 할당량이 필요하다.
2. 프로젝트 폴더의 `.env`에 기존 Typecast 키를 유지하면서 다음 줄을 추가한다. 키를 채팅이나 HTML에 넣지 않는다.

   ```dotenv
   GEMINI_API_KEY=발급받은키
   ```

3. 설정했다고 알려주면 음성 생성을 진행할 수 있다. 직접 실행하려면 프로젝트 폴더에서 다음 명령을 실행한다.

   ```powershell
   npm run audio:gemini
   ```

API가 모델 접근 권한·할당량 오류를 반환하면 AI Studio에서 해당 프로젝트 설정을 확인한다. 이 스크립트는 결제 설정을 변경하지 않는다.

## 생성 방식

- 공식 문서 확인 기준 기본 모델은 `gemini-3.8-flash-tts`, 기본 목소리는 따뜻한 성격의 `Sulafat`이다. 설정은 `gemini-audio.config.json`에서 관리한다.
- Google의 비스트리밍 REST `interactions` API에서 완료된 WAV 원본을 받은 후 로컬에서 128kbps MP3로 인코딩해 저장한다. Live API나 실시간 스트리밍은 사용하지 않는다.
- Typecast와 동일한 20개 한국어 표현을 생성한다. 원문과 말투 지시를 분리해 말투 지시가 낭독문에 섞이지 않도록 한다.
- 저장 위치는 `assets/audio/gemini-flash/*.mp3`, 연결 정보는 `assets/audio/gemini-manifest.json`과 `.js`다.
- 파일 형식·샘플레이트·해시를 확인한다. 변경 없는 파일은 재사용하고, 실패 시 정상 완료한 파일을 보존해 다음 실행에서 이어서 생성한다.

## 앱에서 선택

학습 화면 왼쪽 위의 목소리 버튼 또는 Profile → Learning preferences → Pronunciation voice에서 선택한다.

- Typecast · 은경: 기존 MP3
- Gemini Flash · Sulafat: 생성 후 저장된 MP3

아직 파일이 없는 목소리는 준비 중으로 표시한다. 일부 표현만 생성된 경우 해당 파일이 없는 표현은 안내를 표시하며 다른 목소리로 자동 대체하지 않는다. 재생 중 선택을 바꾸면 이전 음성을 멈춘다. 일반 앱에서는 선택을 localStorage에 저장하며, `#preview`는 미리보기이므로 새로고침 시 초기화된다.

## 공식 문서

- [Gemini TTS 생성·파일 저장·목소리](https://ai.google.dev/gemini-api/docs/speech-generation)
- [Gemini API 키 설정](https://ai.google.dev/gemini-api/docs/api-key)

실제 Gemini 생성 API를 호출했으나 프로젝트 접근 거부로 중단했다. 테스트는 가상 API 응답을 사용해 실제 MP3 인코딩·파일 저장·재사용·실패 복구 및 앱 목소리 전환을 검증한다. 브라우저 도구는 현재 열린 로컬 `file://` URL 접근을 정책상 차단하여 실제 Listen 클릭·스피커 재생 확인은 수행하지 못했다.
