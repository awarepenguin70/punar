export async function record(onStop: (clip: Blob) => void) {
  const ctx = new AudioContext({ sampleRate: 16000 });
  try {
    await ctx.resume();
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const source = ctx.createMediaStreamSource(stream);
    const node = ctx.createScriptProcessor(4096, 1, 1);
    const buf = new ArrayBuffer(44 + 480000 * 2),
      v = new DataView(buf);
    let n = 0,
      finished = false;
    function stop() {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      stream.getTracks().forEach((t) => t.stop());
      source.disconnect();
      node.disconnect();
      ctx.close();
      const word = (i: number, value: number) => v.setUint32(i, value, true);
      [..."RIFF    WAVEfmt "].forEach((c, i) => v.setUint8(i, c.charCodeAt(0)));
      word(4, 36 + 2 * n);
      word(16, 16);
      word(20, 65537);
      word(24, 16000);
      word(28, 32000);
      word(32, 1048578);
      word(36, 0x61746164);
      word(40, 2 * n);
      onStop(new Blob([buf.slice(0, 44 + n * 2)], { type: "audio/wav" }));
    }
    const timer = setTimeout(stop, 30000);
    node.onaudioprocess = (e) => {
      for (const x of e.inputBuffer.getChannelData(0)) {
        if (n === 480000) return stop();
        v.setInt16(44 + 2 * n++, Math.min(1, Math.max(-1, x)) * 32767, true);
      }
    };
    source.connect(node);
    node.connect(ctx.destination);
    return stop;
  } catch (e) {
    ctx.close();
    throw e;
  }
}
