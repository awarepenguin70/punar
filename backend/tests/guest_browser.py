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
    p.locator(".arrival").wait_for()
    for lang in p.locator(".arrival select option").evaluate_all(
        "ops=>ops.map(o=>o.value)"
    ):
        p.locator(".arrival select").select_option(lang)
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"), lang
    p.locator(".arrival select").select_option("en")
    p.locator("#purposeLink").click()
    p.locator(".story button").first.click()
    expect(p.locator(".arrival h1")).to_contain_text("begin again")

    p.get_by_text("Continue as guest", exact=True).click()
    expect(p.locator(".accountButton")).to_have_text("Guest")
    p.reload()
    expect(p.locator(".accountButton")).to_have_text("Guest")
    # A returning member bypasses the welcome screen. Logout clears guest entry.
    p.route("**/api/account", lambda r: r.fulfill(json={"signedIn": True}))
    p.reload()
    expect(p.locator(".accountButton")).to_have_text("Google")
    p.locator(".accountButton").click()
    p.unroute("**/api/account")
    p.route("**/api/account", lambda r: r.fulfill(json={"signedIn": False}))
    p.route("**/api/account/logout", lambda r: r.fulfill(json={"ok": True}))
    p.locator(".accountModal button").first.click()
    p.locator(".arrival").wait_for()
    p.get_by_text("Continue as guest", exact=True).click()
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
