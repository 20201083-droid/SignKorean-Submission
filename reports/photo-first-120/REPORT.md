# SignKorean photo-first 120 verification

Verified on 2026-10-27. Branch: `feature/photo-first-180`. Scope supersedes the historical 180-active-card release target; no rollback or branch replacement was used.

## Content result

| Category | Active | Archived | Stored IDs |
|---|---:|---:|---:|
| Food & cafés | 20 | 10 | 30 |
| Transport | 20 | 10 | 30 |
| Shopping & payment | 20 | 10 | 30 |
| Stays & buildings | 20 | 10 | 30 |
| Everyday places | 20 | 10 | 30 |
| Safety & notices | 20 | 10 | 30 |
| Total | 120 | 60 | 180 |

All original 26 assets and 12 approved pilot photos remain active and unchanged. The 82 additional photo-style AI assets were generated with built-in image_gen, visually inspected individually for the Korean target and scene context, and converted to WebP without cropping. Their combined size is 20,740,638 bytes. Active content has no SVG cards. Archived SVG files and all IDs/data remain in the repository for future improvements. Four-language meanings and applicable place/context fields are preserved; validation found no missing required translations.

Photo composition: real licensed photos 6 + original AI scenes 20 + approved pilot photo-style AI scenes 12 + new photo-style AI scenes 82 = 120. Generated scenes are explicitly distinguished from real photographs and verified businesses. No new paid speech/image API, Gemini API or runtime translation service was called.

## Verification evidence

| Check | Result | Scope |
|---|---|---|
| Automated regression suite | PASS 65/65 | `npm test`, including Android bundle, publication counts, translations, state retention, two batches per category and audio tests |
| Original 20 MP3 integrity | PASS | Existing manifest text, paths and SHA-256 hashes; no recordings changed |
| All 100 native-TTS routes | PASS, mocked bridge | UI actions invoke each card's own Korean `ttsText`; no unrelated MP3 reused |
| Native implementation | PASS, build/static | Local Capacitor 8 plugin, engine/Korean data checks, offline preference, cancellation, settings and errors compile into APK |
| Real Android speaker/engine output | NOT TESTED | `adb devices` reported no device; do not equate bridge mocks or compilation with audible pronunciation |
| Browser rendering | PASS, representative | Six new photo lessons load at 390×844; full photo preserved with contain, target readable, no answer before Meaning |
| Browser learning flow | PASS, actual UI | Meaning/open/close/context/Next, I know this, Undo, bookmark/Saved, enlarge image, resume and category replacement |
| Twenty-card continuation | PASS, actual UI | Safety completed in two ten-card sessions; 20 image paths collected, 20 distinct; second session showed 10 ready today |
| Language and persistence | PASS | Four-locale automated checks; actual ko/ja/zh/en settings changes, reload retained selected Korean UI, 20 learned and saved 분식 |
| Small screen | PASS, representative | 320×568 learning controls all 48px high, bottom 552px; main navigation about 48.2px high, bottom 556px; sheet footer and Next sign visible |
| Archived records | PASS, isolated storage tests | Retired bookmarks/events/due/streaks unchanged; original mixed session retained, active projection and reload safe; preview never writes learner storage |
| Photo publication compiler | PASS | Two consecutive activations produced identical source hashes |
| Debug APK | PASS | `npm run android:build`, 71 Gradle tasks, final build successful; nonfatal existing flatDir/SDK XML warnings |
| APK contents | PASS | 94 WebP assets, original image files, 20 MP3s, native KoreanTtsPlugin in DEX; bundled app.js/catalog equal source; no .env/node_modules in web assets |

The APK is `android/app/build/outputs/apk/debug/app-debug.apk` (98,825,166 bytes, approximately 94.2 MiB). Package ID and signing configuration were not changed. Install as an update rather than uninstalling; on-device upgrade/data retention is still a Galaxy acceptance check.

## Audio availability, not a false playback claim

There are 120 configured Korean pronunciation routes: 20 existing Typecast MP3s plus 100 Android device-TTS routes. The latter actually speak only when the device has a working Korean engine and voice data. Installed offline Korean voices are preferred; network-only voices are labeled and blocked when offline. Missing engine/data, synthesis failure and cancellation are handled. No Web Speech fallback is used. The desktop browser honestly displays an Android-app requirement; clicking its unavailable pronunciation button was verified to show that notice.

Actual speaker audibility, naturalness of Samsung/Google voices, first-install voice data, airplane-mode speech, rapid Galaxy touches, hardware back/home and three-button/gesture insets remain **NOT TESTED on physical Galaxy**. See `ANDROID-PRONUNCIATION.md`.

## Screens and limitations

- `screenshots.html`: **22 actual browser screenshots**, not HTML mockup renders or generated screenshots.
- `gallery.html`: all 120 active **content assets**. This is a content gallery, not a claim that every asset received a separate mobile app screenshot.
- All 82 source images were visually reviewed; six representative new cards received direct app/mobile rendering checks. New metadata mobileVerified is true only for those six.
- Existing Sign details has empty optional Word by word / Good to know / Try saying it sections for some newer cards (P2, outside this content/audio scope); Meaning's optional teaching sections render correctly. No redesign was performed.
- Sign-in/cloud sync, notifications and download toggles remain prototype settings. They were not implemented as backend services in this work.
- User's file:// storage was untouched. Browser testing used an isolated loopback origin at port 8772; automated tests used isolated mocked stores.

## Git delivery units

1. `ea3b8dc`: curate 120 targets and archival publication policy.
2. `a0db7dc`: 82 reviewed photos, provenance and catalog connection.
3. `02a9ae2`: active filtering/data preservation and native Korean TTS.
4. Verification commit: tests, documentation, 22 captures and galleries (see Git log).

Only `feature/photo-first-180` is eligible for the requested push. main/develop/other feature refs remain unchanged. Unrelated Lookout folders/ZIP, branding, downloader script, credentials and APK/build outputs are excluded.
