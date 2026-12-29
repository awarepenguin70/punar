"""A single tap should sustain multiple turns with fresh project and cart state."""

import os

from playwright.sync_api import expect, sync_playwright

with sync_playwright() as pw:
    b = pw.chromium.launch(channel=os.getenv("CHROME_CHANNEL", "chrome") or None)
    p = b.new_page(viewport={"width": 390, "height": 844})
    p.set_default_timeout(5500)
    p.add_init_script("""window.starts=0;window.prompts=[];window.overlap=false;
 window.speechSynthesis.speak=u=>{window.saying=true;window.rate=u.rate;window.prompts.push(u.text);setTimeout(()=>{window.saying=false;u.onend?.()},100)};
 window.SpeechRecognition=class {
 start(){window.starts++;if(window.saying)window.overlap=true;window.answer=x=>{this.onresult({results:[[{transcript:x}]]});this.onend()}}
 stop(){window.answer=null}
 }""")
    p.goto(os.getenv("PUNAR_TEST_URL", "http://127.0.0.1:8173"))

    def ready():
        p.wait_for_function("()=>typeof window.answer==='function'")

    def reply(text):
        ready()
        p.evaluate("text=>window.answer(text)", text)

    start = p.locator("[data-session][aria-pressed=false]")
    start.click()

    def say(text, expected):
        reply(text)
        ready()
        heard = p.evaluate("window.prompts.at(-1)")
        assert expected in heard, (text, expected, heard)

    say("make the text bigger", "Large")
    say("speak slowly", "Slow")
    assert p.evaluate("window.rate < .85")
    say("find a hobby", "time")
    say("ten minutes", "gardening")
    say("another", "Rangoli")
    say("another", "embroidery")
    say("yes", "cotton")
    say("yes", "Cloth, Needle, and Thread")
    for question in (
        "What materials do I want?",
        "What do I need to buy?",
        "What should I get for this lesson?",
    ):
        say(question, "Cloth, Needle, and Thread")
        assert "₹" not in p.evaluate("window.prompts.at(-1)")
    expect(p.locator(".cartButton")).to_contain_text("(0)")
    say("I already have a needle at home", "Cloth and Thread")
    say("what else do I need", "Cloth and Thread")
    assert "Needle" not in p.evaluate("window.prompts.at(-1)")
    say("repeat", "Cloth and Thread")
    expect(p.locator(".cartButton")).to_contain_text("(0)")
    say("how much will it cost", "₹228")
    say("yes", "₹228")
    expect(p.locator(".cartButton")).to_contain_text("(2)")
    say("yes", "₹228")
    say("what materials do I need", "Already in your cart")
    assert "₹" not in p.evaluate("window.prompts.at(-1)")
    say("yes", "Thread the needle")
    say("wait", "two minutes")
    say("add everything", "Paused")
    say("resume", "Thread the needle")
    say("done", "five equal stitches")
    expect(p.locator(".instruction")).to_contain_text("five equal stitches")
    reply("stop")
    start.wait_for()
    p.wait_for_function("async()=> (await (await fetch('/api/state')).json()).part===1")
    p.evaluate("localStorage.removeItem('punar-part')")
    p.reload()
    expect(p.locator("html")).to_have_attribute("data-size", "1")
    expect(p.locator(".instruction")).to_contain_text("five equal stitches")
    start.click()
    ready()
    assert "five equal stitches" in p.evaluate("window.prompts.at(-1)")
    say("where was I", "five equal stitches")
    say("previous part", "Thread the needle")
    say("done", "five equal stitches")
    say("done", "Draw five petals")
    say("done", "Follow the lines")
    say("done", "Knot on the back")
    say("done", "Check the corners")
    say("done", "Completed")
    expect(p.locator("progress")).to_have_attribute("value", "3")
    say("yes", "earnings")
    p.locator("#market").wait_for()
    reply("stop")
    start.wait_for()
    start.click()
    say("Hindi", "पाठ")
    say("मेरे पास पहले से ही सुई है।", "पास है")
    say("Kannada", "ಪಾಠ")
    say("ನನ್ನ ಬಳಿ ಸೂಜಿ ಇದೆ", "ಈಗಾಗಲೇ ಇದೆ")
    say("Tamil", "பாட")
    say("என்னிடம் ஊசி உள்ளது", "உள்ளது")
    reply("stop")
    start.wait_for()
    b.close()
    print(
        "Guided learning, discovery, quote, wait, preferences, resume and completion passed"
    )
