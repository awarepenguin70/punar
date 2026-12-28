from pathlib import Path
from backend import models, providers, checkout, youtube
import ast, inspect, json, base64, mimetypes
from dotenv import dotenv_values

p = Path("hosted")
d = next(
    x
    for x in ast.walk(ast.parse(inspect.getsource(providers.assistant)))
    if isinstance(x, ast.Dict)
    and "navigate" in [getattr(k, "value", None) for k in x.keys]
)
prompts = {
    k.value: [
        ast.literal_eval(v.elts[1]),
        getattr(models, v.elts[0].id).model_json_schema(),
    ]
    for k, v in zip(d.keys, d.values)
}
root = Path("frontend/dist")
assets = {
    "/" + str(f.relative_to(root)): [
        mimetypes.guess_type(str(f))[0],
        base64.b64encode(f.read_bytes()).decode()
        if f.suffix == ".png"
        else f.read_text(),
    ]
    for f in root.rglob("*")
    if f.is_file()
}
data = dict(
    assets=assets,
    personas=json.loads(Path("frontend/src/personas.json").read_text()),
    initial=models.State().model_dump(),
    prices=checkout.PRICES,
    voices=ast.literal_eval(
        ast.parse(inspect.getsource(providers.speak)).body[0].body[0].value
    ),
    languages=youtube.languages,
    reviewed=youtube.reviewed,
    prompts=prompts,
    stateSchema=models.State.model_json_schema(),
)
src = (
    "".join(
        "const "
        + k
        + "="
        + json.dumps(v, ensure_ascii=False, separators=(",", ":"))
        + ";\n"
        for k, v in data.items()
    )
    + (p / "stream.mjs").read_text()
    + (p / "welcome.mjs").read_text()
    + (p / "api.mjs").read_text()
)
assert not any(
    v in src
    for k, v in dotenv_values(".env").items()
    if v and ("KEY" in k or "SECRET" in k)
)
(p / "index.mjs").write_text(src)
