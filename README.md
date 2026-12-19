# Karigar Saati V3

## PIN or experimental voice sign-in

The current sign-in screen offers PIN or experimental voice-only access. PIN uses an account number and a four-digit PIN. It does
not invoke device passkeys or ask to connect a phone. On registration the server
generates a public eight-digit account number. The browser can remember that
number for next time; the PIN is cleared from the form after submission and is
never saved in browser storage or spoken. Keep the number for use on another
device. Display names are optional and are not account identifiers.

The last language chosen by voice or menu is saved as `saati-language` in
browser local storage. The sign-in screen restores it before authentication.
It is shared across accounts using this browser profile at the same address
and port. Clearing site data removes it. With storage disabled the selection
still works for the current page.

This is a local prototype: a four-digit PIN has only 10,000 possibilities, and
unvalidated voice comparison does not turn it into strong account authentication.
Do not use this setup for real seller accounts, payments or sensitive records.
For production, use stronger account authentication and an evaluated recovery
process. There is no voice-based PIN reset or forgotten-PIN bypass.

The server stores a unique salt and scrypt hash protected by a separate HMAC
server secret. Scrypt uses N=2^17, r=8, p=1. For local runs the server secret is a mode-0600 file
outside the account database under the ignored data directory. This protects
against a database-only disclosure, not a compromised server. Three wrong PIN
attempts lock that account's sign-in for 15 minutes across cookies and IP changes.
Thirty failed sign-ins per client IP in 15 minutes trigger an additional limit.
Successful login rotates the HttpOnly, SameSite=Strict session cookie; HTTPS
adds Secure. Use HTTPS when hosting and set the exact `SAATI_ORIGIN`. For this
checkout, use **http://localhost:8001/**. Sessions expire after 30 minutes.

Localhost saves accounts in `data/saati.db` across restarts. At startup Saati
encrypts existing local display names with AES-256-GCM using a key derived from
`data/pin-pepper.key`. Back up the data folder securely with the server stopped.
Keep the matching key and database together when restoring, and keep both out
of Git. Anyone with both files can recover the names. Other SQLite columns
and photos are not encrypted by this feature.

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
account access. A correct PIN is sufficient for account access. After sign-in, choose **Continue with PIN only** or explicitly opt into the spoken code.

The fresh code expires after two minutes and permits three wrong/unclear completed
responses. Three failures block code attempts for 15 minutes. Failures are account
bound across refreshes and sign-ins; successful code completion is specific to each
login. Permission and network errors do not spend an attempt. Code recordings are transcribed locally on this server. This is not an independently verified liveness check. The backend protects chat, photos, history and listing pages for either a valid PIN-only continuation grant or a completed optional voice-code grant. Account records persist across
browser sessions after the proper sign-in. Earlier anonymous records are not
reassigned. Revisiting the root page preserves an unexpired verified session. Explicit sign-out and the existing account/code expiry still require sign-in and a fresh code.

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
establish human accuracy, liveness or spoof resistance. The conversation microphone also uses MediaRecorder and the authenticated
backend transcription endpoint; spoken responses still use browser synthesis.

### Local setup and checks

`./run.sh` installs the base dependencies. Install `requirements-speaker.txt` in
the same virtual environment for local speech/speaker research. Set
`SAATI_TTS_MODELS` for MMS and `SAATI_VOICE_MODELS` for the previous module's
verified speaker/VAD models and manifest. Models, PIN secrets, voice encryption
keys and account data are ignored by Git. No paid authentication or SMS API is used.

On macOS, run `.venv/bin/python setup_voice.py --kannada` after installing the
speech dependencies to enable Kannada voice conversation. The conversation
microphone uses a local Kannada transcription model and reads Kannada replies
using the macOS Soumya voice when installed. The guided selling flow works
with Lyzr disconnected.

```sh
.venv/bin/python -m unittest discover -s tests -v
node tests/test_account_ui.js
node tests/test_access_ui.js
node tests/test_voice_ui.js
```

PIN tests cover hashing/salts, leading zeros, confirmation, lockouts across new
cookies, session rotation and account record ownership. UI tests ensure the PIN
is cleared and the public account number and language are remembered. The previous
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
Guidance uses `/api/speech`. With no MMS manifest, the local macOS server
uses installed Aman, Lekha and Geeta voices for English, Hindi and Telugu.
Assamese guidance requires the corresponding MMS model. Chat reads replies
aloud without opening the microphone. Hear reply repeats the last message. Changing the welcome
language restarts the guidance. Browsers may require tapping Hear guidance once
before allowing audio. This feature does not request microphone access.

For this optional feature, install `requirements-speech.txt` and set
`SAATI_TTS_MODELS` in the ignored `.env` to the local MMS directory containing
`en`, `hi`, `as`, `te` and the SHA256 `manifest.json` produced by the previous
voice module's `voice.download_mms` utility. Model files and credentials are not
committed. These MMS checkpoints have a CC-BY-NC-4.0 license and are intended
here for the noncommercial prototype. Conversation recording now uses the backend transcription endpoint. Spoken
conversation replies still use browser synthesis; migrating those voices is a
separate step.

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

Market research searches Serper Shopping after photo approval and tries one simpler product query when the first search returns no usable prices. It requests India results, filters INR prices and product/category terms, removes duplicate links and shows up to five candidates with price/link/retrieval date. Median and range are computed by Python. Results are asking prices, not verified identical products or real demand/sales; non-English titles or mismatched descriptions may produce no results. If unavailable, only an explicitly labeled cost-based 25% markup example is shown. No scraping, no invented results. The market evidence is also available to Lyzr in subsequent conversation. API results are cached 24 hours in local SQLite. After photo research, the same Lyzr agent narrates the authoritative market results in the chosen language; raw results and links remain under Details and sources. If Lyzr narration fails or adds unsupported numeric values, the backend uses the English evidence. Sales and operation results use the same narration path where applicable. Extra Lyzr calls also use provider credits.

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

After account sign-in and the chosen PIN-only or optional spoken-code continuation, the home screen offers previous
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

Leave `LYZR_MAX_REQUESTS_PER_DAY` unset or blank for no app limit. A positive value caps outbound chat attempts globally across this
server's accounts, per UTC day, including failures and optional narration or
translation calls. Set 0 to stop chat requests. Invalid configuration also stops
requests. The shared counter is stored in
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


## Conversation microphone repair

Tap **Talk to Saathi** or the microphone and speak. Saathi sends a finished
sentence automatically and listens again after its spoken reply. Supported
browsers use speech recognition by default and may send audio to their speech
provider. Uncheck the browser speech option on the home screen to use local
transcription on localhost. This preference is remembered on this browser.

The local recorder uses MediaRecorder and Web Audio to send after about 1.5
seconds of quiet following speech. A second tap ends the recording early.
The 15-second timeout still works if pause detection is unavailable. Pause,
switching to chat, changing language or hiding the page cancels the recording.
The local installer provides multilingual Whisper `base.pt` for English, Hindi
and Telugu. Local Assamese recognition requires the regional ASR model.

`POST /api/transcribe` accepts `recording` (base64 browser audio), `language`,
`expected_revision` and `expected_stage`. Account sign-in and a valid access grant are required. The server checks access and conversation revision/stage
both before and after inference, and does not hold the database lock during
speech recognition. A successful response contains `text`, `language`,
`revision` and `stage`. This endpoint neither changes chat/draft state nor calls
Lyzr. The frontend sends the transcript once through the existing `/api/chat`
with `voice: true` and the original revision/stage. Existing explicit price and
publishing-confirmation checks remain in that route.

Ordinary speech uses a separate recognition task with no digit prompt,
four-digit parser, or expected challenge. The supported recorded languages are
English, Hindi, Assamese and Telugu. Other text languages remain available;
recording an unsupported locale displays an explanation. Audio is discarded
after local processing. Replies
continue using the existing browser speech synthesis and resume recording after
speech ends. This change does not migrate reply voice quality or device voices.

Validation:
- The frontend recorder checks run without any browser recognition API and cover
  all four languages, single upload/send, automatic response/resume, Pause and
  late-transcript cancellation, microphone denial, short/unreadable audio,
  15-second auto-stop and the existing camera/listing flows.
- HTTP tests exercise account/code gating, ordinary-message processing,
  unchanged state before `/api/chat`, stale/unsupported requests, logout during
  inference and silence/model failures. General speech tests verify that the
  code prompt/parser is not used.
- `python tests/smoke_conversation_audio.py` runs generated English and Hindi
  speech through WebM/Opus and MP4/AAC, actual recognizers, `/api/transcribe` and
  the existing chat route in isolated temporary accounts with providers disabled.
  The ignored report is `data/diagnostics/conversation-recording-smoke.json`.
  Synthetic audio does not establish accuracy for all human speakers or dialects.


Short ordinary-message recordings may be as short as 0.25 seconds to support
brief commands; the recorder rejects accidental taps under 0.3 seconds. Voice
activity detection still runs. This optional decoding bound is used only for
conversation messages; enrollment and spoken-code duration checks retain their
existing bounds. Empty transcription calls no conversation agent. A separate
single live Lyzr check using the generated Hindi transcript correctly entered
`collect:name` and returned a Hindi product question; no personal recording was
sent to Lyzr.

### Free product photo preparation

Install the optional server dependencies and verified model once:

```sh
python -m pip install -r requirements-images.txt
python image_models.py --download
```

This uses the IS-Net general-use foreground model from the
[DIS project](https://github.com/xuebinqin/DIS) with direct ONNX Runtime inference.
Its input/output contract follows the MIT-licensed
[rembg](https://github.com/danielgatis/rembg) implementation; attribution is in
`THIRD_PARTY_NOTICES.md`. The upstream DIS source is Apache 2.0.
This selects `isnet-general-use` explicitly. The setup checks the upstream checksum and records SHA256;
photo requests require the verified local file and never download a model.
Weights are stored under ignored `.models/images` (or `SAATI_IMAGE_MODELS`).
Editing runs on the app server without an image API key or Lyzr calls. Server
hosting/compute still has its own costs; no paid service was configured here.

At the existing product-photo step, the artisan can use the camera or choose a
JPEG, PNG or WebP under 8 MB/20 megapixels. After basic size, blur, exposure and
foreground checks, a background mask removes the surroundings. Mild
brightness/sharpening is applied uniformly. The original remains visible next
to the white-background 2000×2000 main image. The other two exports are a small
**2D rotation of the same photo** and a **crop of visible detail**. A transparent
PNG cutout is downloadable as well. No hidden side, texture or geometry is
generated. These are three presentations, not three real camera angles.
Border contact in the segmentation mask is only a nonblocking framing-review
note: shadows and background leakage are not evidence of a missing product part.
Faint or isolated edge pixels are ignored. Clearly unusable input still requires
a retake; the artisan reviews the original and edited result before approval. Source
resolution limits are shown; resampling does not restore missing detail.

The artisan must choose **Use enhanced photos**, **Keep original instead** or
**Take another photo**. Voice yes/no and the review instructions work in English,
Hindi, Assamese and Telugu; instructions highlight the relevant option during
its audio. Automatic checks are fallible: review the silhouette, fine strands,
colours and cutout before approval. Clearer photos with space around the entire
product give better results. Listing imagery is not certified by Amazon; seller
and category requirements still apply.

Backend contract (account + spoken-code access required, full state returned):

- `POST /api/photo/prepare`: base64 `image`, `expected_revision`, `language`.
  Creates `photo_preview` with an opaque `id`, private `files`, warnings and
  `new_angle_generated: false`. State remains `photo`; no pricing search runs.
- `POST /api/photo/approve`: `preview_id`, `selection` (`main` or `original`),
  `expected_revision`, `language`. Stores `product.photo`, `product.photos` and
  `product.photo_bundle`; then enters the existing price/confirmation flow.
  Existing capped Serper research runs only here, not on each image retake.
  No Lyzr image upload, analysis or narration is performed for these endpoints.
- `POST /api/photo/reject`: `preview_id`, `expected_revision`, `language`.
  Deletes the pending bundle and keeps the product details for a new photo.
- Voice actions also send `voice: true` and `expected_stage: "photo"`.
- Failed quality checks return 422 with `retake_required: true`; stale state
  returns 409; missing/busy image backend returns 503. Pending work is checked
  again after inference, outside the database lock. Stale bundles are removed.
- `/photo/<opaque filename>` enforces account ownership for draft previews,
  approved galleries and saved demo listings, including PNG downloads.
- Existing `POST /api/photo` is retained for integrations that send an unedited
  photo; the updated web UI uses the reviewable preparation endpoints instead.

The normal price review and whole-listing confirmation remain required after
photo approval. Saved demo listings include the approved gallery. This does not
publish to Amazon or change marketplace authorization.

Verification: `python -m unittest discover -s tests`, `node tests/test_photos_ui.js`
and `node tests/test_photo_guidance_ui.js`. Image tests exercise real file edits,
white backgrounds, alpha exports, metadata removal and failed-photo cleanup;
HTTP tests cover four-language reviews, approval-only research, stale work,
private downloads, keeping the original and retakes. Frontend checks use the
actual event handlers and spoken-highlight callbacks, without provider credits.

`python tests/smoke_product_images.py` additionally runs the actual verified model
through HTTP in a disposable account, approves the images, publishes a local demo
and checks its saved gallery, with all external provider keys disabled. The
default input is a synthetic software-test fixture; `--photo /path/to/photo.jpg`
tests a real photo. Outputs and measured latency go to ignored
`data/diagnostics/product-images-http/`. This smoke test does not establish
foreground accuracy across every product type.

### Direct sign-in flow and automatic code submission

PIN signup/sign-in now grants access directly. The sign-in screen separately offers **Voice sign-in**, which checks a fresh spoken code and an enrolled speaker profile. Voice
enrollment/comparison opens only through **My voice
profile**; enrollment still requires explicit consent. An already signed-in
session automatically restores on `/listings` and `/listing/<id>`, without a
second PIN click or profile-setup screen. These protected pages render with both
sign-in gates hidden after the backend has validated the account and code grant,
so the PIN form does not flash during page initialization. Revisiting `/` preserves a valid session so Back and Home do not unexpectedly sign the artisan out. Sign-out, expiration, the account/code
gates, three-attempt counting and lockout checks remain enforced by the backend.

After tapping **Repeat the code**, `speech-end.js` monitors microphone energy
locally with Web Audio. After detected speech followed by about 1.5 seconds of
quiet, it submits the existing recording once through the existing recognition
and four-digit verification route. It does not interpret the code, compare it
against the expected digits, or grant access. Initial silence does not trigger
submission; a short pause between digits keeps recording. **Stop and check** and
the existing ten-second recording deadline remain fallbacks when Web Audio is
unavailable or background noise prevents reliable pause detection. Finishing,
cancelling, changing language or hiding the page closes the analyser/context.

Frontend tests exercise automatic completion/success on all three trials and
three-failure lockout in English, Hindi, Assamese and Telugu, alongside the
manual stop, permission/error recovery and idempotent retry paths. Account tests
verify direct PIN-to-code progression, restored listing sessions and deliberate
profile opening. HTTP tests verify that listing navigation preserves the
existing access grant while unverified users remain blocked.

`node tests/smoke_speech_end.js` also checks real generated English/Hindi digit
waveforms at normal and reduced volume, once the corresponding local fixtures
exist under ignored `data/diagnostics/code-pause/`. The measured pause was 1500 ms
after speech in these fixtures. Generated audio and simulated microphone events
do not establish performance for every human speaker or noisy environment.

### Product names, zero-credit intake and product-detail pages

Selling intent is kept separate from the product name. Repeated generic requests
such as `मुझे नया सामान बेचना है` or `mujhe naya samman bechna hai` prompt for the
actual product name, rather than becoming that name. Common wrappers (`it is a
phone`, `यह एक बोतल है`) are removed. Truncated material answers ending in “and
some” / “और कुछ” prompt for clarification. Common Hindi/English spoken amounts and
quantities are parsed without Lyzr. Unknown/negated/ranged amounts are not guessed.
Literal Hindi `हा` is accepted as yes; compound or unclear approval still cannot
publish. Unclear short confirmations repeat the review without a paid AI call.

An optional daily Lyzr limit applies across accounts. Provider credits and
billing remain separate. At a configured limit, ambiguous intake asks the
current question again to avoid saving arbitrary sentences.

Install optional photo captions with:

```sh
python -m pip install -r requirements-caption.txt
python caption_models.py --download
```

BLIP base is downloaded explicitly from the official Salesforce repository at a
pinned revision with safetensors weights, checksum verification and local-only
inference. This is an image-caption model on the app server, not a replacement
conversation model. It needs server memory/compute but no inference API key or
Lyzr credits. Image edits continue working if caption setup is missing or busy;
Saathi requests a description rather than pretending it recognized the photo.

`/api/photo/prepare` includes `photo_preview.visual_description` with a suggested
English caption and `needs_review: true`. It describes the actual main photo,
not the camera view labels. Capacity, grades and performance/material claims
are not inferred. Captions can still be mistaken. Before photo approval the
artisan can edit the product name and description. `/api/photo/approve` accepts
`details: {name, description}`; generic selling requests and gallery labels are
rejected, and the current revision stays unchanged on invalid input. Accepted
text enters the draft and the existing complete-details confirmation. Photo
approval still cannot set a selling price or publish a listing.

Saved listings now use a responsive marketplace layout: selectable photo
thumbnails, main image, product title, price, actual recorded quantity, product
specifications and a separate description/story. View labels belong only to the
gallery. There are no invented ratings, shipping offers, stock/sales claims or
checkout controls. The Ask Saathi button returns to the existing conversation.
Catalog cards and listing controls support English, Hindi, Assamese and Telugu.

### Craft-journal interface

The login now pairs a paper-style PIN panel with an illustrative Indian-handicraft
collage ribbon. The studio menu, conversation, product sidebar, catalog and
listing detail pages share an ivory/indigo/ochre theme. The collage is decorative
and is never used as a real artisan/product listing image. Its source prompt and
built-in image-generation provenance are in `static/assets/craft-artwork.md`.
DM Sans and Fraunces are self-hosted with their Open Font Licenses alongside them.

`design.css` provides the responsive theme; `craft-ui.js` translates presentation
copy for English, Hindi, Assamese and Telugu. It does not replace authentication
or conversation handlers, touch credential values, or call an AI service. Spoken
instructions still follow the existing purpose-built guidance scripts instead of
reading the decorative page copy. Indian-script headings receive extra line
height, controls retain focus indicators, and entrance effects respect reduced
motion. Decorative artwork and local fonts are browser-cached; account responses
and private product photos retain `no-store`.

Visual checks cover login and studio layouts at phone and desktop sizes, including
English/Hindi text wrapping. Existing tests cover the actual account, code,
recording, task, photo-review and gallery handlers. `node tests/test_craft_ui.js`
checks four-language presentation changes without mutating PINs or account
handlers; HTTP tests verify that public design assets do not open private routes.


### Distinct craft scenes and navigation

The login collage is reserved for sign-in. The studio uses a pottery-workshop photograph; selling, tracking products and voice help each have their own illustrative photo. A separate photo-taking guide appears during product capture and hides when actual photo review begins. Artwork is decorative and is never treated as product evidence or spoken aloud by guidance. Prompts and generated-asset provenance are in `static/assets/feature-artwork.md`.

The header Back button returns from a conversation to the studio without clearing the draft or unfinished message. Product details return to the catalog; the catalog returns to the studio. Browser history restores studio/conversation views without automatically opening a microphone or camera. Back cancels active recording and pending transcription; a late conversation response cannot restart hidden media or navigate away. Rendering `/` no longer logs out a valid session; explicit sign-out and expiry checks remain.

Subtle entry transitions and a slow workshop-photo movement use CSS. The header pause control stops decorative motion; system reduced-motion settings and a hidden page also stop it. Images load from this app, with lazy loading for the studio cards and daily caching; they do not call Lyzr or an image service at runtime.


### Questions, paused drafts and conversation motion

**Ask another question** pauses product entry without deleting the draft. Arbitrary questions and follow-ups use one Lyzr request in a separate question session with recent conversation context. Question replies are read-only: model-proposed field values, approval, selling prices and actions are ignored. Questions during product intake also leave product fields untouched. Common help requests and uncertainty are recognized in English, Hindi, Assamese and Telugu without credits. **Continue my product** restores the saved step; a paused review must be read again before voice approval. Exact local actions (records, material search, selling and cancellation) retain their existing backend checks.

An exhausted AI allowance returns a clear localized availability message. It does not silently repeat the next product question or save a question as a name. The configured daily Lyzr attempt cap remains enforced; no local conversation model, extra automatic retry, or new paid service is introduced.

New bubbles animate once. The thinking dots and header thread appear only during a real request. Listening, transcription and speaking effects follow the existing recorder/speech lifecycle and stop on pause. Decorative motion honors the header pause control, system reduced-motion settings and hidden-page handling.


### Saathi Market — Amazon-style demo storefront

Open `/marketplace` for the standalone shopping catalogue with Saathi’s woven mark and plum, sage and ivory palette, search bar, departments, source filters, price sorting and product pages. Six fictional sample products and generated catalogue photographs are available without signing in. Each is explicitly labelled as a sample with a fictional demonstration price. The site identifies itself as a demo and does not create Amazon orders, payments, ratings, inventory reservations or sales.

After signing in and choosing PIN-only access or completing the optional spoken code, the same catalogue also reads the current account's confirmed `demo_listed` records directly from the existing listings database. There is no second publishing step or duplicate data store. Search matches product-name words, full listing IDs (including formatted uppercase UUIDs) and sample names in English, Hindi, Assamese and Telugu. Filters can restrict the catalogue to **Your listings**, samples or a category. Unpublished drafts are excluded. Other accounts and signed-out visitors cannot view an owner's listings or private product photos.

Published records retain their existing `/listing/<id>` URL and additionally include `marketplace_url`. Both the existing listing page and the studio link to the storefront. Product pages display the full listing ID, a copy-ID control and the approved gallery. All search/rendering is local application code and uses no AI or search-service credits. Interface strings support English, Hindi, Assamese and Telugu. Generated image prompts, mode and saved paths are in `static/assets/marketplace-artwork.md`.


Run `.venv/bin/python tests/smoke_marketplace_publish.py` for a real photo-model + HTTP publication test. It uses a disposable PIN account and database with external API keys disabled, confirms the product is absent before final approval, publishes it through the chat endpoint, then checks name/ID search, the approved gallery and signed-out isolation. The authentication portion uses the text challenge endpoint; it does not test microphone recognition. Results are saved to ignored `data/diagnostics/marketplace-publish/report.md` and `report.json`. The test account is removed afterward.


### Natural voice navigation and playback controls

The shared `static/voice-actions.json` pack provides whole-utterance aliases for replay, slow/fast/normal speech, pause, Back/Home, saved listings, recorded revenue and the demo marketplace. English, Hindi, Assamese and Telugu have explicit aliases, with a few Hinglish variants. Browser playback commands are handled before `/api/chat`, so they do not use Lyzr. Recorded commands still require the existing STT upload. The same aliases are recognized on the server so a direct API request cannot save a control phrase as a product field. General questions still use Lyzr. These rules do not claim universal accent or mixed-language understanding.

**Slower**, **Repeat**, **Stop** and a speed selector are available in voice mode. Speed affects conversation speech and guided audio. Replay uses the existing reply exactly and does not ask AI to rewrite it. To interrupt a spoken reply, tap the microphone first, then say the command; this is not always-listening barge-in. Stop cancels pending microphone restart and speech; Back retains the saved draft. Text commands use the same actions.

Explicit price corrections such as “change the price to four hundred” are parsed locally only for a fully collected draft with a photo. A valid edit returns to a fresh price review, invalidating the previous approval. It does not publish or edit an already published listing. Ambiguous/negative amounts and compound edit-plus-publish requests leave the price unchanged. Date-specific earnings requests explain that dated sales records are unavailable rather than presenting lifetime revenue as monthly profit.

Playback controls do not grant account access. PIN-only continuation is now available separately, as described below.


### PIN-only access and optional spoken code

After a successful PIN sign-in or signup, the app opens directly. The separate **Voice sign-in** path checks a fresh spoken code against the account's enrolled voice without asking for PIN or a device credential. Older signed-in sessions may still see **Continue with PIN only** until their next sign-in. The choice screen does not generate a challenge, request microphone permission, synthesize code audio or compare a voice profile. Copy is available in English, Hindi, Assamese and Telugu. Speaking is not necessary to enter the app or publish through buttons and text.

`POST /api/access/continue` only grants access to the currently authenticated account/session and cannot extend the login expiration. A `method` column on `access_login_grants` distinguishes `pin_only` from `voice_code`; old database grants migrate with the latter meaning. The schema migration preserves accounts, PIN hashes and saved listings. Sign-out removes the grant. Invalid PINs, PIN lockout, expired sessions, account isolation and origin checks remain enforced. Optional voice lockout blocks further voice attempts but does not block a correctly authenticated PIN-only session. PIN continuation neither clears voice failures nor claims that speech/identity was verified.

Choosing PIN-only during recording cancels the recorder, pending speech and transcription handlers before continuing. Optional recording still has three attempts, network retry protection and its original checks. The greeting is neutral so a PIN-only user is never told that their spoken code matched.


### PIN OR experimental voice-only sign-in

The current interface has two alternatives: **PIN sign-in** opens the account directly; **Voice sign-in** uses an account number, a fresh four-digit spoken challenge and the enrolled speaker profile. There are no passkey/phone/QR prompts or browser credential calls in the interface. Legacy WebAuthn backend helpers remain for compatibility and regression tests; the app does not invoke them.

Voice setup is done once from a valid PIN session: **My voice profile**, explicit experimental sign-in consent, and three different voice samples. The encrypted profile expires after at most thirty days. Older research-only profiles are not silently repurposed; they need enrollment with the new `voice-signin-prototype-v1` notice. A later voice-only sign-in does not submit the PIN or obtain a device credential. The account number identifies the claimed account, not a secret.

`POST /api/voice-login/start` issues a short-lived, browser-bound random code without disclosing whether a voice profile exists. `POST /api/voice-login/verify` accepts audio, never a trusted client transcript/score. The server transcribes independently, checks the exact code and compares the recorded voice to the active, consented profile. The prototype cosine threshold defaults to `VOICE_SIGNIN_THRESHOLD=0.60`, a user-selected permissive setting for demonstrations; it is explicitly uncalibrated and may accept other speakers. This change has not been validated by a false-acceptance/false-rejection evaluation. **This is an experimental prototype authentication option, not production biometric security: imitation, synthetic speech or modified replay may pass.** Exact recording-file reuse is blocked; this is not general acoustic replay detection.

No account session is issued until both checks pass. Success rotates the session cookie and creates a short-lived `voice_experimental` grant. Voice trials are capped at three per claimed account with a separate IP cap; refreshing or starting a new challenge does not reset failures. Permission/model errors do not spend a trial. PIN recovery remains independent. Expired/revoked profiles invalidate voice access, and replacing a profile deletes older voice grants. Voice sessions cannot label themselves as PIN verified, change sign-in credentials, or replace their voice enrollment without a PIN sign-in. The public code-only path cannot renew an experimental voice session.

The UI has clear experimental consent and warnings in English, Hindi, Assamese and Telugu. Switching to PIN, hiding the page or withdrawing consent cancels audio and pending recording handlers. Recordings are processed on the app server and discarded; no Lyzr credits are used for this path.

HTTP tests exercise these rules with fixture recognizer output and speaker scores. They test control flow and access boundaries, not real-world speaker accuracy, false acceptance rates or spoof resistance. Real enrollment/verification must still be evaluated with consenting speakers.

### Combined deployment and photo tools

The merged version keeps the Vercel/Flask entry point, PostgreSQL adapter, responsive mobile styles and the standalone **Enhance a photo** tool at `/enhance`. The artisan studio keeps its reviewed background removal and image gallery; the compatible `/api/enhance` and `/api/photo` endpoints also retain the camera enhancement digest checks and product mismatch checks from the deployment branch. General questions pause product intake, and returning Home preserves a valid session.

With `MARKETPLACE_MODE=amazon_sandbox`, confirming the final draft runs the Amazon India Listings Items static sandbox check. If Amazon accepts the fixed sample, Saati posts the product in its virtual marketplace and records the submission reference. A failed check keeps the draft ready to retry. The sandbox receives only its fixed sample. It cannot approve real product data or publish to Amazon. Keep credentials in the ignored `.env.amazon` using `.env.amazon.example` as a template. Legacy local demos can still use `MARKETPLACE_MODE=demo`.

There is no default daily Lyzr request limit. Remove any old `LYZR_MAX_REQUESTS_PER_DAY=20` setting to use this default. PostgreSQL deployments share the counter across workers when a limit is configured. Photo enhancement and fixture-based tests do not spend Lyzr credits.

Vercel uses the Flask application exported in `app.py` and installs `requirements.txt`. Leave `SAATI_ORIGIN` unset for automatic Vercel URLs or set it to the exact HTTPS origin of a custom domain. Hosted accounts require PostgreSQL and a stable secret. Missing settings block sign-in and registration. For local audio dependencies use `requirements-local.txt` or `run.sh`.

On the lightweight Vercel build, local speech/speaker models are unavailable: PIN sign-in and typed chat work, while server audio endpoints report unavailable without consuming a voice trial. Experimental voice-only access requires a server with the speech and speaker models installed; it is not verified by typing the displayed challenge. No passkey prompts are added. Local speech continues to use the existing model setup.

Run `python -m unittest discover -s tests`, the `tests/test_*.js` Node scripts, and `python tests/hosted_check.py` for the combined regression checks. Without a test database, the hosted smoke test verifies that registration is blocked and no SQLite database is created. Set `SAATI_TEST_DATABASE_URL` only for an expendable test PostgreSQL database; that database is not automatically cleared. PostgreSQL SQL-adapter tests do not establish a live production deployment.

### Saving accounts on Vercel

1. Connect PostgreSQL through the Vercel Marketplace. Verify that the Production environment has a TLS-enabled `DATABASE_URL`. Use separate databases for preview and production.
2. Generate a random secret with `openssl rand -hex 32`. Store the result as a sensitive Production environment variable named `SAATI_PIN_SECRET`. Back it up in a password manager. Never commit the value or use the database password as this secret.
3. Redeploy. Create a test account, keep the eight-digit account number, sign out and sign in again from another browser. Sessions expire after 30 minutes. The account remains in PostgreSQL.
4. Keep the secret stable across deployments. Restore the original secret if the database key check fails. Earlier temporary SQLite accounts are not copied automatically. If upgrading an existing PostgreSQL database that used the old database URL as the PIN secret, plan a credential migration before switching secrets.

New hosted account names use AES-256-GCM with a separate derived key and the account ID as authenticated data. PINs use salted scrypt and a keyed digest. The server signs session cookies. Account numbers are lookup identifiers. The application does not encrypt every database column or image. Configure backups and access controls with your database provider.

### Using voice sign-in and the product journey

On a server with the local speech and speaker models installed, choose **Voice sign-in**, allow recording, then select **Get a spoken code**. Saathi plays the code and opens the microphone after playback. You can also read the digits on screen and select **Record code** manually. A fresh recording is checked against the short-lived code and the saved voice profile. Use **My voice profile** after PIN sign-in to enroll. The prototype comparison can still reject the enrolled speaker.

**Sell a new product** shows five illustrated steps for details, cost and quantity, photo, selling price, and review and publication. The tracker uses the saved workflow state and stays hidden during other tasks. **Hear my progress** reads the current step in English, Hindi, Assamese or Telugu through the speech service. Voice sign-in, the tracker and its narration use no Lyzr calls. The regular assistant and listing workflow keep their existing configuration.

The lightweight Vercel build offers PIN sign-in. Voice sign-in requires running the model-equipped server.

### Verify voice sign-in on Vercel

The default Vercel build includes the visual journey and its prerecorded
four-language progress audio. It uses the same saved draft and approval stages
as the local app. The sign-in build is opt-in because the voice models and CPU
libraries exceed the standard Python function package limit.

For a **Preview** deployment, set `VERCEL_SUPPORT_LARGE_FUNCTIONS=1` and
`SAATI_VERCEL_VOICE=1` in Vercel Project Settings → Environment Variables, then
redeploy. Keep Fluid Compute enabled. The setting requires eligibility for
[Vercel Large Functions](https://vercel.com/changelog/vercel-functions-can-now-be-up-to-5-gb-in-package-size).
The build installs CPU inference dependencies and checksum-verifies the same
Whisper, Silero, WeSpeaker and SraVaani files used locally. It fails clearly if
any required files cannot be installed. Speech sign-in and progress use no Lyzr
requests. PIN login and other assistant routes retain their existing providers.

Use a preview test account backed by a test database. Enroll three fresh clips
after PIN sign-in, sign out, and sign in with a fresh spoken code. Check
English, Hindi, Assamese and Telugu, including a cold start, bad code and three
failed attempts. Measure memory and latency before enabling these settings for
Production. The regional model in particular may exceed the smallest function
memory allocation. Voice and PIN enrollment use the same server and encrypted
account storage. An account or profile created on the local SQLite setup is
separate from the one on Vercel.

The progress MP3s are generated from `saatiJourney.clips(locale)` in
`static/journey.js`. When editing these spoken phrases, regenerate the
corresponding four-language MP3s using `speech_service.synthesize` and the
prototype's MMS checkpoints.

### Artisan studio, daybook and dispatch

The studio includes the floral handloom introduction, regional artisan artwork,
a voice-driven language choice on the local server, and the animated Saathi flower.
English, Hindi, Assamese and Telugu are the supported spoken guidance languages.
The hosted interface accepts spoken language names and conversation input through browser speech recognition where supported, with tap and chat alternatives. Fixed sign-in, studio and photo guidance uses bundled audio in all four languages. Dynamic replies use device voices when server synthesis is unavailable. When the hosted voice model bundle is enabled, conversation recordings can use the server recognizer as well.

The daybook combines sales and expenses with the daily order count, profit and
target. The dedicated Orders & Dispatch section includes sample orders, packaging
guidance, printable shipping labels, and simulated tracking. Marketplace checkout
links can create orders for the signed-in artisan. PIN sign-in is available on
hosted deployments; experimental voice sign-in requires the hosted voice bundle.
