"""Run against a local keyless server with a disposable browser context."""

from playwright.sync_api import sync_playwright
import os

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel=os.getenv("CHROME_CHANNEL", "chrome") or None)
    page = browser.new_page(viewport={"width": 1280, "height": 900})
    page.set_default_timeout(4000)
    page.on("pageerror", lambda e: print(e))
    page.on("response", lambda r: print(r.status, r.url) if r.status >= 400 else None)
    page.goto(os.getenv("PUNAR_TEST_URL", "http://127.0.0.1:8173"))

    def click(label):
        page.get_by_role("button", name=label, exact=True).first.click()

    def shot(name):
        page.wait_for_timeout(300)
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        page.screenshot(path="screenshots/" + name + ".png")

    page.locator("article").first.wait_for()
    shot("home")
    page.set_viewport_size({"width": 390, "height": 844})
    for lang in ["kn", "ta", "hi"]:
        page.locator("header select").select_option(lang)
        page.wait_for_function("l=>document.documentElement.lang===l", arg=lang)
        shot(lang)
    click("लिखकर बताएं")
    page.locator("textarea").fill("मुझे कढ़ाई पसंद है")
    click("आगे")
    page.locator("textarea").fill("20 मिनट रोज़, ₹300")
    click("सुझाव देखें")
    click("शुरू करें")
    click("सहेजें")
    page.locator("[type=checkbox]").first.check()
    click("सामग्री")
    page.locator("main select").first.select_option("bought")
    shot("materials")
    page.reload()
    page.locator("main select").first.wait_for()
    assert page.locator("main select").first.input_value() == "bought"
    click("मेरी यात्रा")
    assert page.locator("[type=checkbox]").first.is_checked()
    page.get_by_text("सहेजे पाठ").wait_for()
    shot("journey")
    click("बनाएं")
    click("कमाएं")
    page.locator("header select").select_option("en")
    page.get_by_text("₹350 − ₹270 = ₹80", exact=False).wait_for()
    click("Write a description")
    assert page.locator("textarea").input_value()
    for k, v in [("sale", "350"), ("expense", "170")]:
        page.locator("form select").select_option(k)
        page.locator("[name=amount]").fill(v)
        click("Save")
    page.get_by_text("₹350 − ₹170 = ₹180", exact=False).wait_for()
    shot("earn")
    click("Community")
    click("Home")
    page.on("dialog", lambda d: d.accept())
    click("Delete all my data")
    page.get_by_text("What would you love to try?").wait_for()
    print("Passed")
    browser.close()
