"""Opt-in real Sarvam audio test. Uses credits on the supplied Worker origin."""

import array
import sys
import wave
from pathlib import Path
from tempfile import TemporaryDirectory

import httpx
from playwright.sync_api import sync_playwright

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
        (8, "Floral designs on the floor."),
        (10, "I already know basic dot patterns."),
        (12, "Yes, please."),
        (29, "Stop."),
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
    # A visible lesson alone could be the bundled starter after a failed request.
    plans = []

    def track_plan(response):
        if (
            response.url.endswith("/api/assistant/message")
            and response.request.post_data_json.get("task") == "plan"
        ):
            plans.append(response)

    p.on("response", track_plan)
    p.goto(base)
    p.locator(".arrivalChoices > button, [data-session]").first.wait_for(timeout=10000)
    if p.locator(".arrivalChoices > button").count():
        p.locator(".arrivalChoices > button").click()
    p.locator("[data-session]").first.click(timeout=8000)
    p.locator(".intake").wait_for(timeout=17000)
    assert not p.locator(".guidedLesson").count()
    p.wait_for_timeout(1200)
    assert "kind" in answers[1].lower() and "card" not in answers[1].lower()
    p.locator(".intake").filter(has_text="floral").first.wait_for(timeout=17000)
    p.locator(".intake button").filter(has_text="Start").wait_for(timeout=19000)
    assert not p.locator(".guidedLesson").count()
    assert "tried" in answers[2].lower()
    p.locator(".guidedLesson").wait_for(timeout=44000)
    p.locator('[data-session][aria-pressed="false"]').first.wait_for(timeout=39000)
    assert "rangoli" not in answers[0].lower()
    assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
    state = p.request.get(base + "/api/state").json()
    assert len(plans) == 1 and plans[0].ok
    assert plans[0].json()["steps"] == state["plan"]["steps"]
    print(state["profile"], state["plan"]["project"])
    assert "floral" in state["profile"].lower() and "dot" in state["profile"].lower()
    assert "card" not in state["plan"]["project"].lower()
    b.close()
tmp.cleanup()
