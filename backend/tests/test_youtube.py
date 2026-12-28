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
    endpoint = "/api/resources?lang=hi&q="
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
    for name in ["सुई में धागा"] * 2:
        assert client.get(endpoint + name).json() == [
            {"query": name, "title": videos[-1][0], "video": "00000000006"}
        ]
    assert len(calls) == 2
    youtube.search.cache_clear()


def test_catalog_all_languages_without_search(monkeypatch):
    youtube.catalog_metadata.cache_clear()
    monkeypatch.setattr(youtube, "youtube_key", lambda: "test")
    calls = []

    def execute(self):
        url = urlsplit(self.uri)
        assert url.path.endswith("/videos")
        ids = parse_qs(url.query)["id"][0].split(",")
        assert len(ids) == len(set(ids)) <= 50
        calls.append(ids)
        return {
            "items": [
                {
                    "id": vid,
                    "snippet": {"title": vid, "defaultAudioLanguage": tag},
                    "status": {"embeddable": i != 1},
                }
                for i, (vid, tag) in enumerate(
                    zip(ids, ["en", "hi", None, "hi-IN", "kn", "ta"])
                )
            ]
        }

    monkeypatch.setattr(HttpRequest, "execute", execute)
    for demo in youtube.reviewed:
        for lang, index in zip(["en", "hi", "kn", "ta"], [0, 3, 4, 5]):
            hits = youtube.suggestions(lang, "tutorial", demo)
            assert [v.video for v in hits] == (
                [calls[0][index]] if demo == "5-T7jvqQ6Mw" else []
            )
    assert len(calls) == 1
    youtube.catalog_metadata.cache_clear()
