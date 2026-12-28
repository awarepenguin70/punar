"""Opt-in real Sarvam audio test. Uses credits on the supplied Worker origin."""

from pathlib import Path
import httpx, wave, array, io, sys
from playwright.sync_api import sync_playwright
from tempfile import TemporaryDirectory

tmp = TemporaryDirectory()
root = Path(tmp.name)
base = sys.argv[1].rstrip("/")
f = root / "journey.wav"
c = httpx.Client(base_url=base, headers={"X-Punar": "1"}, timeout=18)
c.get("/api/state")
if base.startswith("http://localhost:"):
    c.headers["Cookie"] = "__Host-punar=" + c.cookies.get("__Host-punar")
with wave.open(str(f), "wb") as w:
    w.setparams((1, 2, 48000, 0, "NONE", ""))
    for gap, text in [
        (6, "I want to learn rangoli."),
        (10, "Yes, please."),
        (9, "Done."),
        (8, "Repeat."),
        (6, "Stop."),
    ]:
        a = root / (text + ".wav")
        if not a.exists():
            r = c.post(
                "/api/voice/synthesize",
                json={"text": text, "lang": "en", "speaker": "aparna_en_edtech"},
            )
            r.raise_for_status()
            a.write_bytes(r.content)
        with wave.open(str(a)) as inp:
            data = array.array("h", inp.readframes(inp.getnframes()))
            w.writeframes(bytes(96000 * gap))
            w.writeframes(
                array.array(
                    "h",
                    (
                        data[i * inp.getframerate() // 48000]
                        for i in range(len(data) * 48000 // inp.getframerate())
                    ),
                )
            )
    w.writeframes(bytes(96000 * 6))
with sync_playwright() as pw:
    b = pw.chromium.launch(
        channel="chrome",
        args=[
            "--use-fake-device-for-media-stream",
            "--use-file-for-fake-audio-capture=" + str(f),
            "--use-fake-ui-for-media-stream",
        ],
    )
    p = b.new_page(viewport={"width": 390, "height": 844})
    p.on("pageerror", lambda e: print("Error", str(e)[:150]))
    p.on(
        "response",
        lambda r: (
            print("http", r.status, r.url.split("?")[0][:80])
            if r.status >= 400
            else None
        ),
    )
    answers = []

    def ws(w):
        if "kind=tts" in w.url:
            w.on("framesent", lambda x: (answers.append(x), print("Punar", x[:170])))
        if "kind=stt" in w.url:
            w.on("framereceived", lambda x: print(x[:110]) if "final" in x else None)

    p.on("websocket", ws)
    p.goto(base)
    p.locator("[data-session]").first.click(timeout=8000)
    p.locator(".suggestion").wait_for(timeout=15000)
    print(
        "Preview",
        p.locator(".suggestion").count(),
        "lesson",
        p.locator(".guidedLesson").count(),
    )
    assert (
        p.locator(".suggestion").count() == 1 and not p.locator(".guidedLesson").count()
    )
    p.locator(".instruction").first.wait_for(timeout=18000)
    print("first", p.locator(".instruction").all_inner_texts())
    assert "Fold" in p.locator(".instruction").first.inner_text(timeout=2000)
    p.locator(".instruction").filter(has_text="Draw").first.wait_for(timeout=18000)
    assert "Draw" in p.locator(".instruction").first.inner_text()
    p.locator('[data-session][aria-pressed="false"]').first.wait_for(timeout=26000)
    print("ended", p.locator("[data-session]").first.get_attribute("aria-pressed"))
    assert "rangoli" not in answers[0].lower() and answers[3] == answers[4]
    assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
    b.close()
tmp.cleanup()
