# SignKorean Android 실행

기존 HTML 디자인과 인터랙션을 Capacitor로 감싼 Android 앱입니다.
사진 20장과 다운로드된 Typecast 은경 MP3가 APK 내부에 포함됩니다.
Gemini 음성 생성 상태는 기존과 동일하며, 없는 음성을 새로 생성하지는 않습니다.
API 키가 있는 `.env`는 앱에 포함되지 않습니다.

## 설치된 도구

- 기존 Android Studio, Android SDK(API 36), ADB, Android Emulator를 재사용합니다.
- 빌드용 Java 21은 프로젝트 `.tools/java21`에 별도로 설치합니다.
- Gradle 8.14, Capacitor 8.5.3을 사용합니다.
- `SignKorean_API36`은 Android 16(API 36), Pixel 6 화면, RAM 2GB, 데이터 2GB로 설정했습니다.
- 이 PC의 구형 GPU 드라이버에 맞춰 가상 기기는 SwiftShader 소프트웨어 그래픽을 사용합니다.
- Windows에서는 Android 실행을 지원합니다. iPhone 시뮬레이터/앱 빌드는 Mac과 Xcode가 필요합니다.

## 실행

이 프로젝트 폴더의 터미널에서:

```powershell
npm run android:run
```

웹 파일을 복사하고 디버그 APK를 빌드한 다음, 연결된 Android 기기에 설치합니다.
연결된 기기가 없으면 `SignKorean_API36` 에뮬레이터를 시작합니다.
첫 빌드는 Gradle 의존성 다운로드 때문에 시간이 걸립니다.

APK만 빌드하려면 `npm run android:build`, Android Studio로 열려면
`npm run android:open`을 사용하세요. Studio의 Gradle JDK는 `.tools/java21` 아래 JDK 21을 선택하세요.

APK 위치: `android/app/build/outputs/apk/debug/app-debug.apk`
테스트용 디버그 빌드이며 앱스토어 배포용 서명은 별도입니다.

## 실제 Android 휴대폰

1. 휴대폰 설정에서 개발자 옵션을 활성화하고 USB 디버깅을 켭니다.
2. USB로 PC와 연결하고 휴대폰에 표시되는 디버깅 허용을 확인합니다.
3. 에뮬레이터 등 다른 기기를 종료하고 `npm run android:run`을 실행합니다.

여러 기기를 동시에 연결한 경우 스크립트는 임의로 선택하지 않고 멈춥니다.
이때 `adb devices`로 대상 ID를 확인하고 `adb -s 대상ID install -r APK경로`를 사용하세요.
휴대폰 보안 설정 및 USB 디버깅 허용은 사용자가 직접 결정해야 합니다.

## HTML 수정 후

`npm run android:run`을 다시 실행하면 변경한 웹 파일과 로컬 음성이 반영됩니다.
이미 설치된 앱을 업데이트하며, 일반적으로 기존 학습 기록은 유지됩니다.
브라우저에서 쌓인 기록은 Android 앱과 별도입니다.

## 확인 결과 (2026-10-21)

- `npm test`: 30개 통과.
- `npm run android:build`: 실제 디버그 APK 빌드 성공(약 62MB).
- APK 내부: 간판 사진 20장, Typecast MP3 20개, `.env` 0개 확인.
- Android 에뮬레이터 설치 및 실행 성공, 온보딩 화면 확인.
- 실제 USB 휴대폰 실행과 앱 전체 상호작용/음성 재생의 기기 검증은 아직 하지 않았습니다.
- 8GB 메모리 PC라 첫 부팅이 느릴 수 있습니다. 사용하지 않는 앱을 닫으면 도움이 됩니다.
- 다운로드 임시 파일 자동 정리는 실행 환경 정책에 차단되어 `.tools`에 남아 있습니다.
