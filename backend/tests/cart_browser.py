"""End-to-end practice flow plus mocked Razorpay standard checkout handoff."""

import os
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel=os.getenv("CHROME_CHANNEL", "chrome") or None)
    p = browser.new_page(viewport={"width": 390, "height": 844})
    p.set_default_timeout(5000)
    p.on("pageerror", lambda e: print("Error:", e))
    p.add_init_script(
        """window.SpeechRecognition=class{ start(){window.receive=command=>{this.onresult({results:[[{transcript:command}]]});this.onend()}} stop(){window.receive=null} };window.speechSynthesis.speak=u=>u.onend()"""
    )
    p.goto(os.getenv("PUNAR_TEST_URL", "http://127.0.0.1:8173"))

    def click(name):
        p.get_by_role("button", name=name, exact=True).first.click()

    def voice(text):
        p.locator("[data-session]").first.wait_for()
        if p.locator("[data-session][aria-pressed=false]").count():
            p.locator("[data-session][aria-pressed=false]").click()
        p.wait_for_function("()=>typeof window.receive==='function'")
        p.evaluate("x=>window.receive(x)", text)

    def shot(name):
        p.wait_for_timeout(250)
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        p.screenshot(path="screenshots/" + name + ".png")

    voice("Open community")
    p.locator("#market").wait_for()
    voice("go back")
    p.locator(".hero").wait_for()
    voice("सुई और धागा जोड़कर मेरी काट खोलो।")
    expect(p.locator(".status")).to_contain_text("Cart total after adding")
    voice("yes")
    expect(p.locator(".bill")).to_contain_text("₹178")
    click("Undo")
    expect(p.locator(".cartButton")).to_contain_text("(0)")
    voice("Open my cart")
    p.locator(".cartHead").wait_for()
    voice("Close the cart")
    p.locator(".hero").wait_for()
    voice("I want to learn hand embroidery")
    kit = p.locator(".kit").first
    kit.evaluate("e=>e.scrollIntoView()")
    shot("products")
    voice("Add everything I need")
    expect(p.locator(".status")).to_contain_text("Cart total after adding")
    voice("yes")
    expect(p.locator(".cartButton")).to_contain_text("(3)")
    voice("remove needles")
    expect(p.locator(".cartButton")).to_contain_text("(2)")
    voice("add two needles")
    expect(p.locator(".status")).to_contain_text("Cart total after adding")
    voice("yes")
    expect(p.locator(".cartButton")).to_contain_text("(4)")
    voice("show my cart")
    expect(p.locator(".bill")).to_contain_text("₹326")
    click("One less Needle")
    expect(p.locator(".bill")).to_contain_text("₹277")
    p.wait_for_timeout(400)
    p.reload()
    expect(p.locator(".bill")).to_contain_text("₹277")
    shot("cart")
    click("Review order · ₹277")
    click("Practise checkout · ₹277")
    p.locator("h2", has_text="Practice complete").wait_for()
    expect(p.locator(".cartButton")).to_contain_text("(0)")
    p.reload()
    p.get_by_text("Test orders").wait_for()
    click("My journey")
    kit.get_by_text("Add missing essentials", exact=False).click()
    p.locator(".cartButton").click()
    p.wait_for_timeout(300)

    # Mock the provider boundary, including cancellation, then a signed-response-shaped result.
    def test_store(r):
        res = r.fetch()
        data = res.json()
        data["mode"] = "test"
        r.fulfill(json=data)

    p.route("**/api/shop", test_store)
    p.route(
        "**/api/shop/order",
        lambda r: r.fulfill(
            json=dict(key="rzp_test_mock", amount=27700, id="order_mock")
        ),
    )
    p.route(
        "**/api/shop/verify",
        lambda r: r.fulfill(json=dict(status="verified", id="order_mock")),
    )
    p.route(
        "https://checkout.razorpay.com/v1/checkout.js",
        lambda r: r.fulfill(
            content_type="text/javascript",
            body="""window.Razorpay=class {constructor(o){this.o=o}open(){if(this.o.order_id!=='order_mock'||this.o.amount!==27700)throw Error(); if(!window.attempted){window.attempted=true;this.o.modal.ondismiss()}else this.o.handler({razorpay_order_id:'order_mock',razorpay_payment_id:'pay_mock',razorpay_signature:'mock'})}}""",
        ),
    )
    p.reload()
    click("Review order · ₹277")
    click("Pay with Razorpay · Test · ₹277")
    p.get_by_text("Checkout closed. Your cart is saved.").wait_for()
    expect(p.locator(".bill")).to_contain_text("₹277")
    click("Pay with Razorpay · Test · ₹277")
    p.locator("h2", has_text="Test payment verified").wait_for()
    browser.close()
    print("Cart, voice, persistence, practice and mocked Razorpay passed")
