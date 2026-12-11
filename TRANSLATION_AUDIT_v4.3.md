# SAHAYA AI v4.3 — Translation catalogue audit

## Catalogue validation

- Supported languages: English, Telugu, Hindi, Tamil, Kannada, Malayalam.
- Catalogue rows: 435.
- Every row has exactly six non-empty columns.
- Duplicate English keys: 0.
- Inventory page and lifecycle actions have translations in all five non-English languages.
- Browser language preference remains in `localStorage` (`sahaya_lang`).
- Mutation observer handles added/changed text and the supported placeholder, title, alt and accessibility attributes.

## Source-literal spot check

A conservative scan of quoted, title-case string literals in `index.html`, `app.js`, `profile.js`, and `track.html` found no missing entries for the major user-facing strings. Remaining unlisted literals are implementation/brand terms (`PATCH`, `SAHAYA`), the keyboard key name (`Escape`), and concatenation prefixes / validation fragments that are not complete UI messages. Some language names are intentionally displayed in their own native form.

## Important scope limitation

This is a catalogue completeness and source-literal spot check, not a full human linguistic review of every possible runtime-generated sentence. IVR responses, browser speech output, server validation text, dynamic combinations and third-party map controls can still contain untranslated or imperfectly localized text. The existing translation mechanism uses exact phrases and known phrase substitutions; it does not provide a guaranteed machine-translation fallback. Therefore this release does not claim that every possible runtime message has been linguistically verified by native speakers. The application has not been tested by six-language native-speaking reviewers.

## Suggested final localization QA

Before operational deployment, conduct a role-by-role walkthrough in all six languages on desktop and mobile, including login, registration, request submission, SOS, assignment lifecycle, phone/IVR simulation, family tracking, map controls, notifications, profile validation, and all inventory modal/error states. Verify wording with native speakers and add any observed runtime strings to `locales.json`.
