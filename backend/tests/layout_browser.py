"""Check responsive layouts in all supported languages using a fresh test session."""

import os

from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    b = pw.chromium.launch(channel=os.getenv("CHROME_CHANNEL", "chrome") or None)
    p = b.new_page(viewport={"width": 1200, "height": 630})
    p.set_default_timeout(4500)
    p.goto(os.getenv("PUNAR_TEST_URL", "http://127.0.0.1:8173"))
    p.locator(".hero").wait_for()
    p.keyboard.press("Tab")
    assert p.evaluate("getComputedStyle(document.activeElement).outlineStyle!='none'")
    preview = p.locator("meta[property='og:image']").get_attribute("content")
    assert p.request.get(p.url.rstrip("/") + preview).ok
    p.locator("article").first.wait_for()

    languages = p.locator("header select option").evaluate_all(
        "list=>list.map(o=>o.value)"
    )
    assert len(languages) == 11

    overflow = []

    def check(where):
        for size in ["2", "1", "0"]:
            p.locator(".access").evaluate("(el)=>el.open=true")
            p.locator(".access select").first.select_option(size)
            p.locator(".access").evaluate("(el)=>el.open=false")
            measure(where, size)

    def measure(where, size):
        for w in (
            [320, 360, 390, 430, 768, 800, 1024, 1280]
            if size == "0"
            else [320, 390, 800]
        ):
            p.set_viewport_size({"width": w, "height": 812})
            errors = p.evaluate(
                """()=>[...(document.documentElement.scrollWidth>innerWidth?['page']:[]),...Array.from(document.querySelectorAll('button,.navVoice')).filter(x=>x.clientWidth&&(x.scrollWidth>x.clientWidth+1||x.getBoundingClientRect().right>innerWidth+1||x.getBoundingClientRect().left< -1)).map(x=>x.innerText+' '+(x.scrollWidth-x.clientWidth))]"""
            )
            if errors:
                overflow.append((lang, where, w, size, errors))

    for lang in languages:
        p.locator("header select").select_option(lang)
        check("home")

    p.locator("header select").select_option("en")
    p.locator("article .pad > button").first.click()
    p.locator(".kit").first.wait_for()
    for lang in languages:
        p.locator("header select").select_option(lang)
        check("lesson")
    p.locator("header select").select_option("en")
    p.locator(".kit .wide").first.click()
    p.locator(".cartButton").click()
    p.locator(".basket").wait_for()
    for where in ["cart", "checkout", "earn", "community"]:
        if where == "checkout":
            p.locator(".reviewButton").click()
        if where == "earn":
            p.locator("nav button").last.click()
        if where == "community":
            p.locator("nav button").nth(2).click()
        for lang in languages:
            p.locator("header select").select_option(lang)
            check(where)
    assert not overflow, overflow
    print("Responsive layouts passed")
    b.close()
