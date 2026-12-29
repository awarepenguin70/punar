from typing import TypedDict

from . import client


class Completion(TypedDict):
    system: str
    user: str
    limit: int


async def complete(
    prompt: Completion, *, schema: dict | None = None, draft: bool = False
) -> str:
    """POST /v2/chat/completions — https://docs.sarvam.ai/api/token-factory/chat-completions"""
    config = client.catalog["draft" if draft else "chat"]
    payload = dict(
        model=config["model"],
        messages=[
            {"role": "system", "content": prompt["system"]},
            {"role": "user", "content": prompt["user"]},
        ],
        reasoning_effort="none" if draft else None,
        max_tokens=prompt["limit"],
    )
    if not draft:
        payload["response_format"] = (
            {
                "type": "json_schema",
                "json_schema": {"name": "navigation", "strict": True, "schema": schema},
            }
            if schema
            else {"type": "json_object"}
        )
    result = await client.call(config["path"], json=payload)
    return result["choices"][0]["message"]["content"].strip()
