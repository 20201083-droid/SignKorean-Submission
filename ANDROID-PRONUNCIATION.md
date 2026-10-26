# Korean pronunciation on Android

- Existing 20 Typecast MP3 clips are unchanged and bundled. The default provider is still Typecast; Gemini remains unavailable unless dedicated local clips exist.
- Other active lessons use the app-local `KoreanTts` Capacitor 8 plugin. This calls Android `TextToSpeech`, not Web Speech API, a paid service, or an app server.
- `ttsText` is independent of the UI locale and visible Latin brand lettering. For example, daiso reads 다이소, OLIVE YOUNG reads 올리브영, and PC방 reads 피시방.
- On Listen, the bridge checks the installed engine, Korean language availability and voices. It excludes voices marked not installed, preferring an installed offline Korean voice. Network-only voices are explicitly identified and blocked while offline.
- Android voice settings can be opened from Learning preferences → Pronunciation voice. An engine/voice installation may require an initial internet download. Recheck after returning to the app. Offline playback is conditional on the device's installed offline Korean voice data, not guaranteed by the APK alone.
- Repeated taps toggle playback safely. Navigation, ratings, Undo, UI-language changes, app pause and page exit cancel playback. Late initialization/results are ignored after cancellation; failed synthesis returns the control to idle.
- On desktop/browser, missing MP3s honestly show that device pronunciation requires the Android app. A browser playback test cannot verify native audio or a Galaxy speaker.

## Galaxy S22+ acceptance checklist

1. Update the installed app without uninstalling it. Check existing language, bookmarks and progress.
2. Set Samsung or Google TTS as the system engine and install Korean voice data. Use the preferences status message to confirm availability/offline capability.
3. Play one original MP3 and one new sign from each of the six categories. Check Korean text/voice match in all four UI languages.
4. Switch to airplane mode and repeat. MP3s/images must work; device TTS requires an offline voice. Test the missing-data and network-only messages where possible.
5. Tap Listen rapidly, change card, Undo, change UI language, lock/unlock the phone and leave/resume the app. Confirm no overlapping or stuck speech.
6. Check three-button and gesture navigation safe areas and Meaning sheet on the device. Existing safe-area configuration is unchanged.

## Implementation references

The bridge registration follows [Capacitor 8 custom native code](https://capacitorjs.com/docs/android/custom-code). Engine/language checks and synthesis use [Android TextToSpeech](https://developer.android.com/reference/android/speech/tts/TextToSpeech); offline selection uses [Voice.isNetworkConnectionRequired](https://developer.android.com/reference/android/speech/tts/Voice).
