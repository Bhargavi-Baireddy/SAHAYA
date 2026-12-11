# SAHAYA AI v4.3.4

## Windows startup
1. Extract the complete ZIP into a new folder.
2. Close any previously running SAHAYA terminal windows.
3. Double-click `run_windows.bat`. It checks port 8000 and stops an older listener so the browser cannot keep using an old server copy.
4. Open http://127.0.0.1:8000 and press Ctrl+F5.
5. Sign in as an administrator and open **Ghat resources**.

The default database is `sahaya.db` in the project root. If the environment variable `SAHAYA_DB` is set, that explicit path takes precedence. The Admin/Helpdesk inventory page now has a read-only diagnostic endpoint at `/api/resources/diagnostics` that reports the exact database path and record totals used by the running server.

## Demo data notice
Bundled demo inventory is illustrative and must be verified on-site. Existing real inventory records are not overwritten. If a legacy database has no ghat rows at all, the migration creates three clearly-labelled demo ghats, then initializes demo equipment. Existing ghats and user records are preserved.

## Tests
Run `python -m pytest -q` from the project root after installing `requirements-dev.txt`.


## v4.3.4 hotfix
- Fixed Ghat Resources KPI cards remaining at their initial zero placeholders. The page now invokes the shared counter renderer after loading API summary values.
- No inventory records or existing features are changed by this frontend-only fix.


## v4.4.1 — Preventive Pilgrim Safety

- Pilgrim dashboard shows coordinator-reported ghat operational status, verified safety announcements and a safety concern reporting form.
- Admin/Helpdesk Safety Desk can update ghat status with a named information source and review/triage submitted safety reports.
- Admins can publish verified announcements after confirming the speaker and wording offline.
- Status is explicitly not sensor-derived crowd density. `UNKNOWN` means no verified update is available. Never treat low assistance-request counts as proof that a ghat is safe.
- New storage is additive: `ghat_safety_status`, `safety_announcements`, and `safety_incidents`; existing tables and records are retained.
- Emergency reports do not replace 108/112 or on-site police/event-control response.


## v4.4.1 — Wheelchair-safe route guidance

- Pilgrims can optionally capture pickup GPS and select a destination point on the map when requesting wheelchair or mobility assistance.
- Assigned volunteers can share their current GPS location and request a route plan.
- Route guidance is calculated only from administrator-mapped path segments that are marked wheelchair accessible, contain no stairs, and are not closed.
- Congestion weighting uses staff-reported segment conditions (LOW/MODERATE/HIGH/UNKNOWN), not live traffic sensors.
- Administrators add path segments from **Ghat map → Add accessible path segment** by selecting two map points and recording stairs, accessibility verification, surface and reported congestion.
- If GPS, a mapped path or a verified connection is missing, the app refuses to invent a route and asks staff to verify a safe path.

**Operational note:** The feature requires on-site mapping and verification before real-world use. OpenStreetMap basemap display is not proof of wheelchair accessibility. Browser GPS requires user permission and a secure context (localhost is supported). The prototype does not provide turn-by-turn voice navigation or live traffic feeds.


## SAHAYA Voice Companion (additive feature)

After signing in, use the floating **SAHAYA** microphone button from any dashboard or module.
The companion supports text chat, browser speech recognition, and spoken responses in the
currently selected application language. Speech output first uses the authenticated server-side
Azure Speech Neural TTS integration with a language-pinned Indian voice; if Azure is not
configured or temporarily unavailable, it uses a browser voice only when the browser exposes an
exact or base-language match. It never falls back to an English/Hindi voice for a different
requested language. Text chat remains available if neither voice source can speak the language.
The language is shared with the existing application selector and changes without a page reload.
It keeps conversation history in the open browser session only. Microphone permission is
requested by the browser when voice input is started; speech recognition remains browser/OS dependent.

### Six-language speech output setup (Azure Speech)

Azure Speech's current official voice catalogue lists text-to-speech locales and neural voices for
all six required locales. SAHAYA uses these voice names:

| Application language | Locale | Azure Neural voice |
| --- | --- | --- |
| English | `en-IN` | `en-IN-NeerjaNeural` |
| Telugu | `te-IN` | `te-IN-ShrutiNeural` |
| Hindi | `hi-IN` | `hi-IN-SwaraNeural` |
| Tamil | `ta-IN` | `ta-IN-PallaviNeural` |
| Kannada | `kn-IN` | `kn-IN-SapnaNeural` |
| Malayalam | `ml-IN` | `ml-IN-SobhanaNeural` |

1. Create an Azure AI Speech resource in the Azure portal and copy its key and region.
2. Set `AZURE_SPEECH_KEY` and `AZURE_SPEECH_REGION` in the server process environment. The values
   are read only by FastAPI and are never sent to the browser. `.env.example` documents both.
3. Restart SAHAYA. The frontend calls the authenticated `POST /api/voice/tts` endpoint, which
   returns a non-cacheable MP3 stream. The client replaces/stops earlier audio when replaying,
   closing the assistant, or changing the application language.

For Windows PowerShell before starting the server:

```powershell
$env:AZURE_SPEECH_KEY = "your-speech-resource-key"
$env:AZURE_SPEECH_REGION = "your-resource-region"
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

For Linux/macOS:

```bash
export AZURE_SPEECH_KEY="your-speech-resource-key"
export AZURE_SPEECH_REGION="your-resource-region"
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Do not commit real credentials. The existing app does not automatically load `.env`; export the
variables or configure your process manager/secret store. Azure subscription, network access,
regional availability, quota and billing apply. If credentials are absent or the provider fails,
SAHAYA checks browser voices after `voiceschanged` and accepts only matching `en`, `te`, `hi`,
`ta`, `kn` or `ml` voices. If no matching voice exists, it displays an explicit error and keeps
the text response available. Browser voice availability is not guaranteed by the app.

Official voice catalogue: https://learn.microsoft.com/en-us/azure/ai-services/speech-service/language-support

### Speech verification and limitations

- Automated test coverage: all six locales are checked against the configured voice name, SSML
  locale, escaped sample text, authenticated endpoint and MP3 response handling. Tests mock the
  Azure response; they do not synthesize or listen to real audio.
- Browser fallback: code waits for `voiceschanged`, accepts only a matching locale/base-language
  voice, and reports when none is installed. The actual voice inventory depends on the visitor's
  browser and operating system.
- Live pronunciation verification requires valid Azure credentials, a reachable Azure Speech
  region, and listening to the generated audio on a real browser/device. That live audio check was
  not possible in the development/test environment; do not treat the mocked tests as proof of
  audible pronunciation.

### Optional AI configuration

The assistant works without an external AI key using its built-in multilingual SAHAYA guidance.
For natural-language AI replies, copy `.env.example` to `.env`, set `OPENAI_API_KEY`, and set
`SAHAYA_AI_MODEL` / `SAHAYA_AI_BASE_URL` if using a compatible provider. Load those values into
the server process environment before starting Uvicorn (the application does not automatically
read `.env`, and no key is exposed to browser code). The AI endpoint is authenticated with the
same session token as the rest of the application. If the provider is unavailable, the endpoint
falls back to local guidance.

The assistant does not submit assistance requests, assign volunteers, access GPS, or send SOS.
It provides guidance only. For immediate emergencies in India, call 112 or 108 and alert nearby
event staff. It does not replace existing emergency workflows.

### Voice Companion files

- `app/static/voice.js` — floating multilingual chat, browser speech input/output, session history.
- `app/static/styles.css` — appended styles for the companion.
- `app/main.py` — authenticated `/api/voice/chat` and `/api/voice/tts` endpoints; Azure credentials remain server-side.
- `app/static/index.html` and `app/static/app.js` — load and mount the companion only after login.
- `.env.example` — optional server-side AI and Azure Speech configuration template.
- `tests/test_api.py` — authenticated TTS, locale-to-voice mapping and provider-not-configured tests.
