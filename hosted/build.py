import base64
import json
import mimetypes
import sys
from pathlib import Path

from dotenv import dotenv_values

from backend import models, youtube
from backend.services import checkout
from backend.services.assistant import PROMPTS, WELCOME

p = Path("hosted")
prompts = {
    name: [goal, model.model_json_schema()] for name, (model, goal) in PROMPTS.items()
}
root = Path("frontend/dist")
assets = {
    "/" + str(f.relative_to(root)): [
        mimetypes.guess_type(str(f))[0],
        base64.b64encode(f.read_bytes()).decode()
        if f.suffix in {".png", ".jpg"}
        else f.read_text(),
    ]
    for f in root.rglob("*")
    if "--pages" not in sys.argv and f.is_file() and f.suffix!=".mp4" and not f.name.startswith("_")
}
data = dict(
    assets=assets,
    initial=models.State().model_dump(),
    prices=checkout.PRICES,
    welcomePrompt=WELCOME,
    languages=youtube.languages,
    reviewed=youtube.reviewed,
    prompts=prompts,
    stateSchema=models.State.model_json_schema(),
)
src = "".join(
    f"export const {k}={json.dumps(v, ensure_ascii=False)};\n" for k, v in data.items()
)
assert not any(
    v in src
    for k, v in dotenv_values(".env").items()
    if v and ("KEY" in k or "SECRET" in k)
)
(p / "generated.mjs").write_text(src)
