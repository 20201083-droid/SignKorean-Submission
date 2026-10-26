# Photo-first publication contract

The current release uses **120 active cards: 20 per situation**. The historical 180-card catalog remains intact; 60 SVG lessons are inactive archives, not deleted lessons and not part of the displayed counts. `CONTENT-180.md` and the earlier pilot report describe historical stages, not the current release target.

## Media and speech

| Resource | Active count |
|---|---:|
| Original licensed real photos | 6 |
| Original AI street images | 20 |
| User-approved pilot photo-style AI images | 12 |
| Additional reviewed photo-style AI images | 82 |
| Total photo-centered cards | 120 |
| Original Typecast MP3 routes | 20 |
| Native Android Korean TTS routes | 100 |

All 82 new assets were generated with the **built-in image_gen**, inspected for Korean sign lettering and scene context, and converted without cropping to WebP (20,740,638 bytes total). They are fictional teaching scenes, not real photographs or verified shops. Original photos and their licenses are unchanged. Individual prompts, saved image paths, source generation filenames, SHA-256 hashes and review flags are in `content/photo-generation/`; the full prompt/selection set is `content/photo-first-120.json`.

All 180 IDs and four-language teaching fields are retained. The 301-candidate planning document is separate: it contains 180 retained registered records (including the 60 archives) and 121 pending plans. Neither figure is the active card count.

## Safe editing / regeneration

- Selection is explicit, not the first 20 rows. All original 26 and all pilot 12 remain active, including food-047 and safety-032.
- `scripts/activate-photo120.mjs` requires 82 existing, reviewed files and matching hashes before writing the publication policy. It checks six groups of exactly 20. Repeated runs are byte-identical.
- `scripts/build-recreated-signs.mjs` retains reviewed photo overrides and restores the publication policy when rebuilding archived source illustrations.
- `scripts/validate-content.mjs` distinguishes stored catalog counts from active publication counts. `scripts/build-web.mjs` refuses an invalid publication.
- The app filters inactive IDs only for presentation. It does not delete stored bookmarks, events, due dates or streaks. If an existing session includes inactive IDs, its original is retained in `archivedSessions`, and the active session is projected onto remaining active cards. Design preview never writes normal learner storage.
- Sessions remain at most ten cards. Automated tests exercise two disjoint batches of ten in each category; the Safety category was also completed in two batches through real browser button interactions.
- Missing MP3s use `ttsText` with the local Android bridge. Browser-only environments do not pretend to have native speech. See `ANDROID-PRONUNCIATION.md` for offline requirements and Galaxy checks.

## Review materials

- `reports/photo-first-120/gallery.html`: all 120 active content images, sourced from validated catalog data.
- `reports/photo-first-120/screenshots.html`: 22 actual app browser screenshots, not generated mockups.
- `reports/photo-first-120/publication.json`: active/archive/category counts.
- `reports/photo-first-120/REPORT.md`: verification scope and limitations.
