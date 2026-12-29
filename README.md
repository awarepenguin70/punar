# punar · पुनर्

*it's never too late to begin again.* · [Purpose](https://punar-sarvamaihackathon.pages.dev/#purpose)

**Rahul Prasad** · Team **Solo** · Discord **awarepenguin70** · [Twitter / X @awarepenguin70](https://x.com/awarepenguin70)

[**Try Punar with live Sarvam voice**](https://punar-sarvamaihackathon.pages.dev) · [Practice version](https://awarepenguin70.github.io/punar/) · [Language guide](#language-guide) · [Six Sarvam integrations](#sarvam-apis-used) · [Tests](#tests)

A mother who spent years making time for her family may now have twenty minutes to herself. Finding a tutorial, remembering which materials she owns and picking up yesterday’s stitch can take longer than that. Punar puts those steps in one place. A finished gift is a complete outcome. Selling it is optional.

[**Watch the live Rangoli demo (1:52)**](https://punar-sarvamaihackathon.pages.dev/demo.mp4) · [English captions](demo/Punar-Live.en.srt)

Recorded on the public app with synthetic learner speech and live Sarvam responses. Punar asks about the learner’s goal and experience, waits for confirmation, then remembers the completed step after a reload. The captions and chapter titles were added after recording.

**Learn a New Skill** · [Watch the Hindi walkthrough](demo/Punar-Hindi.mp4) · [English captions](demo/Punar-Hindi.en.srt) · [15-second sample](demo/Punar-Checkpoint-2.mp4)

## Sarvam APIs used

Start in [the proxy](backend/sarvam_proxy/README.md). Both backends read the same [endpoint and model catalogue](backend/sarvam_proxy/catalog.json). Frontend requests stay on Punar’s origin. The live Worker also relays audio over WebSockets.

| Learner feature | Endpoint | Model | Worker / FastAPI proxy function |
|---|---|---|---|
| Dictate a short recording | POST /speech-to-text | saaras:v4 | [transcribe](backend/sarvam_proxy/worker/stt.mjs) / [transcribe](backend/sarvam_proxy/stt.py) |
| Listen continuously and detect interruptions | WS /speech-to-text-realtime/ws | saaras:v4 | [relay](backend/sarvam_proxy/worker/stream.mjs) · Worker only |
| Hear a lesson or preview a voice | POST /text-to-speech | bulbul:v4-flash | [speech](backend/sarvam_proxy/worker/tts.mjs) / [speak](backend/sarvam_proxy/tts.py) |
| Stream a spoken answer | WS /text-to-speech/ws | bulbul:v4-flash | [relay](backend/sarvam_proxy/worker/stream.mjs) · Worker only |
| Identify requests for help | POST /v2/systemone | sarvam-prism | [classify](backend/sarvam_proxy/worker/decisions.mjs) / [guidance_request](backend/sarvam_proxy/decisions.py) |
| Interview, lessons, navigation and coaching | POST /v2/chat/completions | sarvam-105b | [complete](backend/sarvam_proxy/worker/chat.mjs) / [complete](backend/sarvam_proxy/chat.py) |
| Draft a listing for review | POST /v2/chat/completions | deepseekv4.1-flash-1214 | [complete](backend/sarvam_proxy/worker/chat.mjs) / [complete](backend/sarvam_proxy/chat.py) |
| Translate a public listing | POST /translate | mayura:v1 | [translate](backend/sarvam_proxy/worker/translate.mjs) / [translate_listing](backend/sarvam_proxy/translate.py) |

## Architecture

~~~mermaid
flowchart LR
  UI[React] --> API[Punar HTTP client or audio socket]
  API -->|live| Pages[Pages binding]
  Pages --> Worker[Worker routes]
  API -->|local| Local[FastAPI routes]
  Worker --> JS[Hosted services]
  Local --> PY[Python services]
  JS --> D1[(D1)]
  PY --> DB[(SQLite)]
  JS --> Proxy[backend/sarvam_proxy]
  PY --> Proxy
  Proxy --> Sarvam[Sarvam]
~~~

Follow a learner’s first answer through [the interview](frontend/src/useInterview.ts), [the API client](frontend/src/api/assistant.ts), [Worker routes](hosted/api.mjs), [the welcome service](hosted/welcome.mjs) and [chat](backend/sarvam_proxy/worker/chat.mjs). Locally, [FastAPI](backend/main.py) uses [the assistant service](backend/services/assistant.py). Both discard profile facts absent from the learner’s words. The UI asks for missing details and waits for confirmation.

[Run locally](#try-it-locally) · [Run the realtime Worker](#reproduce-the-hosted-build) · [Automated tests](#tests)

### Live demo

Open the live link in Chrome, tap **Talk to punar** and allow microphone access. Say “I want to learn rangoli.” Tell Punar what kind, for example “Floral designs on the floor,” and what you already know. Confirm the plan to start. Checkout is simulated. Listings are public. Keep the same browser and cookies to return to your progress.

The Worker reads VOICE_END and VOICE_LIMIT_PAISE from cloudflare/wrangler.jsonc. GET /health reports ready, expired, budget or unconfigured. This estimate is not a provider billing guarantee. The hosted Worker uses server secrets, D1 and a Pages service binding. Sarvam calls share a one-time estimated ₹160 usage allowance and stop by 1 February 2027 at 00:00 IST (subject to remaining free credits). The practice version below remains available independently.

### Public practice site

[Open the free practice site](https://awarepenguin70.github.io/punar/) on a phone or computer. Choose a language, select a project, then tap Listen inside a lesson. The 171 prerecorded Bulbul clips cover greetings and individual starter instructions. Browser speech recognition and other spoken replies depend on your device and browser provider. Progress and simulated receipts stay in the current tab’s session. On shared devices, use Delete all my data before leaving.

The site runs without API credentials. Only the full server version has live Sarvam conversations with interruptions, generated plans, shared listings, listing translation and the Razorpay test integration. The Hindi walkthrough shows that server version. The public site offers practice checkout only.

### Try the interruption

In Chrome, choose Hindi and tap the microphone once. Say “मुझे कढ़ाई सीखनी है।” Answer the questions about your goal and prior experience. While Punar speaks, try “दोबारा” or “धीरे बोलो”.

The recording uses synthetic learner speech through a test microphone, real Sarvam responses and a local practice cart. The final scene uses an example Community listing from a second browser session. No money changes hands. For another test, ask “Which button lets me watch someone do this?” during a lesson. [See the highlighted control](screenshots/voice-guide.png). The UI checks Sarvam 105B’s proposed target against rendered controls before pointing to it.

Without a key, select a starter project, mark the needle as owned, add the remaining essentials and complete the first instruction by touch. The interface supports ten Indian languages plus English. Real-room interruption performance still needs user testing.

![Home with starter crafts](screenshots/home.png)

[Hindi journey](screenshots/journey.png) · [Materials](screenshots/materials.png) · [Kannada](screenshots/kn.png) · [Tamil](screenshots/ta.png) · [Pricing](screenshots/earn.png) · [90-second demo, feedback and social drafts](docs/demo.md)

## A guided journey

1. Tap **Talk to punar** on the welcome screen or **Voice navigation** inside a lesson. Allow microphone access when prompted. Say “Teach me embroidery” and pause. After each reply it listens again automatically. Answer “yes” or “no” to the current question, say “repeat”, or say “done” after each instruction. Say “stop” (Hindi “बस”, Kannada “ಸಾಕು”, Tamil “போதும்”) during a listening turn or while Sarvam is speaking or tap **End conversation** at any time. Switching hobbies asks for confirmation. The learner can say “Show supplies”, “Add a needle and thread and open my cart”, “Go back”, “Mark this step complete” or “Open my shop”. Use **Type a command** to correct a transcript or enter a request without a microphone. **Undo** reverses the latest voice edit until the next saved change. **Type instead** opens guided discovery for new interests.
2. [For this lesson](screenshots/kit.png) shows the current step’s materials. Mark what you already own. Choose Add missing essentials to put the current lesson’s required items into one shared cart. Owned, purchased and optional items are skipped. Optional items can be added separately. See [product cards](screenshots/products.png) and [cart](screenshots/cart.png). Udemy search is an external option alongside YouTube. Check costs and language before enrolling.
3. **My earnings → My shop → List an item** opens a draft. Start with an editable example price or calculate your own below the shop. Add a photo and description, preview and publish to Community. Alternatively copy the text and open Facebook Marketplace to finish manually. No Facebook account connection or cross-posting is configured.
4. In another browser profile connected to this same server, open Community and ask a private question. The seller refreshes My shop and replies. One question and reply per buyer per listing. The seller can remove a listing or confirm a completed sale after independently receiving payment. The recorded amount is the listed price and can be removed from the ledger. Posting alone has no effect on revenue.
5. Local mode is private to the server. On Cloudflare anyone can see published listings. Published photos and descriptions are shared across sessions on this instance. Photos are resized, re-encoded and stored in SQLite. Reset deletes your posts and associated enquiries. There is no account recovery, payment processing, shipping, dispute resolution or moderation. Use synthetic product details in tests. Before public access add identity, moderation, transactional sale reconciliation and storage quotas.

Without a Sarvam key, speech recognition uses the [browser speech API](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition) where available. Audio may be sent to the browser vendor. Device voices, languages, permissions and network support vary. Typed input is always available. Common requests use [local command rules](frontend/src/commands.ts). Less direct requests send the transcript, current screen, step, project and product IDs with cart quantities to Sarvam 105B. The server validates the action list and the UI applies only supported commands. Voice cannot submit payment, publish listings or delete the account. [Conversation mode](frontend/src/conversation.ts) starts only on a tap. With Sarvam, you can interrupt the supply list with “I already have a needle”. Punar marks it as owned, removes it from the cart and continues with the remaining supplies. The microphone is enabled while synthesizing the reply, playing it and listening, and disabled during transcription and action planning. First speech lowers playback volume and sustained speech cancels it. For help questions, Punar can send short labels from rendered controls, the current task and part of its last reply to Sarvam. A returned pointer must match a rendered control and cannot execute an action. Try “Where is the needle?” followed by “I already have it”, or “Where is the done button?”. Local speech detection uses browser echo cancellation, playback comparison and a short rolling buffer. Detected utterances including a fraction of a second before detection go to Sarvam for transcription. Loud background sounds may interrupt playback. Browser-only fallback waits until playback finishes. Silence for about 30 seconds on ordinary live questions, 60 seconds on guided practice, 2 minutes on explicit wait or 10 minutes with the video player open, 15 minutes per session, hiding the page, or using another interactive control ends the session. Browser speech fallback has its own silence detection. The operating system may show a microphone indicator throughout the session. A generated Hindi audio sample exercised live Saaras and Bulbul in Chrome, and an indirect Hindi marketplace request exercised the live model. Real-world accents and noisy environments still need testing.

## Hands-free lesson walkthrough

- Name a passion. Give your goal and experience separately or together, for example “I want to knit a scarf and I know the knit stitch.” Correct the details before agreeing to start. The initial conversation stays on this device until processing each turn. The Worker sends those details to Sarvam and saves the profile and project in D1 after confirmation. Abandoning an unfinished interview leaves the previous project intact.
- Say “larger text”, “extra large”, “speak slowly”, “normal speed” or “faster”. The **Text & voice** menu offers the same controls. A language request such as “Hindi” switches the built-in lessons and the next voice turn.
- Ask “how much will it cost?” or say “I already have a needle at home”. The quote and the kit cover the current step. Adding items is separate from ordering. Voice cannot make payments.
- Say “wait” for up to two minutes of hands-free standby. **The mic stays on** and detected speech is sent for recognition. Say “resume” to hear the last prompt again or “stop” to release the mic. Browser speech recognition can end earlier depending on the device. A new session needs a tap.
- Say “repeat”, “previous part”, “done” or “where was I?”. The current instruction and accessibility choices use local browser storage. Project and completed-step data use the server session. Use the same browser to continue. Clearing browser storage or resetting data loses this continuity.
- Completing the project offers an optional introduction to selling. Publishing a listing remains a manual decision.

## Watch a demonstration in a lesson

Say “Show me how to thread a needle” from a fresh start, or “play video” during a lesson. The embedded [YouTube IFrame Player](https://developers.google.com/youtube/iframe_api_reference) opens inside Punar. Try “pause”, “replay”, “slow it down”, “normal speed”, “resume” and “close video”. Say “done” to move on. “Speak slowly” changes Punar’s voice separately. Playback starts muted to reduce background speech picked up by the mic. Captions are requested in the learner’s language when available. YouTube may require a tap to play, show ads, or restrict a video by location or device. The illustration and instructions stay available.

The three built-in projects use a curated set of public YouTube IDs in frontend/src/LessonVideo.tsx. Some parts share a demonstration. No videos are copied. Opening the player loads YouTube's script and an embedded youtube-nocookie.com frame. Speech detection stays on during an active voice session even when watching. Say “stop” to release the microphone and pause playback. Other projects need the optional search key to discover embeds.

## Try the voice cart

Start Hand embroidery. “Add everything I need” quotes ₹277 in sample prices for cloth, a needle pack and thread. Say “yes” to add them or “no” to keep the cart unchanged. Say “remove needles”, “add two needles” or “show my cart”. Pause after each command. Navigation runs automatically. You can also change quantities by touch, listen to the total, or mark supplies as owned to remove them. One cart follows the browser session across lessons and projects. The eleven illustrated demo products cover all three starter projects. Generated lessons may suggest additional materials with no matching SKU. Those remain checklist-only.

### Checkout modes

* With both payment variables empty, use Review order → Practise checkout. This is a local SQLite simulation. It creates a practice receipt and clears the matching cart.
* To use [Razorpay Standard Checkout](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/), add the **test** Key ID and secret to the ignored .env and restart the backend with that environment. Confirm that the cart says Razorpay test mode. Review the order, tap the test payment button, and use Razorpay’s test methods. Cancellation retains the cart. Invalid or live key configurations disable checkout.
* The [server](backend/services/checkout.py) recomputes the amount in paise, creates the provider order, checks callback signatures and fetches the payment to verify order, amount, currency and capture. If capture is pending, use Check payment in the same tab. The browser receives the public key ID only. No checkout submits by voice.
* Both modes are exercises. There is no charge, shipment, retailer integration or automatic update to supplies owned or seller earnings. Receipts are per session and reset clears them. Do not use real payment details. No webhook reconciliation is implemented for interrupted callbacks. The test gateway has been exercised with mocked responses only.

## Cloudflare live deployment

[Open Punar](https://punar-sarvamaihackathon.pages.dev) · [Worker health](https://punar-sarvam-api.sarvamaihackathon.workers.dev/health)

1. Select a language. Under **Text & voice**, pick a Sarvam persona, tap **Listen** to preview and **Done** to save the choice for this language on this device.
2. Tap **Talk to punar** once, allow microphone access and speak naturally. A pause ends the turn. Speak over a reply to interrupt. Mute pauses microphone transmission. End conversation closes the microphone and sockets.
3. Say “I want to learn rangoli”. Punar asks for the preferred style and prior experience before generating a lesson. Say “yes” to confirm, “done” to move on or “repeat” for the current instruction. The live card buttons also start this conversation. The separate practice build uses preset projects. Generated lessons have topic-specific searches and may not have a matching diagram or video.

The live greeting is open-ended in all eleven languages. Bulbul uses a 0.88 pace for conversation. To check the complete voice flow with real APIs, run `python backend/tests/live_welcome_browser.py https://punar-sarvamaihackathon.pages.dev` in a Chrome and Playwright environment. It generates temporary learner audio, uses credits and checks the two questions, confirmation, generated lesson, saved profile and stop. Use the Worker build for this test. The FastAPI server and static practice page have separate fallback voice paths. Run `node --experimental-strip-types hosted/learner.test.mjs` for offline checks of combined answers, topic switches and corrections.

### Voice and storage

Pages serves the full React build. Only /api/* and /health enter the Pages function. Its PUNAR service binding forwards the original HTTPS request or WebSocket upgrade to the Worker. The Worker checks the public origin and Secure HttpOnly cookie. No cross-origin credential sharing is required. The workers.dev endpoint exposes health only. D1 holds progress, practice receipts, public listings, JPEG photos, private messages, video cache and usage counters.

An AudioWorklet sends 100 ms mono 16 kHz PCM16 frames to [Saaras v4](backend/sarvam_proxy/README.md). Native VAD uses 220 ms minimum speech, 300 ms pre-roll and 1,100 ms end silence. Captions use partials. Only new final utterance indices start actions. A short delay extends to 1.1 seconds for some unfinished phrases. This heuristic can miss long pauses. Speech start cancels the old turn, drops queued audio and closes its synthesis socket. Browser echo cancellation helps but loudspeaker bleed is possible.

Simple commands run directly. Ambiguous instructions use Prism and Sarvam 105B with screen context. Structured actions wait for validation. The proxy reads coaching deltas from SSE. Punar speaks only after the complete cue passes validation. [Bulbul v4 Flash](backend/sarvam_proxy/README.md) streams linear16 into scheduled Web Audio buffers. The 261 persona IDs are a snapshot of the [streaming schema](backend/sarvam_proxy/README.md). English–Hindi personas appear under both languages. Recheck the schema when updating the model. REST remains available for previews and single reads.

### Guest and Google accounts

On the hosted site, first-time visitors can choose their language, listen to the introduction and sign in with Google or continue as a guest. Guests can reload the same tab without choosing again. Signed-in learners go straight to the app. Each Google account has separate lessons, orders and listings. Sign-out starts a fresh guest session. The active course, completed steps, current instruction, saved resources, supplies and cart follow the Google account. Guest data is never automatically attached to a Google account.

The hosted Worker uses Google Identity Services and verifies the signed ID token with jose, a single-use challenge and Google's public keys. It stores a hashed account identifier and a seven-day session in D1. It does not store the Google credential, email or name. The standalone Python version is guest-only.

For Google login, create a Web application client in [Google Auth Platform](https://console.cloud.google.com/auth/clients). Register the exact Pages origin under Authorized JavaScript origins. Apply cloudflare/0002_google.sql to the same D1 database before setting GOOGLE_CLIENT_ID on the API Worker. The client ID is public. No Google client secret is required. Without the ID, guest learning remains available.

### Reproduce the hosted build

Run `npm ci --prefix hosted --ignore-scripts` before building or testing the Worker.

Use Node 22.16+ with node:sqlite, npm, Python 3.12 and an activated environment with backend/requirements.txt. Install frontend dependencies with `npm ci --prefix frontend`. Run the following from the repo root. Wrangler 4.172.1 was used for deployment. Use your own account and unique names when forking. Replace the D1 ID, Worker name, PUBLIC_ORIGIN, Pages name and service binding in cloudflare/wrangler.jsonc and cloudflare/pages/wrangler.json. Create the database and Pages project once. Keep the Pages project on the original Pages service for this binding configuration.

```sh
bash cloudflare/build.sh
python -m hosted.build  # include the UI for local standalone development
npx wrangler@4 d1 execute punar-live -c cloudflare/wrangler.jsonc --local --file hosted/drizzle/0000_punar.sql
npx wrangler@4 d1 execute punar-live -c cloudflare/wrangler.jsonc --local --file cloudflare/0001_photos.sql
npx wrangler@4 dev -c cloudflare/wrangler.jsonc --local --port 8757
```

Visit http://localhost:8757 for the full Worker build. Put only the two provider keys from .env.example in ignored cloudflare/.dev.vars. The local and production databases are separate. Apply both SQL files once to a new remote database using --remote instead of --local. Never reset the lifetime ledger during updates.

```sh
bash cloudflare/build.sh
npx wrangler@4 deploy -c cloudflare/wrangler.jsonc --dry-run
npx wrangler@4 deploy -c cloudflare/wrangler.jsonc --secrets-file cloudflare/.dev.vars
(cd cloudflare/pages && npx wrangler@4 pages deploy --branch main --force)
```

Verify both health URLs and open the production Pages origin. Preview hostnames intentionally cannot access production data. Use a separate database and secrets for staging. The official Cloudflare MCP integration is optional.

### Operating limits

Hosting targets the [Workers Free limits](https://developers.cloudflare.com/workers/platform/limits/) and [D1 Free limits](https://developers.cloudflare.com/d1/platform/limits/). Pages dynamic requests and Worker calls consume quotas. No R2, paid plan or automatic top-up is required. The demo reserves estimated usage before outbound calls. Streaming transcription reserves 62 paise per started minute and synthesis reserves 0.25 paise per character plus 2 paise per request. Actual billing depends on [Sarvam pricing](backend/sarvam_proxy/README.md). These are conservative application estimates, not billing controls. Other deployments have independent ledgers.

Sessions stop after 15 minutes, extended silence or leaving the tab. STT reconnects after five minutes of audio, with bounded recovery after network errors. Silence while connected may use credits. Per-minute IP and session counters limit abuse. The app logs timing and error events without raw audio or transcript text. This is a public demo without verified seller identity, moderation staff, real checkout or account recovery. Do not publish personal details.

## Try it locally

Use Python 3.12 and Node 22.16+ with npm. Run from the repository root.

```sh
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r backend/requirements.txt
(cd frontend && npm ci && npx tsc && npx vite build)
cp -n .env.example .env
python -m uvicorn backend.main:app --port 8173 --no-access-log
```

Open http://127.0.0.1:8173 in Chrome. Rebuild the UI after editing. The process reads environment variables. For an edited local .env use the following command instead of the last line above. Use a trusted local file only.

```sh
set -a; . ./.env; set +a
python -m uvicorn backend.main:app --port 8173 --no-access-log
```

| Variable | Meaning |
|---|---|
| the voice server key listed in .env.example | Optional server secret enabling six Sarvam integrations |
| RAZORPAY_KEY_ID | Test Key ID beginning with rzp_test_ |
| RAZORPAY_KEY_SECRET | Matching test secret, backend only |
| YOUTUBE_API_KEY | Optional server key with YouTube Data API v3 enabled |
| DB_PATH | SQLite file, defaults to punar.sqlite locally and /data/punar.sqlite in Docker |
| COOKIE_SECURE | Set to 1 for HTTPS and 0 for localhost HTTP |
| PORT | Container port, default 8080 |

**Current status.** Local text mode was exercised in Chrome with no provider keys. Choose Hindi, type an interest, choose embroidery, save the search, mark supplies, complete a step and refresh. The keyless guide ranks three translated starter projects by keyword. It does not tailor costs or timing to your answers. The calculator defaults are editable examples in rupees. Ledger entries are separate, stored in integer paise and never move money. The full server runs locally.

## Language guide

Choose a language with the globe at the top. The three starter projects, nine lessons, supplies, practice cart, earning tools and voice prompts use the selected language. Switching keeps the project and cart. User-written text and previously generated custom projects retain their original wording. The video library labels visual examples when matching audio is unavailable. Browser speech support varies by device.

| Language | Try asking for embroidery | Bulbul voice |
|---|---|---|
| Hindi | मुझे कढ़ाई सीखनी है | ishita_hi_ads |
| Kannada | ನನಗೆ ಕಸೂತಿ ಕಲಿಯಬೇಕು | chaitra_kn_narration |
| Tamil | எனக்கு பூத்தையல் கற்க வேண்டும் | meenakshi_ta_narration |
| Bengali | আমি এমব্রয়ডারি শিখতে চাই | roopa_bn_conversational |
| Gujarati | મારે ભરતકામ શીખવું છે | pooja_gu_conversational |
| Malayalam | എനിക്ക് എംബ്രോയ്ഡറി പഠിക്കണം | anagha_ml_companion |
| Marathi | मला भरतकाम शिकायचे आहे | neha_mr_narration |
| Odia | ମୁଁ ଏମ୍ବ୍ରୋଇଡାରୀ ଶିଖିବାକୁ ଚାହୁଁଛି | jyotirmayee_or_edtech |
| Punjabi | ਮੈਂ ਕਢਾਈ ਸਿੱਖਣਾ ਚਾਹੁੰਦੀ ਹਾਂ | harpreet_pa_narration |
| Telugu | నేను ఎంబ్రాయిడరీ నేర్చుకోవాలనుకుంటున్నాను | kavitha_te_narration |
| English | I want to learn embroidery | simran_en_customer |

The seven additional [language packs](frontend/src/locales) were machine translated and checked for completeness. All eleven voices were tested with a short synthetic speech round trip through Bulbul and Saaras. This checks API compatibility. Native speakers should still review phrasing, accents and real-room performance.

## Purpose and everyday money skills

The [Purpose page](frontend/src/purpose.ts) explains why I built Punar for my mother. About 25% is a rounded sample share, using 7,842 parents included in the [LASI analysis](https://link.springer.com/article/10.1186/s12889-026-30879-8) out of 31,902 original respondents aged 60+. The [81% UPI figure](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2240723) is by count of retail digital payments in FY 2024–25. My earnings explains costs, profit and [UPI PIN safety](https://www.npci.org.in/uploads/UPI_Reserve_Pay_Guidlines_b4cb359cbc.pdf#page=22) in the app.

In **Find a hobby**, speak into the answer field. The hosted app uses automatic language detection for this field. Interim words appear while you speak, and you can edit the final text before choosing Next. In a guided conversation, try “I don’t know” or “you choose for me” to get a starter suggestion. Confirm before starting.

## Links and data

Built-in lessons use reviewed candidates in backend/youtube.py. One videos.list batch checks embeddability and default audio tags for all supported languages without a search. When no language matches, the player labels the preset as a visual example. Custom lessons use Google's Python client for search.list and RapidFuzz for title matching. On the local development server only, set PUNAR_LOCAL_YOUTUBE=1 before startup to read YOUTUBE_API_KEY from .env on each search. Refresh the lesson after saving the key. Cachetools shares concurrent requests and caches results for 24 hours in memory. Without results, save or open the labelled search instead. The player uses the validated video IDs. Duolingo is linked for recognised language hobbies. Community links search for nearby workshops. Meesho opens the seller site. WhatsApp opens a user-reviewed share draft. External pages can vary by location.  No prices, seller accounts, orders or group memberships are fetched. See [NPCI UPI guidance](https://www.npci.org.in/what-we-do/upi/faqs).

A one-year HttpOnly cookie identifies this browser. Anyone sharing that browser profile can see its records. Delete data in the footer before leaving a shared device. Clearing cookies alone loses access without deleting the database row. Reload after saving. A new project replaces the active checklist with confirmation. Saved lessons and ledger history stay. Generated text stays in its original language when switching UI language. With a key, voice, prompts and selected read-aloud text go to Sarvam. Lesson queries go to YouTube when configured. Avoid private details. Logs contain request IDs, timings, statuses and token counts when available. The browser console measures recording through audio availability including review time.

## Tests

```sh
python -m pip install pytest playwright
npm run lint --prefix frontend
bash cloudflare/build.sh  # UI build, Worker integration tests and interview scenarios
python -m pytest -q
# With the keyless server running and Google Chrome installed
python backend/tests/browser.py
python backend/tests/voice_browser.py
python backend/tests/shop_browser.py
python backend/tests/cart_browser.py
python backend/tests/conversation_browser.py
python backend/tests/interruption_browser.py
python backend/tests/layout_browser.py
python backend/tests/catalog_browser.py
python backend/tests/languages_browser.py
python backend/tests/guided_browser.py
python backend/tests/video_browser.py
# Only with an exported key and permission to use API credits
LIVE=1 python -m pytest -q backend/tests/test_api.py -k test_live
```

The first browser test writes screenshots. The second uses a synthetic microphone and intercepted provider responses. The third tests guided navigation and a local private buyer exchange. The fourth tests voice cart updates, practice checkout, cancellation and mocked Razorpay success. The conversation test checks turn-taking, short replies, replay and stopping. Run each browser suite against a fresh server and disposable database without keys, as in [CI](.github/workflows/check.yml). The live test synthesizes Hindi, transcribes the WAV and requests recommendations and a plan. Run this before a live demo. It incurs usage. These tests cannot assess accent recognition or teaching quality.

## Single-container deployment

```sh
docker build -t punar .
docker run --rm --env-file .env -p 127.0.0.1:8080:8080 -v punar-data:/data punar
```

For a future HTTPS host, use one instance, a persistent volume writable by UID 10001 at /data, secure cookies, server secrets, HTTPS termination and GET /health. Microphone access requires localhost or HTTPS. Health reports configuration, not credential validity. Keep access logs off or redact queries. The in-memory limits reset each minute and on restart. Configure a provider spending cap and trusted proxy limits before public traffic.

## What comes next

Validate real calls in each language with native speakers, check vendor links on target devices, test low-end phones with assistive technology, add an account recovery option and automatic expiry of abandoned data, then support simultaneous projects. The current demo saves a whole session snapshot, so simultaneous tabs can overwrite changes. Voice capture uses ScriptProcessorNode for this prototype. Migrate to AudioWorklet for longer-term browser support.


## Rebuild the free practice site

The gh-pages branch contains only static files. Use a fresh output folder. These commands reuse existing greeting and instruction recordings without any API calls. If the wording or order of the starter lessons changes, update the affected audio before release.

```sh
git fetch origin gh-pages
mkdir -p /tmp/punar-clips
git archive origin/gh-pages bulbul | tar -x -C /tmp/punar-clips
(cd frontend && npx tsc && npx vite build --mode pages --base=/punar/ --outDir dist-pages)
python scripts/prepare_pages.py /tmp/punar-clips/bulbul /tmp/punar-site/punar
python -m http.server 8208 --bind 127.0.0.1 --directory /tmp/punar-site
```

Run `python backend/tests/pages_browser.py` in a second terminal. The packaging script checks the release file list and scans the output against locally configured secrets. Keep all credentials and server databases outside the site directory.

### Original standalone Worker with R2 (separate from Cloudflare Pages)

After building the full frontend and installing the Python dependencies above, run `python -m hosted.build` from the repository root and then `node hosted/test.mjs` with Node 24. The test uses SQLite and simulated Sarvam responses. The source `hosted/api.mjs` is the Worker entry point. Bind D1 as `DB`, apply the migration in `hosted/drizzle` once and bind R2 as `BUCKET`. Configure the two provider keys as server secrets. Never reset the usage ledger when updating code. The estimate is per database and does not track other applications on the same account.
