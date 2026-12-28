import { wav } from "./audio";

// Browser echo cancellation handles the room. Reject delayed copies of
// playback as well, even if a device routes output straight to the mic.
function echo(input: Float32Array, output: Float32Array, position: number) {
  const last = Math.min(position + 1600, output.length - input.length);
  let power = 0;
  for (let i = 0; i < input.length; i += 16) power += input[i] ** 2;
  for (let start = Math.max(0, position - 9600); start <= last; start++) {
    let dot = 0,
      ref = 0;
    for (let i = 0; i < input.length; i += 16) {
      const y = output[start + i];
      dot += input[i] * y;
      ref += y * y;
    }
    if (dot * dot > 0.74 * power * ref) return true;
  }
  return false;
}

export function playAndListen(
  ctx: AudioContext,
  stream: MediaStream,
  audio: Promise<AudioBuffer>,
  cancelSpeech: () => void,
  speed: number,
  quietMs: number,
  phase: (s: "talking" | "listening") => void,
  done: (clip: Blob) => void,
  fail: () => void,
) {
  const speaker = ctx.createBufferSource();
  const volume = ctx.createGain();
  let reference: Float32Array = new Float32Array(0),
    disposed = false,
    start = 0,
    pending = true;
  speaker.playbackRate.value = speed;
  audio
    .then((buffer) => {
      if (disposed || started) return;
      speaker.buffer = buffer;
      const raw = buffer.getChannelData(0);
      reference =
        speed === 1 ? raw : new Float32Array(Math.floor(raw.length / speed));
      if (speed !== 1)
        for (let i = 0; i < reference.length; i++) {
          const k = i * speed,
            j = Math.floor(k);
          reference[i] = raw[j] + ((raw[j + 1] ?? raw[j]) - raw[j]) * (k - j);
        }
      pending = false;
      // Allow a short window for someone who is still speaking.
      start = ctx.currentTime + 0.12;
      speaker.start(start);
      phase("talking");
    })
    .catch(() => {
      if (!disposed && !started) fail();
    });
  const mic = ctx.createMediaStreamSource(stream);
  const processor = ctx.createScriptProcessor(1024, 1, 1);
  const track = stream.getAudioTracks()[0];
  const frames: Float32Array[] = [];
  let playing = true,
    started = false,
    loud = 0,
    quiet = 0;
  let timer: number;
  function listen() {
    if (!playing) return;
    playing = false;
    phase("listening");
    if (!started) timer = window.setTimeout(() => done(new Blob()), quietMs);
  }
  speaker.onended = listen;
  track.onended = fail;
  let floor = 0.0015;
  processor.onaudioprocess = (event) => {
    const data = event.inputBuffer.getChannelData(0);
    const position = Math.round((ctx.currentTime - start) * 16000);
    let energy = 0;
    for (const sample of data) energy += sample * sample;
    const rms = Math.sqrt(energy / data.length);
    const threshold = Math.max(
      started ? 0.004 : playing && !pending ? 0.008 : 0.006,
      floor * 2.8,
    );
    const candidate = rms > threshold;
    const voiced =
      candidate &&
      (pending ||
        position < 0 ||
        position > reference.length + 9600 ||
        !echo(data, reference, position));
    if (!started && !candidate) floor += 0.04 * (Math.min(0.006, rms) - floor);
    // Duck on the first likely syllable. A lone click recovers automatically.
    if (playing)
      volume.gain.setTargetAtTime(voiced ? 0.1 : 1, ctx.currentTime, 0.012);
    // Keep 384 ms so detection never cuts off the first syllable.
    frames.push(data.slice());
    if (!started) {
      if (frames.length > 6) frames.shift();
      loud = voiced ? loud + 1 : Math.max(0, loud - 1);
      if (loud < 2) return;
      started = true;
      clearTimeout(timer);
      if (playing) {
        if (pending) cancelSpeech();
        else speaker.stop();
        listen();
      }
    }
    quiet = voiced ? 0 : quiet + 1;
    if (quiet >= 21 || frames.length >= 468) {
      const bytes = new ArrayBuffer(44 + frames.length * 2048);
      const view = new DataView(bytes);
      let n = 0;
      for (const frame of frames)
        for (const x of frame)
          view.setInt16(
            44 + 2 * n++,
            Math.min(1, Math.max(-1, x)) * 32767,
            true,
          );
      done(wav(bytes, n));
    }
  };
  mic.connect(processor);
  processor.connect(ctx.destination);
  speaker.connect(volume).connect(ctx.destination);
  track.enabled = true;

  return () => {
    disposed = true;
    cancelSpeech();
    clearTimeout(timer);
    track.enabled = false;
    track.onended = null;
    processor.onaudioprocess = null;
    speaker.onended = null;
    if (!pending) speaker.stop();
    volume.disconnect();
    speaker.disconnect();
    processor.disconnect();
    mic.disconnect();
  };
}
