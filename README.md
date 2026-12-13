# Karigar Saati V3

## Four-digit PIN accounts and optional speaker research

The current sign-in screen uses an account number and a four-digit PIN. It does
not invoke device passkeys or ask to connect a phone. On registration the server
generates a public eight-digit account number. The browser can remember that
number for next time; the PIN is cleared from the form after submission and is
never saved in browser storage or spoken. Keep the number for use on another
device. Display names are optional and are not account identifiers.

This is a local prototype: a four-digit PIN has only 10,000 possibilities, and
unvalidated voice comparison does not turn it into strong account authentication.
Do not use this setup for real seller accounts, payments or sensitive records.
For production, use stronger account authentication and an evaluated recovery
process. There is no voice-based PIN reset or forgotten-PIN bypass.

The server stores a unique salt and scrypt hash protected by a separate HMAC
server secret. Scrypt uses N=2^17, r=8, p=1. The server secret is a mode-0600 file
outside the account database under the ignored data directory. This protects
against a database-only disclosure, not a compromised server. Three wrong PIN
attempts lock that account's sign-in for 15 minutes across cookies and IP changes.
Thirty failed sign-ins per client IP in 15 minutes trigger an additional limit.
Successful login rotates the HttpOnly, SameSite=Strict session cookie; HTTPS
adds Secure. Use HTTPS when hosting and set the exact `SAATI_ORIGIN`. For this
checkout, use **http://localhost:8001/**. Sessions expire after 30 minutes.

After PIN sign-in, the artisan can consent to local speaker research and record
three different 3–15 second clips. The reused WeSpeaker/Silero adapters validate
the audio and generate an embedding. Raw clips are not retained after processing.
An account-bound AES-GCM encrypted profile expires after 30 days, with expired
profiles purged on startup and once per minute. Its key is a separate mode-0600
file. The owner can remove the profile in settings; revocation invalidates
pending enrollment/comparison results. Consent is unchecked by default, with
English, Hindi, Assamese and Telugu descriptions and spoken guidance. No earlier
personal recordings or profiles have been imported.

With a profile enrolled, the fresh spoken-code recording also gets a local voice
comparison. Scores remain experimental: no validated match threshold is configured,
and no speaker identity approval, clone resistance or acoustic replay protection
is claimed. The comparison is supplementary and does not independently grant
account access. A correct PIN plus the interaction code is the current access gate.

The fresh code expires after two minutes and permits three wrong/unclear completed
responses. Three failures block code attempts for 15 minutes. Failures are account
bound across refreshes and sign-ins; successful code completion is specific to each
login. Permission and network errors do not spend an attempt. Code recordings are transcribed locally on this server. This is not an independently verified liveness check. The backend
protects chat, photos, history and listing pages. Account records persist across
browser sessions after the proper sign-in. Earlier anonymous records are not
reassigned. Opening the root page again requires sign-in and a fresh code.

### Recorded code check

The code screen uses browser MediaRecorder rather than browser SpeechRecognition.
Tap Repeat the code, say the displayed digits separately, and tap Stop and check.
Recording also stops automatically after ten seconds. The server decodes the
recording locally, transcribes it with the configured local Whisper/SraVaani
models, then checks the code. The expected code is not supplied to the recognizer.
The screen displays what was heard and a checking status. Permission, transport
and model setup failures do not spend an attempt. Completed wrong/unclear speech
does. Expired challenges refresh without resetting failed attempts. The same
recording is reused for optional speaker comparison when consent/profile exists.
The earlier transcript-only endpoint remains an interaction-check compatibility
API and is not a second authentication factor. This remains a PIN prototype.

Generated English, Hindi and Telugu recordings were exercised through real local
HTTP transcription, matching and protected-state access. Hindi short-digit and
Assamese recognition still require native-speaker checks; synthetic tests do not
establish human accuracy, liveness or spoof resistance. The conversation's separate
Speak mode still uses its original browser speech loop.

### Local setup and checks

`./run.sh` installs the base dependencies. Install `requirements-speaker.txt` in
the same virtual environment for local speech/speaker research. Set
`SAATI_TTS_MODELS` for MMS and `SAATI_VOICE_MODELS` for the previous module's
verified speaker/VAD models and manifest. Models, PIN secrets, voice encryption
keys and account data are ignored by Git. No paid authentication or SMS API is used.

```sh
.venv/bin/python -m unittest discover -s tests -v
node tests/test_account_ui.js
node tests/test_access_ui.js
node tests/test_voice_ui.js
```

PIN tests cover hashing/salts, leading zeros, confirmation, lockouts across new
cookies, session rotation and account record ownership. UI tests ensure the PIN
is cleared and only the public account number is remembered. The previous
WebAuthn server adapter and signature tests remain for compatibility; the current
UI does not call it. Actual speaker processing was also tested on generated
synthetic audio; this is not a human speaker accuracy or spoof benchmark. Human
microphone recognition and voice enrollment still need manual testing.

## Added spoken page guidance

After verification, the welcome page explains the three task choices and highlights
previous products/sales, selling a new product, and other questions as it introduces
each option. Separate Chat and Speak controls select the input mode. Entering Chat
explains the conversation and highlights the microphone. Hear guidance repeats it;
Stop guidance stops it.
English, Hindi, Assamese and Telugu guidance use shared server-generated audio
from `/api/speech`, rather than installed device voices. Changing the welcome
language restarts the guidance. Browsers may require tapping Hear guidance once
before allowing audio. This feature does not request microphone access.

For this optional feature, install `requirements-speech.txt` and set
`SAATI_TTS_MODELS` in the ignored `.env` to the local MMS directory containing
`en`, `hi`, `as`, `te` and the SHA256 `manifest.json` produced by the previous
voice module's `voice.download_mms` utility. Model files and credentials are not
committed. These MMS checkpoints have a CC-BY-NC-4.0 license and are intended
here for the noncommercial prototype. The original Speak conversation still
uses the repository's existing browser speech loop; migrating that is a separate step.

A local student prototype: natural multilingual Lyzr conversation, product onboarding, browser speech, live camera capture, Serper shopping research, explicit price and publication confirmation, SQLite records and local demo listings. No paid plan or additional AI API is required by this code. No live Amazon writes.

## Start (macOS/Linux)

Unzip and open Terminal in `karigar-saati`. Run `./run.sh`. Open http://127.0.0.1:8000. Python 3.10+ required. The script creates `.env` from `.env.example` if absent. Stop with Ctrl+C, edit `.env` locally, and restart.

```env
LYZR_API_KEY=your_lyzr_key
LYZR_AGENT_ID=your_agent_id
SERPER_API_KEY=your_free_serper_key
SERPER_MAX_REQUESTS=100
```

Never share or commit keys. Use your existing Lyzr account and only a free Serper allowance if eligible; no paid top-ups or card. Serper advertises 2,500 introductory queries without a card (https://serper.dev/); availability and terms may change. The app defaults to a persistent 100 Serper request cap, maximum 2,500, and a daily Lyzr request cap (see below). Failures count, no automatic retries. The Serper counter tracks attempts per data directory. Check account credits and never enable paid top-ups. Uploads may have separate charges. If a key is blank, that service is not called. No live calls were made in tests.

## Lyzr Studio

Use the existing Saati agent, Memory enabled, global JSON output disabled, no search tool needed. Add the V3 protocol at the end of `agent_instructions.txt` to your existing instructions (or use the file as a base). API uses https://docs.lyzr.ai/agent-apis/agents/Chat. Agent replies are JSON for conversation/extraction and translated templates, plain text for optional vision and tool narration. Backend validates extracted types, never lets AI authorize publication, and can fall back to offline English guided workflow if no Lyzr key is configured. If a configured service fails, draft persists. The application requests all 22 scheduled languages plus English; real text support depends on selected model and has not been tested live. Browser speech recognition and synthesis availability varies by language/browser/OS. Choose the speech language before starting. Browser speech services may process audio online. In Speak mode, the transcript is sent automatically after a final recognition result; Saati speaks, then listens again. Pause or switch to Chat at any time; Hear again replays the last reply. Microphone stops during synthesis and network requests, pauses when the page is hidden or the camera opens, and stops after three silent attempts or permission errors. The browser may require another click to resume. Links and market evidence are displayed, not read aloud. If matching speech recognition/synthesis is missing, use text or another installed language.

Voice confirmations: price and full listing are separate turns, with strict literal yes/no matches (no model-inferred authorization) and a revision/stage check to reject stale or duplicated voice messages. Fixed localized review templates for English, Hindi, Kannada, Telugu, Tamil, Malayalam, Marathi, Gujarati, Bengali, Punjabi and Urdu; other scheduled languages request a translated template from Lyzr, validate placeholder structure, preserve exact saved values and cache it in the session. Failed translation falls back to English review and on-screen buttons; no voice approval until a supported review. All regional phrases and translations require native-speaker and real browser testing. Some interface labels, optional field labels and fallback/error messages remain English. This is not certified full multilingual accessibility. Do not use for real transactions.

## Workflow

Chat/Speak -> general conversation, or sell -> Lyzr extracts multiple explicitly stated fields, asks for missing information -> photo -> local sharpness/size check -> optional Lyzr vision -> Serper Google Shopping search -> price selection -> price confirmation -> complete review -> final confirmation -> local listing link. Product details are stored locally. Edits invalidate price and photo approval and rerun research (cached for 24 hours). General questions can interrupt the draft. The backend sends recent conversation and local records to Lyzr; avoid sensitive information. Photo is sent to Lyzr only if the optional vision endpoint is configured and a capture is explicitly confirmed.

Market research uses one Serper shopping query per uncached product, requests India results, filters INR prices and product/category terms, removes duplicate links and shows up to five candidates with price/link/retrieval date. Median and range are computed by Python. Results are asking prices, not verified identical products or real demand/sales; non-English titles or mismatched descriptions may produce no results. If unavailable, only an explicitly labeled cost-based 25% markup example is shown. No scraping, no invented results. The market evidence is also available to Lyzr in subsequent conversation. API results are cached 24 hours in local SQLite. After photo research, the same Lyzr agent narrates the authoritative market results in the chosen language; raw results and links remain under Details and sources. If Lyzr narration fails or adds unsupported numeric values, the backend uses the English evidence. Sales and operation results use the same narration path where applicable. Extra Lyzr calls also use provider credits.

Optional image analysis: configure `LYZR_ASSET_UPLOAD_URL`, `LYZR_ASSET_FILE_FIELD`, `LYZR_ASSET_CHAT_FIELD` only using verified values from your Lyzr deployment. The v3 chat API supports referenced assets, but this adapter's upload contract is unverified against live Lyzr; without it the app performs only local size/sharpness checks. It does not claim semantic image analysis. Photos are resized and EXIF stripped before upload.

Amazon boundary: local demo only. Real seller authorization, eligible account holder, SP-API, category-specific Product Type Definitions, validated attributes and hosted images, listing status and actual URL are future work. No fabricated Amazon URL or real sales. Optional captured fields are generic, not a complete Amazon listing schema. Demo link accessible only in the browser session that created it. Sales are distinct from listings; no Amazon order sync. Do not use for real seller data or public hosting. Server is loopback only, serialized for local demo; data and keys are not included in ZIP.

## Tests

`python -m unittest discover -s tests -v` from project folder. Tests use mock Lyzr and Serper results, plus real local HTTP workflow. No credentials required. Browser speech and live API functionality must be tested separately. Run `node tests/test_voice_ui.js` if Node.js is installed to simulate the listening/speaking lifecycle; it does not use real microphone/audio services.

## V3.1 diagnostic update
The chat path distinguishes invalid JSON, empty or malformed responses, request timeouts, network errors and HTTP status errors. Terminal warnings contain a diagnostic code and HTTP status only, not credentials or raw replies. List replies with literal line breaks inside JSON strings are accepted. The backend also accepts a JSON object as the API response payload. No automatic retries are added. Keep the existing .env and data/ directory when upgrading so credentials, saved drafts and Serper usage counts are preserved. Provider quotas still apply.

Camera capture requires HTTPS or localhost and browser permission. On a phone, use HTTPS. The photo step opens a live preview, with Retake and Use this photo. The UI has no file picker. The server accepts image bytes and cannot verify their origin. Ask for “my listings” to open saved products. Home, typing a message and tapping the microphone on a listing return to the conversation.


## Post-verification tasks and teammate integration

Conversation uses **Lyzr only**. There is no Ollama or local conversational-model
fallback. Configure `LYZR_API_KEY`, `LYZR_AGENT_ID` and `LYZR_CHAT_URL` on the
machine or server running this application. No conversation depends on a model
installed on the developer's Mac. This does not migrate the existing separate
speech/speaker research modules to hosted services.

After account sign-in and the spoken-code check, the home screen offers previous
products/sales, a new product, or other questions. The menu and deterministic
prompts share `static/task-copy.json` for English, Hindi, Assamese and Telugu.

Use the existing authenticated `POST /api/chat` contract for all three tasks:
`message`, `language`, `expected_revision`; voice requests also need `voice: true`
and `expected_stage`. Stable menu messages are `check product stats`,
`sell a new product`, `other questions`, and `raw material prices`. The response
keeps the existing `reply`, `speech_language`, `history`, `stage`, `product` and
`revision` fields. New optional fields are `material_request`, `material_market`
and `material_search_configured`. Source excerpts and URLs appear in the newest
assistant history entry's `evidence` field.

`assistant_tasks.py` handles these actions before open-ended Lyzr interpretation.
`engine.py` retains the existing product/photo/price/approval workflow for the
teammate's remaining steps. General conversation and flexible interpretation
continue through Lyzr. The Lyzr JSON intent schema adds `materials`; update the
existing Studio agent using `agent_instructions.txt`. Deterministic steps still
work when Lyzr rejects a request, but unrestricted general answers require a
working Lyzr connection. A configured key alone does not prove service access.

Product statistics count only this account's saved demo listings and recorded
sales; they do not claim live Amazon/Flipkart analytics. A new-product click
resumes an existing draft instead of erasing it. Stats and material-price
questions preserve that draft and never approve a price or publication.

`material_market.py` uses the existing Tavily connection for supplier search,
separate from the conversation engine. Configure `TAVILY_API_KEY`; basic search
only, at most five sources, six-hour cache, no automatic retries or upgrades.
`TAVILY_MAX_REQUESTS` defaults to 50 attempts per UTC month per data directory,
including failures, with a hard maximum of 100. This local cap is not a guarantee
about billing or other usage on a shared key; keep the provider account on its
free plan with paid top-ups disabled. Search sends only the material, unit and
city, never account identifiers, voice recordings or conversation history.

The assistant asks for those three fields before searching. Supplier excerpts
retain the price's unit and conditions, source URL and retrieval timestamp.
It does not average incompatible units, invent a price, or call a seller's asking
price a verified current market base price. No-price, quota and network failures
have explicit replies. Raw-material searches are distinct from the existing
Serper product-comparison step after a photo.

Validation: `python -m unittest discover -s tests -q` and
`node tests/test_tasks_ui.js`, plus the existing account, access and voice UI
checks. Provider tests use fixtures; a separate live Tavily smoke query succeeded.
The current Lyzr configuration passed a live connection smoke test on
13 December 2026: one short request returned valid conversation JSON. This
checks connectivity and the response envelope, not the complete product flow.
Serper credentials are configured but have not been tested with a live search.
No credential values are included in this handoff.


## Hosted-first preference and AI request budget

Use Lyzr for general conversation; no local conversational model fallback.
Routine task selection, simple product answers, account statistics and literal
confirmations do not need a language-model request. Speech modules have not yet
been migrated: using a hosted speech provider requires a chosen provider, usable
API credentials, language checks and confirmation of its free allowance. Do not
silently switch providers or upload existing speaker-enrollment recordings.

`LYZR_MAX_REQUESTS_PER_DAY=20` caps outbound chat attempts globally across this
server's accounts, per UTC day, including failures and optional narration or
translation calls. Set 0 to stop chat requests. Invalid configuration also stops
requests; values above 100 are clamped to 100. The shared counter is stored in
`SAATI_DATA_DIR/ai-budget.db`, survives restarts and reserves attempts atomically.
There are no automatic retries. Changing/deleting the data directory resets the
counter; other applications using the same provider key are outside this cap.
This counts API attempts, not Lyzr credits, tokens or money; the provider account's
billing controls and remaining balance must still be checked. Asset uploads are
a separate API and are not covered by this chat-attempt cap.

The previous Lyzr credentials were rejected; replacement credentials passed a
single live connection check on 13 December 2026. That attempt used the same
persistent daily cap. Budget tests use mocked provider responses and temporary
databases. No Serper search was made during this configuration check.

## Digit-recording retry fix (13 December 2026)

Browser Opus/AAC decoding can produce valid floating-point peaks above 1.0.
`speaker_service.decode` now applies one constant gain to these compressed
recordings rather than rejecting or clipping them. Invalid, nonfinite,
overlong and invalid normalized-WAV recordings are still rejected.

On an HTTP 422 (unreadable audio) or 503 (recognition unavailable), the code UI
now discards that unusable pending clip, explains that no attempt was spent,
and enables a fresh recording. It no longer traps the user in repeated uploads
of the same rejected bytes. Network uncertainty retains the original request ID
for an idempotent retry. Checks run one at a time, retry is disabled while a
check is in progress, and cancelled-page responses cannot update the current
screen. The account-bound three-attempt limit and 15-minute lockout remain.

Validation:
- `node tests/test_access_ui.js`: success on trial 1, 2 or 3, three-failure
  lockout in all four UI languages, invalid-audio recovery, permission failure,
  double-submit suppression and idempotent network retry.
- `tests/test_access_recording_http.py`: real HTTP, accounts and attempt state;
  recognizer outputs are fixtures for the four-language protocol checks.
- `tests/test_audio_decode.py`: actual ffmpeg WebM/Opus and MP4/AAC codec tests.
- `python tests/smoke_access_audio.py`: opt-in real English STT and HTTP test
  with synthetic `1234`/`2341` recordings in both browser audio formats. Uses
  temporary test accounts and databases, no personal recordings or external
  provider calls. Covers success on each trial, recognized wrong-code counting
  and refusal after three failures. The generated report is ignored under
  `data/diagnostics/code-check-smoke.json`.

Synthetic smoke tests do not establish accuracy for all digits, accents,
recording conditions or regional languages. Unclear recognition remains a
failed spoken attempt; the code is never supplied to the recognizer. The
separate hosted-speech migration is still pending provider access.

## Hindi code recognition update (13 December 2026)

Hindi code recordings now use the existing Indic recognizer first. If its
transcript does not contain a valid four-digit answer, the existing Whisper
small decoder is tried. The decoder selection receives only audio; it never
receives the expected challenge, tries to match multiple alternatives to that
challenge, or guesses missing digits. A clearly recognized primary answer is
kept even if it is wrong, and therefore still consumes a trial.

The parser accepts a small fixed set of introductory phrases, including
`मेरा कोड है` and `my code is`, plus common ASR spellings of that Hindi prefix.
Only the following four explicit digit words/numerals are parsed. Negation,
additional numbers and unknown digit words remain invalid. Hindi zero supports
जीरो, ज़ीरो, जिरो and शून्य. No fuzzy correction of the actual digits is used.

Empty recognition (silence, no detected voice, or no transcript) now returns
HTTP 422 / `reason: no_speech` before verification. It grants no access and
consumes no code attempt, like other unreadable-recording errors. Nonempty
unclear answers retain the existing failed-attempt behavior. The UI discards a
rejected clip and speaks the request to record again. Three incorrect submitted
answers still trigger the 15-minute account-bound lockout. The development
account's existing test lockout was reset once, without granting code access.

Run `python tests/smoke_access_audio.py --language hi-IN` for the opt-in actual
Hindi STT → HTTP test. Generated Hindi phrases use `मेरा कोड है` followed by
separate digit words; fixture codes are 0472 and 8650. WebM/Opus and MP4/AAC both
passed success on trials 1, 2 and 3, recognized-wrong-answer counting and refusal
after three failures. Results are ignored under
`data/diagnostics/code-check-smoke-hi-IN.json`. English remains available with
`--language en-IN`. These synthetic fixtures do not establish general accuracy
for every speaker or all digit combinations. No new model downloads, external
speech providers, Lyzr calls or search calls were used for this fix.
