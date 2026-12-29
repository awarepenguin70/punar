"""Interrupt playback through a synthetic microphone. No provider or hardware needed."""

import io
import math
import os
import struct
import wave

from playwright.sync_api import expect, sync_playwright

audio = io.BytesIO()
with wave.open(audio, "wb") as wav:
    wav.setparams((1, 2, 16000, 0, "NONE", ""))
    wav.writeframes(
        b"".join(
            struct.pack("<h", int(9000 * math.sin(i * math.pi / 40)))
            for i in range(96000)
        )
    )

answers = iter(
    ["Teach me embroidery", "yes", "yes", "yes", "I already have a needle", "stop"]
)


def respond(route):
    with wave.open(io.BytesIO(route.request.post_data_buffer), "rb") as clip:
        assert 1.4 < clip.getnframes() / 16000 < 2.4
    route.fulfill(json={"text": next(answers)})


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel=os.getenv("CHROME_CHANNEL", "chrome") or None)
    p = browser.new_page(viewport={"width": 390, "height": 844})
    p.set_default_timeout(6500)
    p.route("**/health", lambda r: r.fulfill(json={"voice": True}))
    p.route(
        "**/api/voice/synthesize",
        lambda r: r.fulfill(body=audio.getvalue(), content_type="audio/wav"),
    )
    p.route("**/api/voice/transcribe*", respond)
    p.add_init_script("""window.calls=0;
    // The UI enters "talking" when playback is scheduled, 120 ms before audio.
    // Inject echo only once the speaker has actually begun on its audio clock.
    const play = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(when,...args){
      window.playing=()=>this.context.currentTime>when+0.1;
      return play.call(this,when,...args);
    };
    navigator.mediaDevices.getUserMedia=async()=>{
      window.calls++;
      const ctx=new AudioContext();
      await ctx.resume();
      const feed=ctx.createMediaStreamDestination();
      window.track=feed.stream.getAudioTracks()[0];
      window.tone=(frequency,level=1)=>{
        const osc=ctx.createOscillator();
        osc.frequency.value=frequency;
        const gain=ctx.createGain();gain.gain.value=level;osc.connect(gain).connect(feed);
        osc.start();osc.stop(ctx.currentTime+.55)
      };
      return feed.stream
    }""")
    p.goto(os.getenv("PUNAR_TEST_URL", "http://127.0.0.1:8173"))
    p.locator("[data-session][aria-pressed=false]").click()
    talking = p.locator("[data-phase=talking]")
    for i in range(6):
        talking.wait_for()
        if i == 0:
            p.wait_for_function("()=>window.playing?.()")
            p.evaluate("tone(200)")
            p.wait_for_timeout(850)
            assert talking.is_visible()
        if i == 4:
            expect(p.locator(".cartButton")).to_contain_text("(3)")
        if i == 5:
            expect(p.locator(".cartButton")).to_contain_text("(2)")
            expect(p.locator(".status")).to_contain_text("Already in your cart")
        p.evaluate("tone(347,0.017)")
        p.locator("[data-phase=listening]").wait_for(timeout=800)
        p.locator("[data-phase=listening]").wait_for(state="detached")
    p.locator("[data-session][aria-pressed=false]").wait_for()
    assert p.evaluate("calls===1 && track.readyState==='ended'")
    # Speech during synthesis must cancel the pending reply.
    p.unroute("**/api/voice/synthesize")
    p.unroute("**/api/voice/transcribe*")
    pending = []
    p.route("**/api/voice/synthesize", lambda r: pending.append(r))
    p.route("**/api/voice/transcribe*", lambda r: r.fulfill(json={"text": "stop"}))
    with p.expect_request("**/api/voice/synthesize"):
        p.locator("[data-session][aria-pressed=false]").click()
    p.evaluate("tone(347,0.017)")
    p.locator("[data-phase=listening]").wait_for(timeout=850)
    p.locator("[data-session][aria-pressed=false]").wait_for()
    assert pending and p.evaluate("track.readyState==='ended'")
    browser.close()
    print("Interruption, echo, cart and stop passed")
