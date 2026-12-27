import httpx
from fastapi.testclient import TestClient

from backend import main


def test_local_key_and_preferred_audio(tmp_path, monkeypatch):
    monkeypatch.chdir(tmp_path)
    monkeypatch.setenv("PUNAR_LOCAL_YOUTUBE", "1")
    main.cache.clear()
    main.counts.clear()
    client = TestClient(main.app)
    endpoint = "/api/resources?lang=hi&q=embroidery"
    assert client.get(endpoint).json() == []
    (tmp_path / ".env").write_text("YOUTUBE_API_KEY=test-only\n")
    ids = ["abcdefghij" + str(i) for i in range(4)]

    async def get(self, url, *, params, headers):
        assert headers["X-Goog-Api-Key"] == "test-only"
        if url.endswith("/search"):
            assert params["relevanceLanguage"] == "hi"
            assert params["videoEmbeddable"] == "true"
            rows = [{"id": {"videoId": v}} for v in ids]
        else:
            rows = [
                {
                    "id": v,
                    "snippet": {
                        "title": "Demo",
                        "defaultAudioLanguage": a,
                        "defaultLanguage": m,
                    },
                }
                for v, a, m in zip(
                    ids, ["en", "", None, "hi-IN"], ["hi", "", "hi", "en"], strict=True
                )
            ]
        return httpx.Response(
            200, request=httpx.Request("GET", url), json={"items": rows}
        )

    monkeypatch.setattr(httpx.AsyncClient, "get", get)
    assert [i["video"] for i in client.get(endpoint).json()] == [ids[3], ids[2], ids[1]]
    main.cache.clear()
