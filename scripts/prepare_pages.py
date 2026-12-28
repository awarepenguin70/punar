"""Prepare a GitHub Pages practice build. Only copy a reviewed set of assets."""

import argparse
from pathlib import Path
from shutil import copyfile

from dotenv import dotenv_values

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument("audio", type=Path)
parser.add_argument("site", type=Path)
parser.add_argument(
    "--partial",
    action="store_true",
    help="Allow incomplete audio for local smoke testing",
)
args = parser.parse_args()
site = args.site
site.mkdir(exist_ok=True, parents=True)
dist = ROOT / "frontend/dist-pages"
html = (dist / "index.html").read_text()
if "/punar/assets/" not in html:
    raise SystemExit("Build using --mode pages --base=/punar/")
base = "https://awarepenguin70.github.io/punar/"
html = (
    html.replace('content="/punar/punar-preview.png"', f'content="{base}punar-preview.png"')
    .replace("and a place to sell what you make.", "and a practice cart.")
    .replace("and share your work.", "and practise at your own pace.")
)
policy = "default-src 'self'; script-src 'self' https://www.youtube.com; connect-src 'self'; style-src 'self' 'unsafe-inline'; frame-src https://www.youtube-nocookie.com https://www.youtube.com; img-src 'self' data: https://i.ytimg.com; media-src 'self' blob:; object-src 'none'; form-action 'self'; base-uri 'self'"
html = html.replace(
    "<head>",
    f'''<head>
<meta http-equiv="Content-Security-Policy" content="{policy}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<link rel="canonical" href="{base}">
<meta property="og:url" content="{base}">''',
)
(site / "index.html").write_text(html)
(site / ".nojekyll").touch()
(site / "assets").mkdir(exist_ok=True)
allowed = {"index.html", ".nojekyll", "demo.mp4", "punar-preview.png"}
for f in (dist / "assets").iterdir():
    if f.suffix not in {".js", ".css"}:
        raise SystemExit("Unexpected asset")
    allowed.add("assets/" + f.name)
    copyfile(f, site / "assets" / f.name)
copyfile(ROOT / "demo/Punar-Hindi.mp4", site / "demo.mp4")
copyfile(dist / "punar-preview.png", site / "punar-preview.png")
for lang, n in dict(
    en=16, hi=15, kn=15, ta=13, bn=16, gu=16, ml=16, mr=16, **{"or": 16}, pa=16, te=16
).items():
    (site / "bulbul" / lang).mkdir(parents=True, exist_ok=True)
    for i in range(n):
        rel = f"{lang}/{i}.mp3"
        f = args.audio / rel
        if args.partial and not f.exists():
            continue
        if not f.is_file() or f.stat().st_size < 1000:
            raise SystemExit("Missing " + rel)
        allowed.add("bulbul/" + rel)
        copyfile(f, site / "bulbul" / rel)
secrets = [
    v.encode()
    for k, v in dotenv_values(ROOT / ".env", interpolate=False).items()
    if ("KEY" in k or "SECRET" in k) and v
]
for f in site.rglob("*"):
    if not f.is_file():
        continue
    if f.relative_to(site).as_posix() not in allowed or f.is_symlink():
        raise SystemExit("Unexpected public file")
    data = f.read_bytes()
    if any(s in data for s in secrets):
        raise SystemExit("Secret detected")
print("Checked public files:", len(allowed))
