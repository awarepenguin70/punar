import base64, io, wave, os, asyncio
import httpx, pytest
from fastapi.testclient import TestClient
from backend.main import app, counts
from backend import providers as p
from backend.models import Plan, Speech, Ask

h = {"X-Punar": "1"}


@pytest.fixture
def client(tmp_path, monkeypatch):
    counts.clear()
    monkeypatch.setenv("DB_PATH", str(tmp_path / "db"))
    monkeypatch.setenv("SARVAM_API_KEY", "test")
    return TestClient(app, headers=h)


def test_sessions(client):
    s = client.get("/api/state").json()
    s.update(done=[1], items=["own", "bought"])
    assert client.put("/api/state", json=s).status_code == 200
    assert client.get("/api/state").json() == s
    assert TestClient(app).get("/api/state").json()["items"] == []
    client.delete("/api/state")
    assert not client.get("/api/state").json()["done"]


def test_invalid():
    with pytest.raises(ValueError):
        Plan.model_validate(dict(steps=[]))


def clip():
    b = io.BytesIO()
    with wave.open(b, "wb") as f:
        f.setparams((1, 2, 16000, 0, "NONE", "NONE"))
        f.writeframes(bytes(32000))
    return b.getvalue()


def test_pipeline(client, monkeypatch):
    async def post(self, url, **kw):
        assert self.headers["api-subscription-key"] == "test"
        if url.endswith("speech-to-text"):
            assert kw["data"]["model"] == "saaras:v4"
            data = {"transcript": "flowers"}
        elif url.endswith("text-to-speech"):
            assert kw["json"]["speaker"] == "chaitra_kn_narration"
            data = {"audios": [base64.b64encode(clip()).decode()]}
        else:
            assert url.endswith("/v2/chat/completions")
            data = {"choices": [{"message": {"content": '{"reply":"try a leaf"}'}}]}
        return httpx.Response(200, json=data)

    monkeypatch.setattr(httpx.AsyncClient, "post", post)
    assert (
        client.post("/api/voice/transcribe?lang=en", content=clip()).json()["text"]
        == "flowers"
    )
    assert (
        client.post("/api/voice/synthesize", json=dict(text="hello", lang="kn")).content
        == clip()
    )
    args = dict(task="help", lang="en", context="sewing", question="how?")
    assert (
        client.post("/api/assistant/message", json=args).json()["reply"] == "try a leaf"
    )
    assert (
        client.post("/api/assistant/message", json={**args, "task": "plan"}).status_code
        == 502
    )


def test_quota(client, monkeypatch):
    async def post(*a, **kw):
        return httpx.Response(429)

    monkeypatch.setattr(httpx.AsyncClient, "post", post)
    assert (
        client.post("/api/voice/synthesize", json=dict(text="x", lang="hi")).status_code
        == 429
    )


@pytest.mark.skipif(
    os.getenv("LIVE") != "1", reason="opt in with LIVE=1 and SARVAM_API_KEY"
)
def test_live():
    async def smoke():
        audio = await p.speak(
            Speech(lang="hi", text="मुझे कढ़ाई सीखनी है। मेरे पास रोज़ बीस मिनट हैं।")
        )
        result = await p.transcribe("hi", audio)
        assert result.text
        choices = await p.assistant(
            Ask(lang="hi", task="discover", context="beginner", question=result.text)
        )
        assert len(choices.options) == 3
        assert await p.assistant(
            Ask(
                lang="hi",
                task="plan",
                context=result.text,
                question=choices.options[0].name,
            )
        )

    asyncio.run(smoke())
