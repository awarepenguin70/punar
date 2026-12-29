"""Exercise delayed speaker echo and goal delegation without provider calls."""

import os

from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel=os.getenv("CHROME_CHANNEL", "chrome") or None)
    page = browser.new_page()
    page.set_default_timeout(5000)
    page.route("**/health", lambda r: r.fulfill(json={"voice": True, "realtime": True}))
    page.add_init_script("""
    navigator.mediaDevices.getUserMedia = async () => {
      window.ctx = new AudioContext();
      return ctx.createMediaStreamDestination().stream;
    };
    window.replies = [];
    window.WebSocket = class {
      readyState=1;
      bufferedAmount=0;
      constructor(url) {
        this.input = url.searchParams.get("kind")==="stt";
        if(this.input) window.input = this;
        setTimeout(()=>{
          this.onopen?.();
          if(this.input) this.emit({event:"session.begin"});
        }, 10);
      }
      emit(msg) { this.onmessage({data:JSON.stringify(msg)}); }
      send(text) {
        if(this.input) return;
        replies.push(text);
        this.onmessage({data:btoa("a".repeat(3200))});
        this.close();
      }
      close(){this.onclose?.({code:1000});}
    };
    """)
    calls = []
    fail_plan = False

    def assistant(route):
        data = route.request.post_data_json
        calls.append(data)
        if fail_plan and data["task"] == "plan":
            route.fulfill(status=502, json={"error": "unavailable"})
            return
        if data["task"] == "plan":
            route.fulfill(
                json={
                    "project": "Running stitch",
                    "reply": "Start here.",
                    "business": "Sample",
                    "packaging": "Paper",
                    "supplies": [
                        {
                            "name": n,
                            "quantity": "1",
                            "purpose": "Practice",
                            "optional": False,
                        }
                        for n in ["Cloth", "Needle", "Thread", "Ribbon"]
                    ],
                    "steps": [
                        {
                            "title": x,
                            "instruction": x,
                            "minutes": 5,
                            "supply_ids": [0, 1, 2, 3],
                            "needs": "Thread",
                            "query": x,
                        }
                        for x in ["Thread the needle", "Make a stitch", "Tie a knot"]
                    ],
                }
            )
            return
        route.fulfill(
            json={
                "passion": "",
                "kind": "",
                "constraints": "",
                "experience": "",
                "intent": "learn",
                "reply": "",
            }
        )

    page.route("**/api/assistant/message", assistant)
    page.goto(os.getenv("PUNAR_TEST_URL", "http://127.0.0.1:8173"))
    page.locator("[data-session]").first.click()
    listening = page.locator("[data-phase=listening]").first
    listening.wait_for()

    def say(idx, text, reply=True):
        count = page.evaluate("replies.length")
        page.evaluate(
            "([idx,text])=>input.emit({event:'transcript.final',idx,text})", [idx, text]
        )
        if not reply:
            page.wait_for_timeout(550)
            assert page.evaluate("replies.length") == count
            return
        page.wait_for_function("n=>replies.length>n", arg=count)
        listening.wait_for()
        return page.evaluate("replies.at(-1)")

    assert "What kind" in say(0, "I want to learn hand embroidery.")
    assert "tried" in say(1, "I'm fine with anything, just whatever works.")
    prompt = say(2, "It's my first time.")
    assert "running stitch" in prompt and "whatever works" not in prompt
    page.wait_for_timeout(500)
    say(3, prompt.lower().replace("’", "'"), False)
    assert not calls
    assert "Say ‘start’" in say(4, "Hmm.")
    assert len(calls) == 1
    say(5, "Whatever works.", False)
    assert "Say ‘start’" in say(6, "repeat")
    assert "Thread the needle" in say(7, "Yeah, let's start.")
    page.locator(".guidedLesson").wait_for()
    assert [x["task"] for x in calls] == ["welcome", "plan"]
    assert "running stitch" in calls[-1]["question"]
    materials = say(8, "What materials do I need to buy?")
    assert (
        "Cloth, Needle, and Thread" in materials
        and "Ribbon" in materials
        and "₹" not in materials
    )
    say(9, materials, False)
    assert "Cloth and Thread" in say(10, "I already have a needle.")
    assert "marked that as yours" in say(11, "I already have ribbon.")
    remaining = say(12, "What else do I need?")
    assert (
        "Needle" not in remaining and "Ribbon" not in remaining and "₹" not in remaining
    )
    say(13, "What else do I need?", False)
    assert say(14, "Repeat.") == remaining
    assert "Thread the needle" in say(15, "Resume my lesson.")
    fail_plan = True
    for passion, goal in [
        ("rangoli", "floor"),
        ("gardening", "mint"),
        ("balcony gardening", "mint"),
        ("crochet", "chain"),
        ("knitting", "square"),
        ("sewing", "button"),
        ("pottery", "pinch pot"),
        ("painting", "leaf"),
        ("embroidery", "stitch"),
        ("hand embroidery", "stitch"),
    ]:
        page.context.clear_cookies()
        page.reload()
        page.locator("[data-session]").first.click()
        listening.wait_for()
        calls.clear()
        assert "What kind" in say(0, "I want to learn " + passion)
        assert "tried" in say(1, "I don't know, you choose.")
        confirmation = say(2, "I'm not sure")
        assert goal in confirmation and "basics" in confirmation, (
            passion,
            confirmation,
        )
        say(3, confirmation, False)
        assert "Say ‘start’" in say(4, "Can you choose for me?")
        say(5, "Yes please.")
        page.locator(".guidedLesson").wait_for()
        assert [x["task"] for x in calls] == ["plan"]
        assert len(set(page.evaluate("replies"))) == len(page.evaluate("replies"))
        print(passion, "passed")
    fail_plan = False
    for language, topic, request, unsure, delegate, start, materials, owned, repeat in [
        (
            "kn",
            "ತೋಟಗಾರಿಕೆ",
            "ನನಗೆ ತೋಟಗಾರಿಕೆ ಕಲಿಯಬೇಕು.",
            "ನನಗೆ ಗೊತ್ತಿಲ್ಲ.",
            "ನೀವೇ ಆಯ್ಕೆ ಮಾಡಿ.",
            "ಹೌದು.",
            "ನನಗೆ ಏನು ಬೇಕು?",
            "ನನ್ನ ಬಳಿ Ribbon ಇದೆ.",
            "ಮತ್ತೆ.",
        ),
        (
            "hi",
            "रंगोली",
            "मुझे रंगोली सीखना है।",
            "मुझे नहीं पता।",
            "आप ही बताइए।",
            "हाँ, शुरू करो।",
            "मुझे क्या सामान चाहिए?",
            "मेरे पास Ribbon है।",
            "फिर से।",
        ),
    ]:
        page.context.clear_cookies()
        page.reload()
        page.locator("header select").first.select_option(language)
        page.locator("[data-session]").first.click()
        listening.wait_for()
        calls.clear()
        assert topic in say(0, request)
        say(1, unsure)
        assert topic in say(2, delegate)
        say(3, start)
        assert "Ribbon" in say(4, materials)
        say(5, owned)
        remaining = say(6, materials)
        assert "Ribbon" not in remaining and "Cloth" in remaining
        assert say(7, repeat) == remaining
        unknown = "मेरे पास चोरी है।" if language == "hi" else "ನನ್ನ ಬಳಿ ವಸ್ತು ಇದೆ."
        assert "1. Cloth" in say(8, unknown)
        say(9, "1")
        assert "Cloth" not in say(10, materials)
        assert [x["task"] for x in calls] == ["plan"]
        print(language, "passed")
    browser.close()
    print(
        "Delegated choice, delayed echo, clarification and single plan request passed"
    )
