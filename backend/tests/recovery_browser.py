"""A blocked microphone must leave a usable, open-ended interview."""

import os

from playwright.sync_api import expect, sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel=os.getenv("CHROME_CHANNEL", "chrome") or None)
    page = browser.new_page(viewport={"width": 360, "height": 800})
    page.add_init_script("""navigator.mediaDevices.getUserMedia = async () => {
        throw new DOMException('Denied', 'NotAllowedError')
    }""")
    page.route(
        "**/health", lambda route: route.fulfill(json={"voice": True, "realtime": True})
    )
    page.goto(os.getenv("PUNAR_TEST_URL", "http://127.0.0.1:8173"))
    page.locator("[data-session]").first.click()
    expect(page.get_by_text("Allow microphone access", exact=False)).to_be_visible()
    entry = page.locator(".navEntry input")
    entry.fill("I want to learn rangoli")
    entry.press("Enter")
    intake = page.locator(".intake")
    expect(intake).to_contain_text("What kind")
    expect(intake).not_to_contain_text("card")
    expect(page.locator(".guidedLesson")).to_have_count(0)
    page.reload()
    page.get_by_text("Explore this passion").last.click()
    expect(intake).to_contain_text("What kind")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.unroute("**/health")
    page.route("**/health", lambda route: route.abort())
    page.reload()
    expect(page.get_by_text("Live voice is unavailable", exact=False)).to_be_visible()
    browser.close()
    print("Microphone denial, typing, passion cards and offline notice passed")
