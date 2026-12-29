from fastapi import HTTPException

from ..models import Lang
from . import client


async def translate_listing(details: str, lang: Lang) -> dict[str, str]:
    """POST /translate — https://docs.sarvam.ai/api-reference/text/translate-text"""
    result = await client.call(
        client.catalog["translate"]["path"],
        json={
            "input": details,
            "source_language_code": "auto",
            "target_language_code": client.locale(lang),
            "model": client.catalog["translate"]["model"],
        },
    )
    text = result.get("translated_text")
    if not isinstance(text, str) or not text.strip() or len(text) > 2400:
        raise HTTPException(502)
    return {"text": text.strip()}
