"""Only outbound HTTP transport for the FastAPI runtime."""

import asyncio
import json
import logging
import os
import time
from contextlib import asynccontextmanager
from contextvars import ContextVar
from pathlib import Path

import httpx
from fastapi import HTTPException

catalog = json.loads(Path(__file__).with_name("catalog.json").read_text())
personas = set(json.loads(Path(__file__).with_name("personas.json").read_text()))
pool = None


KEY_NAME = "SARVAM_API_KEY"


def configured() -> bool:
    return bool(os.getenv(KEY_NAME))


@asynccontextmanager
async def lifespan(app):
    global pool
    async with httpx.AsyncClient(timeout=httpx.Timeout(32, connect=5)) as session:
        pool = session
        try:
            yield
        finally:
            pool = None


def locale(lang: str) -> str:
    return ("od" if lang == "or" else lang) + "-IN"


rid = ContextVar("request", default="smoke")


def event(**data):
    logging.getLogger("uvicorn.error").info(json.dumps(dict(request=rid.get(), **data)))


async def call(route: str, **kwargs) -> dict:
    """Authenticated POST. Retry one explicitly temporary failure within a total deadline."""
    key = os.getenv(KEY_NAME)
    if not key:
        raise HTTPException(503)
    session = pool or httpx.AsyncClient(timeout=32)
    try:
        async with asyncio.timeout(3 if route == catalog["decisions"]["path"] else 42):
            for attempt in range(2):
                start = time.monotonic()
                try:
                    response = await session.post(
                        catalog["base"] + route,
                        headers={"api-subscription-key": key},
                        **kwargs,
                    )
                except httpx.ConnectError:
                    if attempt:
                        raise
                else:
                    status = response.status_code
                    event(
                        provider=route,
                        status=status,
                        ms=round((time.monotonic() - start) * 1000),
                    )
                    if response.is_success:
                        return response.json()
                    if status in (402, 429):
                        raise HTTPException(429)
                    if status in (401, 403):
                        raise HTTPException(503)
                    if (
                        status not in (502, 503, 504)
                        or attempt
                        or response.headers.get("retry-after")
                    ):
                        raise HTTPException(502)
                await asyncio.sleep(0.35)
    except (TimeoutError, httpx.TimeoutException):
        raise HTTPException(504) from None
    except httpx.RequestError:
        raise HTTPException(502) from None
    finally:
        if session is not pool:
            await session.aclose()
