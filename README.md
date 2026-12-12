# Karigar Saati V3

A local student prototype: natural multilingual Lyzr conversation, product onboarding, browser speech, live camera capture, Serper shopping research, explicit price and publication confirmation, SQLite records and local demo listings. No paid plan or additional AI API is required by this code. No live Amazon writes.

## Start (macOS/Linux)

Unzip and open Terminal in `karigar-saati`. Run `./run.sh`. Open http://127.0.0.1:8000. Python 3.10+ required. The script creates `.env` from `.env.example` if absent. Stop with Ctrl+C, edit `.env` locally, and restart.

```env
LYZR_API_KEY=your_lyzr_key
LYZR_AGENT_ID=your_agent_id
SERPER_API_KEY=your_free_serper_key
SERPER_MAX_REQUESTS=100
```

Never share or commit keys. Use your existing Lyzr account and only a free Serper allowance if eligible; no paid top-ups or card. Serper advertises 2,500 introductory queries without a card (https://serper.dev/); availability and terms may change. The app defaults to a persistent 100 Serper request cap, maximum 2,500, and no local Lyzr request cap. Failures count, no automatic retries. The Serper counter tracks attempts per data directory. Check account credits and never enable paid top-ups. Uploads may have separate charges. If a key is blank, that service is not called. No live calls were made in tests.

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
