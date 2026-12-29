"""Walk through the localized voice commands with a simulated speech engine."""

import json
import os
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

with sync_playwright() as pw:
    b = pw.chromium.launch(channel=os.getenv("CHROME_CHANNEL", "chrome") or None)
    for path in sorted(Path("frontend/src/locales").glob("*.json")):
        lang = path.stem
        pack = json.loads(path.read_text())
        p = b.new_page(viewport={"width": 360, "height": 800})
        p.set_default_timeout(4500)
        p.add_init_script("""window.speechSynthesis.speak=u=>{window.words=u.text;u.onend()};
        window.SpeechRecognition=class {
        start(){window.answer=x=>{this.onresult({results:[[{transcript:x}]]});this.onend()}}
        stop(){window.answer=null}}""")
        p.goto(os.getenv("PUNAR_TEST_URL", "http://127.0.0.1:8173"))
        p.locator("header select").select_option(lang)
        p.locator("[data-session]").click()

        def say(intent, p=p, pack=pack):
            p.wait_for_function("()=>typeof window.answer==='function'")
            text = next(k for k, v in pack["phrases"].items() if v == intent)
            p.evaluate("text=>window.answer(text)", text)

        say("I want to learn embroidery")
        expect(p.locator("h1")).to_contain_text(pack["catalog"][0][2])
        say("yes")
        cloth, needle, thread, *_ = pack["catalog"][0][3].split(",")
        expect(p.locator(".voiceCue")).to_contain_text(f"{cloth}, {needle}, {thread}")
        say("I already have a needle")
        expect(p.locator(".voiceCue")).to_contain_text(f"{cloth}, {thread}")
        say("how much will it cost")
        expect(p.locator(".voiceCue")).to_contain_text("228")
        say("yes")
        expect(p.locator(".cartButton")).to_contain_text("(2)")
        say("open lesson")
        say("done")
        say("stop")
        p.locator("[data-session][aria-pressed=false]").wait_for()
        text = p.locator(".instruction").inner_text()
        p.reload()
        expect(p.locator(".instruction")).to_have_text(text)
        assert p.locator("header select").input_value() == lang
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        print(lang, "passed", flush=True)
        p.close()
    b.close()
