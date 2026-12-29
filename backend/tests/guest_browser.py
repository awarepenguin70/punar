"""Exercise optional sign-in, guest entry and the swipeable lesson picker."""

import os

from playwright.sync_api import expect, sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel=os.getenv("CHROME_CHANNEL", "chrome") or None)
    p = browser.new_page(viewport={"width": 320, "height": 810})
    p.set_default_timeout(6000)
    p.route("**/health", lambda r: r.fulfill(json={"voice": True, "interview": True}))
    p.route(
        "**/api/account",
        lambda r: r.fulfill(json={"signedIn": False, "clientId": None}),
    )
    p.goto(os.getenv("PUNAR_TEST_URL", "http://127.0.0.1:8173"))
    p.locator(".accountButton").click()
    p.get_by_text("Continue as guest", exact=True).click()
    expect(p.locator(".accountButton")).to_have_text("Guest")
    assert not p.locator('a[href*="demo.mp4"]').count()
    rail = p.locator(".passionRail")
    expect(rail.locator("article")).to_have_count(9)
    for lang in p.locator("header select option").evaluate_all(
        "ops=>ops.map(o=>o.value)"
    ):
        p.locator("header select").select_option(lang)
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"), lang
        assert rail.evaluate("e=>e.scrollWidth>e.clientWidth")
        assert len(set(rail.locator("h3").all_text_contents())) == 9, lang
    p.locator("header select").select_option("en")
    p.locator(".railNav button").last.click()
    p.wait_for_function("()=>document.querySelector('.passionRail').scrollLeft>150")
    rail.locator("article").last.locator("button").click()
    expect(p.locator(".intake")).to_contain_text("Painting")
    print("Guest, mobile layout, scroll and ninth passion passed")
    browser.close()
