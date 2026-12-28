"""Check public practice mode from two isolated visitors, without sending voice."""

import os

from playwright.sync_api import expect, sync_playwright

url = os.environ.get("PUNAR_TEST_URL", "http://127.0.0.1:8208/punar/")
with sync_playwright() as pw:
    b = pw.chromium.launch(channel="chrome")
    p = b.new_page(viewport={"width": 360, "height": 810})
    p.set_default_timeout(10000)
    requests = []
    p.on("request", lambda req: requests.append(req.url))
    p.on("pageerror", lambda e: print("Error", e))
    p.goto(url)
    p.locator(".hero").wait_for()
    assert p.locator("header select option").count() == 11
    p.locator("article .pad > button").first.click()
    p.locator(".guidedLesson").get_by_role("button", name="Listen", exact=True).click()
    p.wait_for_function("()=>document.querySelector('audio')?.currentTime>0.1")
    p.locator(".kit select").nth(1).select_option("own")
    p.locator(".kit .wide").first.click()
    expect(p.locator(".cartButton")).to_contain_text("(2)")
    p.locator(".cartButton").click()
    expect(p.locator(".bill")).to_contain_text("228")
    p.reload()
    expect(p.locator(".bill")).to_contain_text("228")
    p.locator(".reviewButton").click()
    p.get_by_role("button", name="Practise checkout", exact=False).first.click()
    expect(p.locator("main")).to_contain_text("Practice complete")
    p.locator("nav button").nth(1).click()
    p.locator("header select").select_option("hi")
    p.locator(".guidedLesson").get_by_role("button", name="सुनें").first.click()
    p.wait_for_function(
        "()=>document.querySelector('audio')?.currentSrc.includes('bulbul/hi/')&&document.querySelector('audio').currentTime>0.1"
    )
    p.locator("[data-done]").click()
    p.reload()
    expect(p.locator(".instruction")).to_contain_text("पाँच")
    q = b.new_page()
    q.goto(url)
    expect(q.locator(".cartButton")).to_contain_text("(0)")
    expect(q.locator("header select")).to_have_value("en")
    assert not any("/api/" in u or "/health" in u for u in requests), requests
    assert all(u.startswith(url) for u in requests), requests
    print(
        "Practice test passed. Audio in English and Hindi, cart, checkout, persistence, isolation, no API requests.",
        flush=True,
    )
    b.close()
