import hashlib
import os
import re
import secrets
import time
import wave
from collections import Counter

from fastapi import FastAPI, HTTPException, Query, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from . import checkout, market
from .models import Ask, Lang, State, Synthesis
from .sarvam_proxy import client as provider
from .services import voice
from .services.assistant import assistant
from .services.state import session_state
from .youtube import suggestions

app = FastAPI(
    lifespan=provider.lifespan, docs_url=None, redoc_url=None, openapi_url=None
)


app.include_router(checkout.router)

app.include_router(market.router)
counts = Counter()


def problem(status: int):
    codes = {
        400: "BAD_REQUEST",
        401: "SESSION_REQUIRED",
        403: "FORBIDDEN",
        404: "NOT_FOUND",
        409: "CONFLICT",
        413: "TOO_LARGE",
        422: "INVALID_INPUT",
        429: "LIMIT_REACHED",
        502: "INVALID_UPSTREAM",
        503: "UNAVAILABLE",
        504: "TIMEOUT",
    }
    return JSONResponse(
        {
            "error": {
                "code": codes.get(status, "INTERNAL_ERROR"),
                "retryable": status in (502, 503, 504),
            }
        },
        status,
        headers={"Cache-Control": "no-store", "X-Request-ID": provider.rid.get()},
    )


@app.exception_handler(HTTPException)
async def http_failure(request, exc):
    return problem(exc.status_code)


@app.exception_handler(RequestValidationError)
async def invalid_request(request, exc):
    return problem(
        400 if any(e["type"] == "json_invalid" for e in exc.errors()) else 422
    )


@app.middleware("http")
async def guard(req: Request, next):
    provider.rid.set(secrets.token_hex(8))
    if req.method != "GET":
        if req.headers.get("x-punar") != "1":
            return problem(403)
        n = req.headers.get("content-length", "0" if req.method == "DELETE" else "")
        if not n.isdigit() or int(n) > 1100000:
            return problem(413)
    if req.url.path.startswith("/api/"):
        bucket = int(time.time() / 60)
        if counts.get("minute") != bucket:
            counts.clear()
            counts["minute"] = bucket
        paid = req.url.path.endswith("/translate") or req.url.path.startswith(
            ("/api/voice/", "/api/assistant/", "/api/resources", "/api/shop/")
        )
        for key, limit in [
            ((req.client.host, paid), 30 if paid else 180),
            (("global", paid), 120 if paid else 1000),
        ]:
            counts[key] += 1
            if counts[key] > limit:
                return problem(429)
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
        provider.event(error="invalid payload")
        r = problem(502)
    r.headers.update(
        {
            "X-Request-ID": provider.rid.get(),
            "Cache-Control": "no-store",
            "X-Frame-Options": "DENY",
            "Referrer-Policy": "strict-origin-when-cross-origin",
            "Content-Security-Policy": "default-src 'self'; script-src 'self' https://checkout.razorpay.com https://www.youtube.com; frame-src https://*.razorpay.com https://www.youtube-nocookie.com https://www.youtube.com; connect-src 'self' https://*.razorpay.com; img-src 'self' https://*.razorpay.com https://i.ytimg.com; media-src 'self' blob:; frame-ancestors 'none'; style-src 'self' 'unsafe-inline'",
        }
    )
    return r


@app.get("/health")
def health():
    return {"ok": True, "voice": provider.configured(), "interview": True}


@app.api_route("/api/state", methods=["GET", "PUT", "DELETE"])
def state(request: Request, response: Response, body: State | None = None):
    token = request.cookies.get("punar", "")
    if not re.fullmatch("[a-f0-9]{64}", token):
        token = secrets.token_hex(32)
    key = hashlib.sha256(token.encode()).hexdigest()
    result = session_state(key, request.method, body)
    if request.method == "DELETE":
        response.delete_cookie("punar")
    else:
        response.set_cookie(
            "punar",
            token,
            max_age=31536000,
            httponly=True,
            samesite="strict",
            secure=os.getenv("COOKIE_SECURE") == "1",
        )
    return result


@app.post("/api/voice/transcribe")
async def stt(request: Request, lang: Lang):
    return await voice.transcribe(lang, await request.body())


@app.post("/api/voice/synthesize")
async def tts(s: Synthesis):
    return Response(await voice.synthesize(s), media_type="audio/wav")


@app.post("/api/assistant/message")
async def message(a: Ask):
    return await assistant(a)


@app.get("/api/resources")
def resources(
    lang: Lang,
    q: str = Query(min_length=1, max_length=500),
    demo: str = Query(default="", max_length=11),
):
    return suggestions(lang, q, demo)


app.mount("/", StaticFiles(directory="frontend/dist", html=True, check_dir=False))
