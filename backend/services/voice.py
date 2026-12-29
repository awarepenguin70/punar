import io
import wave

from fastapi import HTTPException

from ..models import Lang, Speech, Synthesis
from ..sarvam_proxy import stt, tts


async def transcribe(lang: Lang, audio: bytes) -> Speech:
    try:
        with wave.open(io.BytesIO(audio)) as w:
            if (
                (w.getnchannels(), w.getframerate(), w.getsampwidth()) != (1, 16000, 2)
                or not 1 <= w.getnframes() <= 480000
                or len(w.readframes(w.getnframes())) != w.getnframes() * 2
            ):
                raise HTTPException(400)
    except (EOFError, wave.Error):
        raise HTTPException(400) from None
    return await stt.transcribe(lang, audio)


async def synthesize(request: Synthesis) -> bytes:
    return await tts.speak(request)
