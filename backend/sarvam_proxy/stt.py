from ..models import Lang, Speech
from . import client


async def transcribe(lang: Lang, audio: bytes) -> Speech:
    """POST /speech-to-text — https://docs.sarvam.ai/api-reference/speech-to-text/transcribe"""
    result = await client.call(
        client.catalog["stt"]["path"],
        files={"file": ("clip.wav", audio, "audio/wav")},
        data={
            "model": client.catalog["stt"]["model"],
            "language_code": client.locale(lang),
            "mode": "transcribe",
        },
    )
    return Speech(lang=lang, text=result["transcript"].strip())
