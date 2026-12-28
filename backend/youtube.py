"""Language-specific YouTube suggestions for Punar lessons."""

import os
from threading import Condition
from unicodedata import normalize

import httplib2
from cachetools import TTLCache, cached
from dotenv import dotenv_values
from googleapiclient.discovery import build
from googleapiclient.errors import Error
from rapidfuzz import fuzz

from .models import Resource

languages = {
    "en": "English",
    "hi": "Hindi",
    "kn": "Kannada",
    "ta": "Tamil",
    "bn": "Bengali",
    "gu": "Gujarati",
    "ml": "Malayalam",
    "mr": "Marathi",
    "or": "Odia",
    "pa": "Punjabi",
    "te": "Telugu",
}
# The first ID is also the offline player fallback for this instruction.
# Metadata is refreshed as a batch. Titles alone cannot distinguish e.g.
# mint plant care from recipes or a 3x3 rangoli from a puzzle.
reviewed = {
    "5-T7jvqQ6Mw": (
        "5-T7jvqQ6Mw",
        "NyjqYEzPcVY",
        "hynkJAzwSmw",
        "z0FHZXyvy54",
        "GY2QwjQLWKw",
        "lIj5dp-8rdc",
        "YvM9WBCAc7U",
    ),
    "3_v4IWCfE7w": ("3_v4IWCfE7w", "853j8fs9vTI", "_Dg0_iXc_Ds"),
    "9PpPsHLC9FQ": ("9PpPsHLC9FQ", "uWHhrvj7VVg", "O8Z6a-K7YtM"),
    "9wKOt3BFC-0": ("9wKOt3BFC-0", "9_kSbf5IV6o"),
    "FdJ8rmuV3_Y": ("FdJ8rmuV3_Y",),
    "lN_oJzkbCS4": (
        "lN_oJzkbCS4",
        "aX6RwN5qx0I",
        "N8exTg14LHM",
        "zslh4ccabWM",
        "FRR1HomFn3Y",
        "qoNI-BhxEt8",
        "iH9kfSBNp9M",
    ),
    "131NMv3O3mk": (
        "131NMv3O3mk",
        "GHeiQJrdSCQ",
        "eMxsPWhJ8Bs",
        "QG27m2lSW4Q",
        "7N8k9fg4EOw",
    ),
    "GHeiQJrdSCQ": ("GHeiQJrdSCQ", "r3rOQ5-k2_A"),
    "S4gOaxWf3MU": ("S4gOaxWf3MU", "jWByVTqiTps", "LBfmlEPEFOM"),
    "6znUd5meTOk": ("6znUd5meTOk", "33Szj0TP5L4", "36kBoaoaJc4"),
    "riTKhqABeXY": ("riTKhqABeXY", "zidNRkWW4hY", "33Szj0TP5L4", "36kBoaoaJc4"),
    "5FLhvIxlv5o": ("5FLhvIxlv5o", "7jaX_oYIdMQ"),
}


def youtube_key():
    if os.getenv("PUNAR_LOCAL_YOUTUBE") == "1":
        return dotenv_values(".env", interpolate=False).get("YOUTUBE_API_KEY") or ""
    return os.getenv("YOUTUBE_API_KEY", "")


cache = TTLCache(maxsize=1, ttl=86400)


def canonical(text):
    return normalize("NFC", text.casefold())


@cached(cache, condition=Condition())
def catalog_metadata():
    ids = list(dict.fromkeys(v for group in reviewed.values() for v in group))
    with build(
        "youtube", "v3", http=httplib2.Http(timeout=6), static_discovery=True
    ) as api:
        return {v["id"]: v for v in details_for(api, ids, youtube_key())}


def details_for(api, ids, key):
    request = api.videos().list(
        part="snippet,status",
        id=",".join(ids),
        fields="items(id,status/embeddable,snippet(title,defaultAudioLanguage,categoryId))",
    )
    request.headers["X-Goog-Api-Key"] = key
    return request.execute().get("items", [])


def matches_language(video, lang):
    audio = (video["snippet"].get("defaultAudioLanguage") or "").lower().split("-")[0]
    return video["status"]["embeddable"] and audio == lang


@cached(TTLCache(maxsize=256, ttl=86400), condition=Condition())
def search(lang, topic):
    def execute(request):
        request.headers["X-Goog-Api-Key"] = key
        return request.execute()

    key = youtube_key()
    with build(
        "youtube", "v3", http=httplib2.Http(timeout=6), static_discovery=True
    ) as api:
        hits = execute(
            api.search().list(
                q=f"{topic} {languages[lang]}",
                part="id",
                type="video",
                videoEmbeddable="true",
                videoSyndicated="true",
                relevanceLanguage=lang,
                safeSearch="strict",
                maxResults=25,
                fields="items(id/videoId)",
            )
        )
        ids = [v["id"]["videoId"] for v in hits.get("items", [])]
        if not ids:
            return []
        details = details_for(api, ids, key)
    matches = []
    for video in details:
        snippet = video["snippet"]
        if not matches_language(video, lang) or snippet.get("categoryId") not in {
            "22",
            "26",
            "27",
            "28",
        }:
            continue
        title = snippet["title"]
        score = fuzz.partial_ratio(canonical(topic), canonical(title))
        if score >= 78:
            if snippet["categoryId"] in {"26", "27"}:  # How-to and education
                score += 6
            if "#shorts" in title.casefold():
                score -= 8
            matches.append((score, video["id"], title))
    return sorted(matches, key=lambda x: -x[0])[:3]


def suggestions(lang, q, demo):
    if not youtube_key():
        return []
    try:
        if demo in reviewed:
            data = catalog_metadata()
            return [
                Resource(query=q, title=data[vid]["snippet"]["title"], video=vid)
                for vid in reviewed[demo]
                if vid in data and matches_language(data[vid], lang)
            ][:3]
        return [
            Resource(query=q, title=title, video=vid)
            for _, vid, title in search(lang, q[:140])
        ]
    except (Error, httplib2.HttpLib2Error, OSError, ValueError, KeyError, TypeError):
        return []
