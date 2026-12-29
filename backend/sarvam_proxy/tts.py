import base64

from fastapi import HTTPException

from ..models import Synthesis
from . import client


async def speak(s: Synthesis) -> bytes:
    """POST /text-to-speech — https://docs.sarvam.ai/api-reference/text-to-speech/convert"""
    speaker = s.speaker or client.catalog["voices"][s.lang]
    if speaker not in client.personas or speaker.split("_")[1] not in (
        s.lang,
        "enhi" if s.lang in ("en", "hi") else s.lang,
    ):
        raise HTTPException(422)
    result = await client.call(
        client.catalog["tts"]["path"],
        json={
            "model": client.catalog["tts"]["model"],
            "speaker": speaker,
            "text": s.text,
            "language_code": client.locale(s.lang),
            "output_audio_codec": "wav",
        },
    )
    audio = base64.b64decode(result["audios"][0], validate=True)
    if not audio.startswith(b"RIFF") or audio[8:12] != b"WAVE":
        raise ValueError()
    return audio
