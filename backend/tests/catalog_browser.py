"""Verify translated starter projects preserve the three kits and project identities."""

import os
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    b = pw.chromium.launch(channel=os.getenv("CHROME_CHANNEL", "chrome") or None)
    for n, expected in enumerate(
        [["cloth", "needle", "thread", "hoop"], ["pot", "soil"], ["paper", "pencil"]]
    ):
        p = b.new_page(viewport={"width": 360, "height": 800})
        p.goto(os.getenv("PUNAR_TEST_URL", "http://127.0.0.1:8173"))
        p.locator("article .pad > button").nth(n).click()
        p.locator(".kit").first.wait_for()
        options = p.locator("header select option").evaluate_all(
            "list=>list.map(o=>o.value)"
        )
        headings = set()
        for lang in options:
            p.locator("header select").select_option(lang)
            expect(p.locator("html")).to_have_attribute("lang", lang)
            items = (
                p.locator(".kit")
                .first.locator(".supply")
                .evaluate_all("rows=>rows.map(r=>r.dataset.product)")
            )
            assert items == expected, (lang, items)
            headings.add(p.locator("main h1").inner_text())
            expect(p.locator(".step")).to_have_count(3)
            assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"), (
                n,
                lang,
            )
        assert len(headings) >= 10, (n, headings)
        p.close()
    b.close()
    print("33 localized project and kit checks passed")
