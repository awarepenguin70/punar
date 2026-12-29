# Sarvam integration

The [feature table](../../README.md#sarvam-apis-used) links to the exact functions. The FastAPI adapter lives here and the Cloudflare adapter lives in worker/. Both load catalog.json and personas.json. Keep SARVAM_API_KEY in the server environment or Worker secrets. Never pass it to the browser.

The two clients authenticate requests, apply deadlines, map failures and retry at most once on selected temporary errors. The Worker reserves estimated usage in D1 before each attempt. Its socket relay accepts bounded audio or text, and never accepts a client-supplied upstream URL. Odia uses or-IN for realtime recognition and od-IN for REST.

Run python -m pytest -q and bash cloudflare/build.sh from the repository root. All ordinary tests use local fixtures. The optional live tests consume provider credits.

## Provider references

- <https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/realtime-streaming>
- <https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/streaming-api/web-socket>
- <https://docs.sarvam.ai/api-reference/text-to-speech/stream>
- <https://docs.sarvam.ai/api/getting-started/pricing>
- <https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/rest-api>
- <https://www.sarvam.ai/year-end-hackathon/faq>
- <https://www.sarvam.ai/year-end-hackathon#points>
