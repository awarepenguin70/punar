import os, time, secrets, sqlite3, hashlib, wave, io, re
from collections import Counter
from pathlib import Path
from contextlib import closing
from fastapi import FastAPI, Request, Response, HTTPException, Query
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse
from . import providers as p
from .models import State, Lang, Speech, Ask, Resource

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
from . import market, checkout

app.include_router(checkout.router)

app.include_router(market.router)
counts = Counter()
cache = {}


@app.middleware("http")
async def guard(req: Request, next):
    p.rid.set(secrets.token_hex(8))
    if req.method != "GET":
        if req.headers.get("x-punar") != "1":
            return Response(status_code=403)
        n = req.headers.get("content-length", "0" if req.method == "DELETE" else "")
        if not n.isdigit() or int(n) > 1100000:
            return Response(status_code=413)
    if req.url.path.startswith("/api/"):
        bucket = int(time.time() / 60)
        if counts.get("minute") != bucket:
            counts.clear()
            counts["minute"] = bucket
        paid = req.url.path.startswith(
            ("/api/voice/", "/api/assistant/", "/api/resources", "/api/shop/")
        )
        for key, limit in [
            ((req.client.host, paid), 30 if paid else 180),
            (("global", paid), 120 if paid else 1000),
        ]:
            counts[key] += 1
            if counts[key] > limit:
                return Response(status_code=429)
    try:
        r = await next(req)
    except (
        ValueError,
        KeyError,
        IndexError,
        TypeError,
        AttributeError,
        wave.Error,
        EOFError,
    ):
        p.event(error="invalid payload")
        r = JSONResponse({"detail": "Invalid response"}, 502)
    r.headers.update(
        {
            "X-Request-ID": p.rid.get(),
            "Cache-Control": "no-store",
            "X-Frame-Options": "DENY",
            "Referrer-Policy": "strict-origin-when-cross-origin",
            "Content-Security-Policy": "default-src 'self'; script-src 'self' https://checkout.razorpay.com https://www.youtube.com; frame-src https://*.razorpay.com https://www.youtube-nocookie.com https://www.youtube.com; connect-src 'self' https://*.razorpay.com; img-src 'self' https://*.razorpay.com https://i.ytimg.com; media-src 'self' blob:; frame-ancestors 'none'; style-src 'self' 'unsafe-inline'",
        }
    )
    return r


@app.get("/health")
def health():
    return {"ok": True, "voice": bool(os.getenv("SARVAM_API_KEY"))}


@app.api_route("/api/state", methods=["GET", "PUT", "DELETE"])
def state(request: Request, response: Response, body: State | None = None):
    token = request.cookies.get("punar", "")
    if not re.fullmatch("[a-f0-9]{64}", token):
        token = secrets.token_hex(32)
    key = hashlib.sha256(token.encode()).hexdigest()
    with closing(sqlite3.connect(os.getenv("DB_PATH", "punar.sqlite"))) as db, db:
        db.execute("create table if not exists sessions(id text primary key,data text)")
        if request.method == "DELETE":
            db.execute("delete from sessions where id=?", (key,))
            market.erase(db, key)
            checkout.erase(db, key)
            response.delete_cookie("punar")
            return State()
        response.set_cookie(
            "punar",
            token,
            max_age=31536000,
            httponly=True,
            samesite="strict",
            secure=os.getenv("COOKIE_SECURE") == "1",
        )
        if request.method == "PUT":
            if not body or not body.cart.keys() <= checkout.PRICES.keys():
                raise HTTPException(422)
            db.execute(
                "insert or replace into sessions values(?,?)",
                (key, body.model_dump_json()),
            )
            return body
        row = db.execute("select data from sessions where id=?", (key,)).fetchone()
        return State.model_validate_json(row[0]) if row else State()


@app.post("/api/voice/transcribe")
async def stt(request: Request, lang: Lang):
    audio = await request.body()
    with wave.open(io.BytesIO(audio)) as w:
        if (w.getnchannels(), w.getframerate(), w.getsampwidth()) != (
            1,
            16000,
            2,
        ) or not 1 <= w.getnframes() <= 480000:
            raise HTTPException(400)
    return await p.transcribe(lang, audio)


@app.post("/api/voice/synthesize")
async def tts(s: Speech):
    return Response(await p.speak(s), media_type="audio/wav")


@app.post("/api/assistant/message")
async def message(a: Ask):
    return await p.assistant(a)


def youtube_key():
    # Opt in on the local development server. Read only this setting, never execute the file.
    if os.getenv("PUNAR_LOCAL_YOUTUBE") == "1":
        try:
            for line in Path(".env").read_text().splitlines():
                name, _, value = line.partition("=")
                if name.strip() == "YOUTUBE_API_KEY":
                    return value.strip().strip("'\"")
        except (OSError, UnicodeError):
            return ""
    return os.getenv("YOUTUBE_API_KEY", "")


@app.get("/api/resources")
async def resources(lang: Lang, q: str = Query(min_length=1, max_length=500)):
    key = youtube_key()
    if not key:
        return []
    if (lang, q) in cache and cache[lang, q][0] > time.time():
        return cache[lang, q][1]
    try:
        async with p.httpx.AsyncClient(timeout=6) as client:
            r = await client.get(
                "https://www.googleapis.com/youtube/v3/search",
                headers={"X-Goog-Api-Key": key},
                params=dict(
                    q=q[:420]
                    + " "
                    + {"en": "English", "hi": "Hindi", "kn": "Kannada", "ta": "Tamil"}[
                        lang
                    ],
                    part="snippet",
                    type="video",
                    videoEmbeddable="true",
                    videoSyndicated="true",
                    relevanceLanguage=lang,
                    safeSearch="strict",
                    maxResults=8,
                ),
            )
            r.raise_for_status()
            ids = [v["id"]["videoId"] for v in r.json()["items"]]
            if not ids:
                return []
            details = await client.get(
                "https://www.googleapis.com/youtube/v3/videos",
                headers={"X-Goog-Api-Key": key},
                params={
                    "part": "snippet",
                    "id": ",".join(ids),
                    "fields": "items(id,snippet(title,defaultAudioLanguage,defaultLanguage))",
                },
            )
            details.raise_for_status()
            snippets = {v["id"]: v["snippet"] for v in details.json()["items"]}
            ranked = []
            for video in ids:
                if video not in snippets:
                    continue
                snippet = snippets[video]
                audio = (
                    (snippet.get("defaultAudioLanguage") or "").lower().split("-")[0]
                )
                if audio and audio != lang:
                    continue
                metadata = (snippet.get("defaultLanguage") or "").lower().split("-")[0]
                rank = 0 if audio == lang else 1 if metadata == lang else 2
                ranked.append(
                    (rank, Resource(query=q, title=snippet["title"], video=video))
                )
            rows = [row for _, row in sorted(ranked, key=lambda pair: pair[0])[:3]]
            if len(cache) >= 100:
                cache.clear()
            cache[lang, q] = time.time() + 600, rows
            return rows
    except (p.httpx.HTTPError, ValueError, KeyError, TypeError):
        return []


app.mount("/", StaticFiles(directory="frontend/dist", html=True, check_dir=False))
