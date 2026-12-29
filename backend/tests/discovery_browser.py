"""Check live dictation, the purpose page and money help without making paid calls."""

import os
from playwright.sync_api import expect, sync_playwright

with sync_playwright() as pw:
    b = pw.chromium.launch(channel=os.getenv("CHROME_CHANNEL", "chrome") or None)
    p = b.new_page(viewport={"width": 360, "height": 820})
    p.set_default_timeout(6000)
    p.route("**/health", lambda r: r.fulfill(json={"voice": True, "realtime": True}))
    p.add_init_script("""
    navigator.mediaDevices.getUserMedia=async()=>{
      window.ctx=new AudioContext();
      window.feed=ctx.createMediaStreamDestination();
      return feed.stream;
    };
    window.WebSocket=class{
      readyState=1;
      bufferedAmount=0;
      constructor(url){
        if(url.searchParams.get('dictation')!=='1') throw Error('not dictation');
        window.stt=this;
        setTimeout(()=>this.emit('session.begin'),10);
      }
      emit(event,text){this.onmessage({data:JSON.stringify({event,text,idx:0})})}
      send(){}
      close(){this.readyState=3}
    };
    """)
    p.goto(os.getenv("PUNAR_TEST_URL", "http://127.0.0.1:8173"))
    for lang in p.locator("header select option").evaluate_all(
        "xs=>xs.map(x=>x.value)"
    ):
        p.locator("header select").select_option(lang)
        p.locator("#purposeLink").click()
        expect(p.locator(".story")).to_contain_text("Rahul Prasad")
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        p.locator(".story button").first.click()
        p.locator("nav button").last.click()
        expect(p.locator(".moneyBasics p")).to_have_count(3)
        assert p.locator('.moneyBasics a, a[href*="npci"]').count() == 0
        p.locator("nav button").first.click()
    p.locator("header select").select_option("en")
    p.get_by_text("Find a hobby", exact=True).first.click()
    p.locator("section:has(#answer) button").filter(has_text="Talk to punar").click()
    p.get_by_text("Recording · Stop").wait_for()
    box = p.locator("#answer")
    for partial in ["मुझे", "मुझे रंगोली"]:
        p.evaluate("x=>stt.emit('transcript.partial',x)", partial)
        expect(box).to_have_value(partial)
    p.evaluate("stt.emit('transcript.final','मुझे रंगोली सीखनी है।')")
    expect(box).to_have_value("मुझे रंगोली सीखनी है।")
    expect(box).to_be_editable()
    assert p.evaluate("feed.stream.getAudioTracks()[0].readyState==='ended'")
    box.fill("I don't know")
    p.get_by_text("Next", exact=True).first.click()
    expect(p.locator(".intake")).to_contain_text("flower rangoli")
    b.close()
    print("Purpose, money help, partial Hindi, mic cleanup and open discovery passed")
