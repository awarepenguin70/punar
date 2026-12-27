export function wav(buf: ArrayBuffer, n: number) {
  const v = new DataView(buf);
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
  return new Blob([buf.slice(0, 44 + n * 2)], { type: "audio/wav" });
}
export async function record(
  onStop: (clip: Blob) => void,
  auto = false,
  shared?: MediaStream,
) {
  const ctx = new AudioContext({ sampleRate: 16000 });
  try {
    await ctx.resume();
    const stream =
      shared ?? (await navigator.mediaDevices.getUserMedia({ audio: true }));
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
      if (!shared) stream.getTracks().forEach((t) => t.stop());
      source.disconnect();
      node.disconnect();
      ctx.close();
      if (shared && voiced < 2) {
        onStop(new Blob());
        return;
      }
      onStop(wav(buf, n));
    }
    const timer = setTimeout(stop, 30000);
    let voiced = 0,
      quiet = 0;
    node.onaudioprocess = (e) => {
      const samples = e.inputBuffer.getChannelData(0);
      let energy = 0;
      for (const v of samples) energy += v * v;
      if (Math.sqrt(energy / samples.length) > 0.013) {
        voiced++;
        quiet = 0;
      } else quiet++;
      if (auto && ((voiced >= 2 && quiet >= 5) || (voiced < 2 && n > 240000)))
        return stop();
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
