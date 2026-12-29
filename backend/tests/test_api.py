import base64, io, wave, os, asyncio
import httpx, pytest
from fastapi.testclient import TestClient
from backend.main import app, counts
from backend.sarvam_proxy import client as p
from backend.services.assistant import assistant
from backend.sarvam_proxy.tts import speak
from backend.sarvam_proxy.stt import transcribe
from backend.models import Plan, Synthesis, Ask

h = {"X-Punar": "1"}


@pytest.fixture
def client(tmp_path, monkeypatch):
    counts.clear()
    monkeypatch.setenv("DB_PATH", str(tmp_path / "db"))
    monkeypatch.setenv(p.KEY_NAME, "test")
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
        assert kw["headers"]["api-subscription-key"] == "test"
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
        client.post(
            "/api/voice/synthesize", json=dict(text="hello", lang="kn", speaker="")
        ).content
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
    os.getenv("LIVE") != "1", reason="opt in with LIVE=1 and a configured server key"
)
def test_live():
    async def smoke():
        audio = await speak(
            Synthesis(lang="hi", text="मुझे कढ़ाई सीखनी है। मेरे पास रोज़ बीस मिनट हैं।")
        )
        result = await transcribe("hi", audio)
        assert result.text
        choices = await assistant(
            Ask(lang="hi", task="discover", context="beginner", question=result.text)
        )
        assert len(choices.options) == 3
        assert await assistant(
            Ask(
                lang="hi",
                task="plan",
                context=result.text,
                question=choices.options[0].name,
            )
        )

    asyncio.run(smoke())


def test_market(client):
    buyer = TestClient(app, headers=h)
    stranger = TestClient(app, headers=h)
    for c in (client, buyer, stranger):
        c.get("/api/state")
    data = dict(title="Flower", details="Cotton", price=35000)
    path = "/api/market"
    assert client.post(path, json=dict(data, photo="invalid")).status_code == 422
    pid = client.post(path, json=data).json()["id"]
    item = path + "/" + pid
    assert not buyer.get(path).json()[0]["mine"]
    assert buyer.post(item + "/ask", json={"text": "Blue?"}).status_code == 200
    assert stranger.get(path).json()[0]["requests"] == []
    q = client.get(path).json()[0]["requests"][0]
    assert (
        buyer.post(path + "/" + q["id"] + "/reply", json={"text": "fake"}).status_code
        == 404
    )
    client.post(path + "/" + q["id"] + "/reply", json={"text": "Yes"})
    assert buyer.get(path).json()[0]["requests"][0]["reply"] == "Yes"
    assert buyer.delete(item).status_code == 404
    assert buyer.post(item + "/sold").status_code == 409
    assert client.post(item + "/sold").status_code == 200
    assert stranger.get(path).json() == []
    client.delete("/api/state")
    assert buyer.get(path).json() == []


def test_navigation_allowlist(client, monkeypatch):
    import json

    result = {"actions": [{"action": "community", "item": "none", "quantity": 1}]}

    async def mock(route, **kw):
        assert kw["json"]["response_format"]["type"] == "json_schema"
        return {"choices": [{"message": {"content": json.dumps(result)}}]}

    monkeypatch.setattr(p, "call", mock)
    query = dict(
        task="navigate", question="Where can I see makers?", context="home", lang="en"
    )
    assert client.post("/api/assistant/message", json=query).json() == result
    for bad in [
        dict(action="pay"),
        dict(action="add", item="unknown"),
        dict(action="add", item="thread", quantity=11),
    ]:
        result["actions"] = [bad]
        assert client.post("/api/assistant/message", json=query).status_code == 502


def test_translate_public_listing_only(client, monkeypatch):
    async def fake(route, **kwargs):
        assert route == "translate"
        assert kwargs["json"] == {
            "model": "mayura:v1",
            "source_language_code": "auto",
            "target_language_code": "hi-IN",
            "input": "Hand stitched",
        }
        return {"translated_text": "हाथ से सिला फूल"}

    monkeypatch.setattr(p, "call", fake)
    client.get("/api/state")
    listing = client.post(
        "/api/market",
        json={
            "title": "Flower",
            "details": "Hand stitched",
            "price": 35000,
            "photo": "",
        },
    )
    url = "/api/market/" + listing.json()["id"] + "/translate?lang="
    assert client.post(url + "hi").json() == {"text": "हाथ से सिला फूल"}
    assert client.post(url + "xx").status_code == 422
    assert client.post("/api/market/absent/translate?lang=hi").status_code == 404


@pytest.mark.parametrize("confidence,coach", [(0.93, True), (0.4, False)])
def test_prism_routes_only_confident_guidance(client, monkeypatch, confidence, coach):
    async def fake(route, **kwargs):
        data = kwargs["json"]
        if route == "v2/systemone":
            assert data["model"] == "sarvam-prism"
            return {
                "answers": {"intent": {"choice": "explain", "confidence": confidence}}
            }
        assert data["model"] == "sarvam-105b"
        assert (data["response_format"]["type"] == "json_object") == coach
        content = (
            '{"reply":"Use the eye of the needle","target":"finish"}'
            if coach
            else '{"actions":[{"action":"unknown"}]}'
        )
        return {"choices": [{"message": {"content": content}}]}

    monkeypatch.setattr(p, "call", fake)
    result = client.post(
        "/api/assistant/message",
        json={
            "task": "navigate",
            "question": "Confused about the needle",
            "context": "lesson",
            "lang": "en",
        },
    )
    assert result.status_code == 200
    assert ("target" in result.json()) == coach


def test_token_factory_draft(client, monkeypatch):
    async def fake(route, **kwargs):
        assert kwargs["json"]["model"] == "deepseekv4.1-flash-1214"
        return {"choices": [{"message": {"content": "ফুলের রুমাল"}}]}

    monkeypatch.setattr(p, "call", fake)
    result = client.post(
        "/api/assistant/message",
        json={
            "task": "description",
            "question": "Flower handkerchief",
            "context": "embroidery",
            "lang": "bn",
        },
    )
    assert result.json() == {"reply": "ফুলের রুমাল"}


def test_onboarding_and_errors(client, monkeypatch):
    async def respond(route, **kwargs):
        return {
            "choices": [
                {
                    "message": {
                        "content": '{"intent":"learn","passion":"rangoli","kind":"","experience":"beginner","constraints":"","reply":""}'
                    }
                }
            ]
        }

    monkeypatch.setattr(p, "call", respond)
    response = client.post(
        "/api/assistant/message",
        json={
            "task": "welcome",
            "lang": "en",
            "context": "home",
            "question": "I want to learn rangoli",
        },
    )
    assert response.json()["experience"] == ""
    assert response.json()["passion"] == "rangoli"
    invalid = client.post(
        "/api/assistant/message",
        content="{",
        headers={"Content-Type": "application/json"},
    )
    assert (
        invalid.status_code == 400 and invalid.json()["error"]["code"] == "BAD_REQUEST"
    )
    assert (
        client.post("/api/voice/transcribe?lang=en", content=b"bad").status_code == 400
    )
