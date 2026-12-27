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
  audio: AudioBuffer,
  speed: number,
  quietMs: number,
  phase: (s: "talking" | "listening") => void,
  done: (clip: Blob) => void,
  fail: () => void,
) {
  const speaker = ctx.createBufferSource();
  speaker.buffer = audio;
  speaker.playbackRate.value = speed;
  // Echo comparison runs on the same timeline as the rate-adjusted output.
  const original = audio.getChannelData(0);
  const reference =
    speed === 1
      ? original
      : new Float32Array(Math.floor(original.length / speed));
  if (speed !== 1)
    for (let i = 0; i < reference.length; i++) {
      const k = i * speed,
        j = Math.floor(k);
      reference[i] =
        original[j] +
        ((original[j + 1] ?? original[j]) - original[j]) * (k - j);
    }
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
  const start = ctx.currentTime;
  processor.onaudioprocess = (event) => {
    const data = event.inputBuffer.getChannelData(0);
    const position = Math.round((ctx.currentTime - start) * 16000);
    let energy = 0;
    for (const sample of data) energy += sample * sample;
    const voiced =
      energy / data.length > (playing ? 0.018 : 0.01) ** 2 &&
      (started || !echo(data, reference, position));
    // Keep 384 ms so detection never cuts off the first syllable.
    frames.push(data.slice());
    if (!started) {
      if (frames.length > 6) frames.shift();
      loud = voiced ? loud + 1 : Math.max(0, loud - 1);
      if (loud < 3) return;
      started = true;
      clearTimeout(timer);
      if (playing) {
        speaker.stop();
        listen();
      }
    }
    quiet = voiced ? 0 : quiet + 1;
    if (quiet >= 17 || frames.length >= 468) {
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
  speaker.connect(ctx.destination);
  track.enabled = true;
  speaker.start();
  phase("talking");
  return () => {
    clearTimeout(timer);
    track.enabled = false;
    track.onended = null;
    processor.onaudioprocess = null;
    speaker.onended = null;
    speaker.stop();
    speaker.disconnect();
    processor.disconnect();
    mic.disconnect();
  };
}
