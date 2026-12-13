# Karigar Saati V3

Saati uses Lyzr automatically for spoken and typed conversation when configured. These requests use Lyzr credits. Direct actions such as opening saved listings and approving prices are handled locally. The guided workflow remains available when the chat credentials are absent.

A local student prototype: natural multilingual Lyzr conversation, product onboarding, browser speech, live camera capture, Serper shopping research, explicit price and publication confirmation, SQLite records and local demo listings. No paid plan or additional AI API is required by this code. No live Amazon writes.

## Local photo matching

Run `.venv/bin/python setup_vision.py` once to download the local CLIP and U²-Net models. Clear mismatches, very poor exposure and empty or low-resolution frames prompt a retake. Usable photos are enhanced even when recognition is uncertain. Check the original and enhanced versions before choosing a listing photo.

## Laptop photo demo

Allow camera access, center the product against a plain contrasting background and click **3-second timer** or **Take photo**. Compare the original with the local enhancement and check fine edges and colours. Use **Retake**, **Use original** or **Use enhanced**. Both versions come from the same webcam frame. Product matching always checks the original. The approved image is used for the listing and its zoomed view.

The local ONNX model separates the subject from the background. A distracting background is softened only when a reliable mask is available. The original capture remains selectable. The enhancement preview stores edit settings and hashes, without storing the unapproved photo.

## Start (macOS/Linux)

Unzip and open Terminal in `karigar-saati`. Run `./run.sh`. Open [Saati](http://localhost:8000/). Python 3.10+ required. The script creates `.env` from `.env.example` if absent. Stop with Ctrl+C, edit `.env` locally, and restart.

```env
LYZR_API_KEY=your_lyzr_key
LYZR_AGENT_ID=your_agent_id
SERPER_API_KEY=your_free_serper_key
SERPER_MAX_REQUESTS=100
```

Never share or commit keys. Use your existing Lyzr account and only a free Serper allowance if eligible; no paid top-ups or card. Serper advertises 2,500 introductory queries without a card (https://serper.dev/); availability and terms may change. The app defaults to a persistent 100 Serper request cap, maximum 2,500, and no local Lyzr request cap by default. Leave `LYZR_MAX_REQUESTS_PER_DAY` blank for unlimited local requests. A positive number enables an optional daily budget. Failures count, no automatic retries. The Serper counter tracks attempts per data directory. Check account credits and never enable paid top-ups. Uploads may have separate charges. If a key is blank, that service is not called. No live calls were made in tests.

## Signing in and trying the demo

1. Choose English or one of the 22 scheduled Indian languages. The main PIN fields have 14 translations including English. Spoken code checking and guidance support English, Hindi, Assamese and Telugu with the appropriate models. Other languages use English guidance and allow typed codes while retaining your chat language. Create a four-digit PIN and save the eight-digit account number. This prototype has no PIN recovery. Keep your PIN private.
2. Choose **Continue with my PIN**. Read the displayed code aloud and stop the recording. If audio is unavailable, open **Can’t use the microphone?** and type the displayed digits. Both methods check the same challenge on the server. The code expires after two minutes. Three unsuccessful attempts lock the check for 15 minutes. Three incorrect PINs also pause sign-in for 15 minutes.
3. Choose **Previous products & sales**, **Sell a new product**, **Ask another question**, or open the photo studio. Use **My listings** to revisit a private preview. Sales totals use recorded sales only. The simulated checkout creates no sales.
4. For a supplier search, choose **Raw-material prices** in chat and give the material, unit and location. Set `TAVILY_API_KEY` in `.env` to enable this search. It sends those details to Tavily and caches results for six hours. The default allowance is 50 attempts per UTC month. Supplier snippets may have different grades, selling units and dates. Saati keeps these separate from product comparisons and preserves the listing draft.

Opening the root URL again signs out the session. Use the in-app links to move between the studio, listings and home. Sessions last 30 minutes. For a custom HTTPS host set `SAATI_ORIGIN` to its exact origin. Drafts, photos and listings belong to the verified account. Earlier anonymous records stay in the original database without assignment to a new account. Keep the ignored data directory private, including the PIN and voice keys. Use test data only.

### Local speech setup on a new machine

After the initial setup, install the optional voice dependencies and models once from this folder.

```sh
.venv/bin/python -m pip install -r requirements-speaker.txt
.venv/bin/python setup_voice.py
```

This downloads verified Silero VAD, WeSpeaker and multilingual Whisper base files into `.models`. A matching cached Whisper file is reused. Install the dependencies and models before starting the server for local microphone checks. The four-digit recognizer prefers dedicated Whisper files under `whisper/` and an optional trusted SraVaani model under `asr/` in `SAATI_VOICE_MODELS`. English, Hindi and Telugu can use Whisper base. Assamese speech recognition requires the separate regional model. Typed code entry works in every language. Guidance uses a verified MMS pack under `SAATI_TTS_MODELS` if available, or a matching local device voice. The separate conversation microphone uses browser speech recognition.

Speaker comparison is optional. With consent, three different 3–15 second recordings produce a locally encrypted profile that expires after 30 days. The clips are discarded. You can remove the profile in settings. Spoken code recordings can also be compared with your enrolled profile. The similarity score is experimental and cannot authenticate anyone. Use this PIN prototype for demos only.

## Lyzr Studio

Use the existing Saati agent, Memory enabled, global JSON output disabled, no search tool needed. Add the V3 protocol at the end of `agent_instructions.txt` to your existing instructions (or use the file as a base). API uses https://docs.lyzr.ai/agent-apis/agents/Chat. Agent replies are JSON for conversation/extraction and translated templates, plain text for optional vision and tool narration. Backend validates extracted types, never lets AI authorize publication, and can fall back to offline English guided workflow if no Lyzr key is configured. If a configured service fails, draft persists. The application requests all 22 scheduled languages plus English; real text support depends on selected model and has not been tested live. Browser speech recognition and synthesis availability varies by language/browser/OS. Choose the speech language before starting. Browser speech services may process audio online. In Speak mode, the transcript is sent automatically after a final recognition result; Saati speaks, then listens again. Pause or switch to Chat at any time; Hear again replays the last reply. Microphone stops during synthesis and network requests, pauses when the page is hidden or the camera opens, and stops after three silent attempts or permission errors. The browser may require another click to resume. Links and market evidence are displayed, not read aloud. If matching speech recognition/synthesis is missing, use text or another installed language.

Voice confirmations: price and full listing are separate turns, with strict literal yes/no matches (no model-inferred authorization) and a revision/stage check to reject stale or duplicated voice messages. Fixed localized review templates for English, Hindi, Kannada, Telugu, Tamil, Malayalam, Marathi, Gujarati, Bengali, Punjabi and Urdu; other scheduled languages request a translated template from Lyzr, validate placeholder structure, preserve exact saved values and cache it in the session. Failed translation falls back to English review and on-screen buttons; no voice approval until a supported review. All regional phrases and translations require native-speaker and real browser testing. Some interface labels, optional field labels and fallback/error messages remain English. This is not certified full multilingual accessibility. Do not use for real transactions.

## Workflow

Saati extracts multiple details from conversation, compares similar products after photo selection and asks separately for approval of the price and the full preview. Recent conversation, local records and the selected photo description may be sent to Lyzr. Avoid sharing sensitive information.

Market research uses one Serper shopping query per uncached product, requests India results, filters INR prices and product/category terms, removes duplicate links and shows up to five candidates with price/link/retrieval date. Median and range are computed by Python. Results are asking prices, not verified identical products or real demand/sales; non-English titles or mismatched descriptions may produce no results. If unavailable, only an explicitly labeled cost-based 25% markup example is shown. No scraping, no invented results. The market evidence is also available to Lyzr in subsequent conversation. API results are cached 24 hours in local SQLite. Saati summarizes up to three comparisons and keeps source links under Details and sources. The suggested price is the higher of the median asking price and making cost plus 25%, before other expenses.

For optional [Gemini photo analysis](https://ai.google.dev/gemini-api/docs/image-understanding), set GEMINI_API_KEY in the private .env and restart Saati. GEMINI_VISION_MODEL defaults to gemini-3.5-flash-lite. With the key configured, the camera toggle is on by default. Each eligible capture sends Google a JPEG up to 960 pixels on the longest side and the product name. Uncheck before capture for local processing only. Provider charges may apply. Saati applies the suggested exposure, sharpening and background edits locally. Selecting the image reuses the analysis. Missing credentials or a service failure use local enhancement.

Amazon boundary: local demo only. Real seller authorization, eligible account holder, SP-API, category-specific Product Type Definitions, validated attributes and hosted images, listing status and actual URL are future work. No fabricated Amazon URL or real sales. Optional captured fields are generic, not a complete Amazon listing schema. Demo link accessible only in the browser session that created it. Sales are distinct from listings; no Amazon order sync. Do not use for real seller data or public hosting. Server is loopback only, serialized for local demo; data and keys are not included in ZIP.

## Tests

Run `.venv/bin/python -m unittest discover -s tests -v` from the project folder. Run the UI checks with `for file in tests/test*js; do node "$file"; done`. Set `SAATI_TEST_IMAGES` to a directory containing TeddyBear.jpg, toy-car.jpg, pot.jpg and Silk_saree.jpg for the optional photo test. Tests use mock Lyzr and Serper results, plus real local HTTP workflow. No credentials required. Browser speech and live API functionality must be tested separately. Run `node tests/test_voice_ui.js` if Node.js is installed to simulate the listening/speaking lifecycle; it does not use real microphone/audio services.

## V3.1 diagnostic update
The chat path distinguishes invalid JSON, empty or malformed responses, request timeouts, network errors and HTTP status errors. Terminal warnings contain a diagnostic code and HTTP status only, not credentials or raw replies. List replies with literal line breaks inside JSON strings are accepted. The backend also accepts a JSON object as the API response payload. No automatic retries are added. Keep the existing .env and data/ directory when upgrading so credentials, saved drafts and Serper usage counts are preserved. Provider quotas still apply.

Camera capture requires HTTPS or localhost and browser permission. On a phone, use HTTPS. The photo step opens a live preview, with Take photo and a 3-second timer. Listing photos use the camera only. The standalone photo studio has a separate file picker. The server accepts image bytes and cannot verify their origin. Ask for “my listings” to open saved products. Home, typing a message and tapping the microphone on a listing return to the conversation.

## Amazon India sandbox test

Copy .env.amazon.example to .env.amazon if needed. Enter the sandbox client ID, client secret and refresh token locally. The application ID is optional and is never sent. Use a sandbox seller ID if supplied. The default TESTSELLER is a placeholder. After price approval, the artisan can enter a display name and confirm the complete draft. The app automatically tests Amazon’s static sandbox and opens the private preview. If Amazon is unavailable the preview remains available. Select **Test Amazon connection** on the preview to retry. Settings are read on each test. Set SAATI_DISABLE_AMAZON=1 to disable all automatic and manual calls. Keep MARKETPLACE_MODE=demo.

This exchanges the refresh token for a temporary access token and calls the static [Listings Items sample](https://github.com/amzn/selling-partner-api-models/blob/main/models/listings-items-api-model/listingsItems_2021-08-01.json) using the [Amazon sandbox](https://developer-docs.amazon/sp-api/docs/sp-api-sandbox). The test sends no artisan data, cannot validate the actual product and never creates a public listing. Do not share either .env file or include them in project archives.


The private preview displays the capture and a zoomed detail, customer-facing specifications, and the artisan story when supplied. Delivery in 5–7 days is an example. Add to Cart saves a per-product count in this browser tab. Buy Now and the cart review simulate checkout without creating orders, charging money or changing stock. The sample submission ID belongs to the sandbox fixture and may be identical across previews.

## One-click photo studio

Open **Enhance a photo** from the welcome screen or visit /enhance. Choose or drop one JPEG, PNG or WebP (up to 8 MB and 20 megapixels), then select **Auto-Enhance**. Download the resulting JPEG from the before-and-after view. The output fits within 1800 pixels on the longest side. The browser renders the edits with Canvas when supported, with a local Python fallback. This standalone tool does not attach images to drafts. The listing flow uses fresh camera captures and has its own download link.

With GEMINI_API_KEY configured, Auto-Enhance sends a reduced copy to Gemini for analysis. If the service is unavailable, Saati falls back to local edits. Speed and provider costs depend on your device and API account.

## Vercel deployment

Use the Python preset with the repository root and automatic build settings. The Flask entry point in app.py serves the same screens and API routes as the local app. Keep Vercel system environment variables enabled. Leave SAATI_ORIGIN unset for generated Vercel domains, or set it to the exact HTTPS origin for a custom domain.

For persistent storage, connect a dedicated Neon Postgres database to the production project in Vercel Storage. Verify DATABASE_URL is set. Before making accounts, set SAATI_PIN_SECRET to a long random secret and keep it stable. Without a separate secret the application derives a key from DATABASE_URL, so rotating the database credentials would invalidate previous PINs. Redeploy after changing settings. The database tables are created automatically. Use separate databases for previews and production.

Without DATABASE_URL, the app shows a temporary demo notice. Each function instance has its own temporary database and photos. Switching instances or a cold start can lose progress. Local accounts are never migrated automatically.

Keep API keys in Vercel project environment variables. The hosted Amazon sample reads AMAZON_CLIENT_ID, AMAZON_CLIENT_SECRET, AMAZON_REFRESH_TOKEN and optionally AMAZON_SANDBOX_SELLER_ID. Leave credentials blank for a local simulated listing without a sandbox request. Search caches and optional request counters are per instance. They cannot enforce a global spending limit. Use provider controls and restrict access to demos using paid services.

The hosted code check is typed. Browser chat speech remains available where supported. Speaker enrollment and local speech recognition require the laptop setup. During the build, setup_vision.py attempts to download the checksum-verified CLIP and background mask models. If unavailable, basic photo quality and lighting edits remain available. Check build logs for optional model warnings.

To exercise the hosted adapter without opening an HTTP port, run .venv/bin/python tests/hosted_check.py after installing requirements.txt. Set SAATI_TEST_DATABASE_URL only for a disposable PostgreSQL database. The check creates sample records.
