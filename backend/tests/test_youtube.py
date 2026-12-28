from urllib.parse import parse_qs, urlsplit

from fastapi.testclient import TestClient
from googleapiclient.http import HttpRequest

from backend import main, youtube


def test_local_key_and_preferred_audio(tmp_path, monkeypatch):
    monkeypatch.chdir(tmp_path)
    monkeypatch.setenv("PUNAR_LOCAL_YOUTUBE", "1")
    youtube.search.cache_clear()
    main.counts.clear()
    client = TestClient(main.app)
    endpoint = "/api/resources?lang=hi&demo=5-T7jvqQ6Mw&q="
    assert client.get(endpoint + "embroidery").json() == []
    (tmp_path / ".env").write_text("YOUTUBE_API_KEY=test-only\n")
    videos = [
        ("thread a needle", "en", "26", True),
        ("thread a needle", None, "26", True),
        ("Hindi grammar", "hi", "27", True),
        ("सुई में धागा", "hi-IN", "10", True),
        ("सुई में धागा", "hi-IN", "24", True),
        ("thread a needle", "hi", "26", False),
        ("सुई में धागा डालना", "hi-IN", "26", True),
    ]
    calls = []

    def execute(self):
        assert self.headers["X-Goog-Api-Key"] == "test-only"
        url = urlsplit(self.uri)
        params = parse_qs(url.query)
        calls.append(url.path)
        if url.path.endswith("/search"):
            assert params["relevanceLanguage"] == ["hi"]
            assert params["q"] == ["सुई में धागा Hindi"]
            assert params["videoEmbeddable"] == ["true"]
            return {
                "items": [{"id": {"videoId": f"{i:011}"}} for i in range(len(videos))]
            }
        return {
            "items": [
                {
                    "id": f"{i:011}",
                    "snippet": {
                        "title": title,
                        "defaultAudioLanguage": lang,
                        "categoryId": cat,
                    },
                    "status": {"embeddable": embed},
                }
                for i, (title, lang, cat, embed) in enumerate(videos)
            ]
        }

    monkeypatch.setattr(HttpRequest, "execute", execute)
    for name in ["embroidery", "threading"]:
        assert client.get(endpoint + name).json() == [
            {"query": name, "title": videos[-1][0], "video": "00000000006"}
        ]
    assert len(calls) == 2
    youtube.search.cache_clear()
