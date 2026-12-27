"""A single tap should sustain multiple turns with fresh project and cart state."""

from playwright.sync_api import sync_playwright, expect
import os

with sync_playwright() as pw:
    b = pw.chromium.launch(channel=os.getenv("CHROME_CHANNEL", "chrome") or None)
    p = b.new_page(viewport=dict(width=390, height=844))
    p.set_default_timeout(5500)
    p.add_init_script("""window.starts=0;window.prompts=[];window.overlap=false;
 window.speechSynthesis.speak=u=>{window.saying=true;window.prompts.push(u.text);setTimeout(()=>{window.saying=false;u.onend?.()},100)};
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
    reply("Teach me embroidery")
    ready()
    assert "supplies" in p.evaluate("window.prompts.at(-1)")
    reply("yes")
    ready()
    p.screenshot(path="screenshots/conversation.png")
    assert "missing essentials" in p.evaluate("window.prompts.at(-1)")
    reply("yes")
    ready()
    expect(p.locator(".cartButton")).to_contain_text("(3)")
    reply("yes please")
    expect(p.locator(".bill")).to_contain_text("₹277")
    reply("remove needles")
    expect(p.locator(".bill")).to_contain_text("₹228")
    reply("yes")
    p.locator("section.mint").wait_for()
    reply("done")
    expect(p.locator(".instruction")).to_contain_text("five equal stitches")
    reply("done")
    expect(p.locator("progress")).to_have_attribute("value", "1")
    reply("repeat")
    ready()
    assert p.evaluate("window.prompts.at(-1)===window.prompts.at(-2)")
    reply("stop")
    start.wait_for()
    assert p.evaluate("!window.overlap && window.starts===10 && !window.answer")
    start.click()
    reply("no")
    ready()
    p.get_by_role("button", name="End conversation").click()
    start.wait_for()
    assert p.evaluate("!window.answer")
    start.click()
    p.get_by_role("button", name="End conversation").click()
    p.wait_for_timeout(650)
    assert p.evaluate("!window.answer")
    start.click()
    reply("Teach me rangoli")
    ready()
    expect(p.locator("h1")).to_contain_text("Flower handkerchief")
    reply("no")
    ready()
    expect(p.locator("h1")).to_contain_text("Flower handkerchief")
    reply("Teach me rangoli")
    reply("yes")
    ready()
    expect(p.locator("h1")).to_contain_text("Rangoli")
    p.evaluate("window.answer('')")
    start.wait_for()
    expect(p.locator(".status")).to_contain_text("turned off")
    b.close()
    print("Continuous conversation, follow-ups, replay and cancellation passed")
