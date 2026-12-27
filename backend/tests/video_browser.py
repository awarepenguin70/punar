"""Voice commands control the embedded player without sending any audio or opening a tab."""

import os

from playwright.sync_api import expect, sync_playwright

with sync_playwright() as pw:
    b = pw.chromium.launch(channel=os.getenv("CHROME_CHANNEL", "chrome") or None)
    p = b.new_page(viewport={"width": 390, "height": 844})
    p.set_default_timeout(5500)
    p.add_init_script("""window.starts=0;window.prompts=[];window.overlap=false;
 window.speechSynthesis.speak=u=>{window.saying=true;window.rate=u.rate;window.prompts.push(u.text);setTimeout(()=>{window.saying=false;u.onend?.()},100)};
 window.SpeechRecognition=class {
 start(){window.starts++;if(window.saying)window.overlap=true;window.answer=x=>{this.onresult({results:[[{transcript:x}]]});this.onend()}}
 stop(){window.answer=null}
 }""")
    p.route(
        "https://www.youtube.com/iframe_api",
        lambda r: r.fulfill(
            content_type="application/javascript",
            body="""
      window.events=[]
      window.YT={Player:class {
        constructor(el,{videoId,events}){
          window.events.push(videoId)
          this.frame=document.createElement('iframe')
          el.replaceWith(this.frame)
          this.handlers=events
          setTimeout(()=>events.onReady({target:this}),20)
        }
        getIframe(){return this.frame}
        mute(){events.push("mute")}
        playVideo(){events.push("play")}
        pauseVideo(){events.push("pause")}
        seekTo(t){events.push("seek"+t)}
        getAvailablePlaybackRates(){return [0.5,1]}
        setPlaybackRate(n){events.push(n);this.handlers.onPlaybackRateChange({data:n})}
        destroy(){events.push('destroy')}
      }}
      onYouTubeIframeAPIReady()
    """,
        ),
    )
    p.goto(os.getenv("PUNAR_TEST_URL", "http://127.0.0.1:8173"))

    def ready():
        p.wait_for_function("()=>typeof window.answer==='function'")

    def reply(text):
        ready()
        p.evaluate("text=>window.answer(text)", text)

    start = p.locator("[data-session][aria-pressed=false]")
    start.click()

    def say(text, expected):
        reply(text)
        ready()
        heard = p.evaluate("window.prompts.at(-1)")
        assert expected in heard, (text, expected, heard)

    say("Show me how to thread a needle", "muted")
    p.locator(".movie iframe").wait_for()
    assert p.evaluate("events[0]") == "5-T7jvqQ6Mw"
    say("pause", "Paused")
    say("replay", "Replay")
    say("slow it down", "Half speed")
    say("normal speed", "Regular")
    say("pause video", "Paused")
    say("resume", "muted")
    assert p.evaluate("events.filter(x=>x!=='mute').slice(1)") == [
        "play",
        "pause",
        "seek0",
        "play",
        0.5,
        "play",
        1,
        "play",
        "pause",
        "play",
    ]
    say("done", "five equal stitches")
    assert p.evaluate("events.at(-1)") == "destroy"
    say("show me how", "muted")
    assert p.evaluate("events.includes('3_v4IWCfE7w')")
    say("close video", "closed")
    reply("stop")
    start.wait_for()
    assert len(p.context.pages) == 1
    p.route("https://www.youtube.com/iframe_api", lambda r: r.abort())
    p.reload()
    p.locator(".guidedLesson .demoVideo button").first.click()
    expect(p.locator(".demoVideo").first).to_contain_text("Video unavailable")
    expect(p.locator(".instruction")).to_be_visible()
    b.close()
    print("In-lesson video commands, teardown and offline fallback passed")
