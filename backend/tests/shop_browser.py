"""Two isolated sessions, simulated browser recognition and a real SQLite listing."""

from playwright.sync_api import sync_playwright, expect
from PIL import Image
import io, os

with sync_playwright() as pw:
    b = pw.chromium.launch(channel=os.getenv("CHROME_CHANNEL", "chrome") or None)

    def open_app():
        page = b.new_page(viewport={"width": 390, "height": 844})
        page.set_default_timeout(5000)
        page.add_init_script("""window.SpeechRecognition=class{ start(){setTimeout(()=>{this.onresult({results:[[{transcript:'I want to learn hand embroidery'}]]});this.onend()},50)} };
  window.speechSynthesis.speak=u=>{window.heard=u.text;u.onend()}""")
        page.goto(os.getenv("PUNAR_TEST_URL", "http://127.0.0.1:8173"))
        page.locator("article").first.wait_for()
        return page

    def click(p, name):
        p.get_by_role("button", name=name, exact=True).first.click()

    p = open_app()
    click(p, "Talk to punar")
    click(p, "Next")
    p.locator(".kit").first.wait_for()
    assert "Needle" in p.evaluate("window.heard")
    assert "Scissors" not in p.evaluate("window.heard")
    kit = p.locator(".kit").first
    kit.locator("select").first.select_option("own")
    assert kit.locator(".sku").count() == 4
    kit.get_by_text("Add missing essentials", exact=False).click()
    assert kit.get_by_text("In cart", exact=False).count() == 2
    kit.scroll_into_view_if_needed()
    p.wait_for_timeout(200)
    p.screenshot(path="screenshots/kit.png")
    click(p, "My earnings")
    click(p, "List an item")
    photo = io.BytesIO()
    Image.new("RGB", (8, 8), "green").save(photo, "JPEG")
    p.locator("input[type=file]").set_input_files(
        dict(name="test.jpg", mimeType="image/jpeg", buffer=photo.getvalue())
    )
    p.locator("#market textarea").fill("Cotton with a hand-stitched flower")
    click(p, "Preview listing")
    click(p, "Publish on Punar")
    p.get_by_text("Listed in Community").wait_for()
    q = open_app()
    click(q, "Community")
    q.locator("#market summary").first.click()
    q.locator("#market textarea").first.fill("Can I order one in blue?")
    click(q, "Send privately")
    q.get_by_text("Can I order one in blue?", exact=False).wait_for()
    click(p, "Refresh")
    p.locator("#market textarea").fill("Yes, blue is available.")
    click(p, "Send privately")
    p.get_by_text("Yes, blue is available.", exact=False).wait_for()
    click(q, "Refresh")
    q.get_by_text("Yes, blue is available.", exact=False).wait_for()
    assert q.locator("img.product").first.evaluate("e=>e.naturalWidth") == 8
    assert q.evaluate("document.documentElement.scrollWidth<=innerWidth")
    p.on("dialog", lambda d: d.accept())
    click(p, "Record a completed sale")
    p.get_by_text("₹350 − ₹0 = ₹350", exact=False).wait_for()
    click(p, "Remove")
    p.locator("#market article").wait_for(state="detached")
    click(p, "Delete all my data")
    p.locator(".hero").wait_for()
    b.close()
    print("Lesson supplies, listing, private inquiry and ledger passed")
