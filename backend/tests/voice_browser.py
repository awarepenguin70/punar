"""Exercise real browser recording with synthetic device and mocked network."""

from playwright.sync_api import sync_playwright
import os, io, wave

with sync_playwright() as pw:
    b = pw.chromium.launch(
        channel=os.getenv("CHROME_CHANNEL", "chrome") or None,
        args=["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
    )
    p = b.new_page()
    p.set_default_timeout(6000)
    p.route("**/health", lambda r: r.fulfill(json={"voice": True}))
    clips = []

    def inbound(r):
        clips.append(r.request.post_data_buffer)
        r.fulfill(json={"lang": "en", "text": "embroider"})

    p.route("**/api/voice/transcribe*", inbound)

    def choices(r):
        assert r.request.post_data_json["question"] == "sewing flowers"
        r.fulfill(
            json={
                "reply": "A flower project",
                "options": [
                    dict(
                        name=n,
                        why="practice",
                        time="10 min",
                        start="paper",
                        level="easy",
                        query=n,
                        idea="gifts",
                    )
                    for n in ("Embroidery", "Art", "Rangoli")
                ],
            }
        )

    p.route("**/api/assistant/message", choices)
    p.route(
        "**/api/voice/synthesize",
        lambda r: r.fulfill(body=clips[0], content_type="audio/wav"),
    )
    p.goto(os.getenv("PUNAR_TEST_URL", "http://127.0.0.1:8173"))
    p.get_by_text("Type instead").click()
    p.get_by_text("Talk to punar").click()
    p.get_by_text("Recording · Stop").wait_for()
    p.wait_for_timeout(1050)
    p.get_by_text("Recording · Stop").click()
    p.wait_for_function("()=>document.querySelector('textarea').value==='embroider'")
    with wave.open(io.BytesIO(clips[0])) as w:
        assert w.getframerate() == 16000 and 0 < w.getnframes() <= 480000
    p.locator("textarea").fill("sewing flowers")
    p.get_by_text("Next", exact=True).click()
    p.locator("textarea").fill("20 minutes")
    p.get_by_text("Show my options").click()
    p.wait_for_function("()=>document.querySelector('audio')?.readyState>=2")
    assert p.locator("article").count() == 3
    b.close()
    print("Simulated voice passed")
