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

languages = {"en": "English", "hi": "Hindi", "kn": "Kannada", "ta": "Tamil"}
# Short search topics for the existing demonstrations. Include local terms for
# matching titles even when the creator uses an English title and local audio.
topics = {
    "5-T7jvqQ6Mw": ("thread a needle", "सुई में धागा", "ಸೂಜಿಗೆ ದಾರ", "ஊசியில் நூல்"),
    "3_v4IWCfE7w": ("running stitch", "रनिंग स्टिच", "ರನ್ನಿಂಗ್ ಸ್ಟಿಚ್", "ரன்னிங் ஸ்டிச்"),
    "9PpPsHLC9FQ": (
        "five petal flower drawing",
        "फूल बनाना",
        "ಹೂವು ಬಿಡಿಸುವುದು",
        "பூ வரைதல்",
    ),
    "9wKOt3BFC-0": ("flower embroidery", "फूल की कढ़ाई", "ಹೂವಿನ ಕಸೂತಿ", "பூ எம்பிராய்டரி"),
    "FdJ8rmuV3_Y": ("tie off hand sewing", "सिलाई में गांठ", "ಹೊಲಿಗೆ ಗಂಟು", "தையல் முடிச்சு"),
    "lN_oJzkbCS4": ("potting soil", "गमले की मिट्टी", "ಕುಂಡಕ್ಕೆ ಮಣ್ಣು", "தொட்டி மண்"),
    "131NMv3O3mk": ("grow mint", "पुदीना उगाएं", "ಪುದೀನಾ ಬೆಳೆಯುವುದು", "புதினா வளர்ப்பு"),
    "Ik6ku8TBMHU": ("mint plant care", "पुदीना देखभाल", "ಪುದೀನಾ ಆರೈಕೆ", "புதினா பராமரிப்பு"),
    "S4gOaxWf3MU": ("fold greeting card", "ग्रीटिंग कार्ड", "ಶುಭಾಶಯ ಪತ್ರ", "வாழ்த்து அட்டை"),
    "6znUd5meTOk": ("3 dots rangoli", "तीन बिंदु रंगोली", "ಮೂರು ಚುಕ್ಕಿ ರಂಗೋಲಿ", "3 புள்ளி கோலம்"),
    "riTKhqABeXY": ("3 dots kolam", "तीन बिंदु रंगोली", "ಮೂರು ಚುಕ್ಕಿ ರಂಗೋಲಿ", "3 புள்ளி கோலம்"),
    "WSj0KN8-MMU": ("rangoli on paper", "कागज पर रंगोली", "ಕಾಗದದ ರಂಗೋಲಿ", "காகிதத்தில் கோலம்"),
}


def youtube_key():
    if os.getenv("PUNAR_LOCAL_YOUTUBE") == "1":
        return dotenv_values(".env", interpolate=False).get("YOUTUBE_API_KEY") or ""
    return os.getenv("YOUTUBE_API_KEY", "")


cache = TTLCache(maxsize=256, ttl=86400)


def canonical(text):
    return normalize("NFC", text.casefold())


@cached(cache, condition=Condition())
def search(lang, topic, local):
    def execute(request):
        request.headers["X-Goog-Api-Key"] = key
        return request.execute()

    key = youtube_key()
    with build(
        "youtube", "v3", http=httplib2.Http(timeout=6), static_discovery=True
    ) as api:
        hits = execute(
            api.search().list(
                q=f"{local} {languages[lang]}",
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
        details = execute(
            api.videos().list(
                part="snippet,status",
                id=",".join(ids),
                fields="items(id,status/embeddable,snippet(title,defaultAudioLanguage,categoryId))",
            )
        )
    matches = []
    for video in details.get("items", []):
        snippet = video["snippet"]
        audio = (snippet.get("defaultAudioLanguage") or "").lower().split("-")[0]
        if (
            audio != lang
            or not video["status"]["embeddable"]
            or snippet.get("categoryId") not in {"22", "26", "27", "28"}
        ):
            continue
        title = snippet["title"]
        if topic == "thread a needle" and any(
            word in title.casefold()
            for word in ("machine", "मशीन", "ಮಿಷನ್", "ಮೆಷಿನ್", "மெஷின்", "गाना")
        ):
            continue
        score = max(
            fuzz.partial_ratio(canonical(term), canonical(title))
            for term in (topic, local)
        )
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
    terms = topics.get(demo)
    topic, local = (
        (terms[0], terms[list(languages).index(lang)]) if terms else (q[:140], q[:140])
    )
    try:
        return [
            Resource(query=q, title=title, video=vid)
            for _, vid, title in search(lang, topic, local)
        ]
    except (Error, httplib2.HttpLib2Error, OSError, ValueError, KeyError, TypeError):
        return []
