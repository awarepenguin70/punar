"""No network or credentials required."""

import asyncio

import httpx
import pytest
from fastapi import HTTPException

from ..models import Synthesis
from . import client, tts


@pytest.mark.parametrize(
    "status,expected,count",
    [(400, 502, 1), (401, 503, 1), (429, 429, 1), (402, 429, 1), (503, 502, 2)],
)
def test_retry_policy(monkeypatch, status, expected, count):
    calls = []

    async def post(self, url, **options):
        calls.append(url)
        return httpx.Response(status)

    monkeypatch.setenv("SARVAM_API_KEY", "mock")
    monkeypatch.setattr(httpx.AsyncClient, "post", post)
    with pytest.raises(HTTPException) as failure:
        asyncio.run(client.call("translate"))
    assert failure.value.status_code == expected
    assert len(calls) == count


def test_personas():
    for lang, voice in client.catalog["voices"].items():
        assert voice in client.personas
        assert client.locale(lang) == ("od-IN" if lang == "or" else lang + "-IN")
    with pytest.raises(HTTPException) as error:
        asyncio.run(tts.speak(Synthesis(text="Hi", speaker="ishita_hi_ads", lang="en")))
    assert error.value.status_code == 422


def test_missing_config(monkeypatch):
    monkeypatch.delenv("SARVAM_API_KEY", raising=False)
    with pytest.raises(HTTPException) as error:
        asyncio.run(client.call("translate"))
    assert error.value.status_code == 503


def test_timeout(monkeypatch):
    async def timeout(*args, **kwargs):
        raise httpx.ReadTimeout("slow")

    monkeypatch.setenv(client.KEY_NAME, "fixture")
    monkeypatch.setattr(httpx.AsyncClient, "post", timeout)
    with pytest.raises(HTTPException) as error:
        asyncio.run(client.call("translate"))
    assert error.value.status_code == 504


def test_boundary():
    from pathlib import Path
    import re

    root = Path(__file__).resolve().parents[2]
    for folder in ["backend", "hosted", "cloudflare", "frontend/src"]:
        for path in (root / folder).rglob("*"):
            if (
                path.suffix not in {".py", ".js", ".mjs", ".tsx", ".ts"}
                or "sarvam_proxy" in path.parts
                or ".wrangler" in path.parts
                or path.name in ("index.mjs", "generated.mjs")
            ):
                continue
            assert not re.search(
                r"api\.sarvam\.ai|SARVAM_API_KEY|from [\"']sarvamai|import sarvamai",
                path.read_text(),
            ), path
