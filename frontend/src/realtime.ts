import type { Options, Phase } from "./conversation";
import { localCommand } from "./i18n";
const metric = (event: string, ms = 0) =>
  console.info(JSON.stringify({ event, ms: Math.round(ms) }));
export async function converse(
  ctx: AudioContext,
  stream: MediaStream,
  signal: AbortSignal,
  current: () => Options,
  phase: (s: Phase) => void,
  caption: (s: string) => void,
  exit: RegExp,
  muted: () => boolean,
) {
  await ctx.audioWorklet.addModule("/mic.js");
  signal.throwIfAborted();
  if (ctx.sampleRate !== 16000) throw Error("sample rate");
  const source = ctx.createMediaStreamSource(stream),
    node = new AudioWorkletNode(ctx, "punar-mic");
  source.connect(node).connect(ctx.destination);
  const socket = (kind: string) => {
    const u = new URL("/api/voice/stream", location.href);
    u.protocol = location.protocol === "https:" ? "wss:" : "ws:";
    u.search = new URLSearchParams({
      kind,
      lang: current().lang,
      speaker: current().speaker || "",
    }).toString();
    return new WebSocket(u);
  };
  return new Promise<string>((resolve) => {
    let stt: WebSocket | undefined,
      tts: WebSocket | undefined,
      turn = new AbortController(),
      ready = false,
      ended = false,
      retries = 0,
      index = -1,
      first = true,
      spoken = "",
      pending = "",
      lastSpeech = performance.now(),
      lastVoice = 0,
      lastEnd = 0,
      playingUntil = 0;
    const nodes = new Set<AudioBufferSourceNode>();
    let settle = 0,
      watch = 0,
      retry = 0,
      drain = 0;
    const cancel = () => {
      turn.abort();
      clearTimeout(drain);
      const old = tts;
      tts = undefined;
      old?.close();
      for (const n of nodes) {
        n.onended = null;
        n.stop();
        n.disconnect();
      }
      nodes.clear();
      playingUntil = 0;
    };
    const finish = (reason: string) => {
      if (ended) return;
      ended = true;
      cancel();
      stt?.close();
      clearTimeout(watch);
      clearTimeout(retry);
      clearTimeout(settle);
      clearInterval(idle);
      node.port.onmessage = null;
      source.disconnect();
      node.disconnect();
      caption("");
      resolve(reason);
    };
    const idle = window.setInterval(() => {
      if (
        performance.now() - lastSpeech >
          Math.max(current().listenTime(), 90000) &&
        !nodes.size
      )
        finish("quietEnd");
    }, 2000);
    signal.addEventListener("abort", () => finish("ended"), { once: true });
    const speak = (text: string) => {
      if (ended || signal.aborted) return;
      current().display(text);
      if (!text.trim()) {
        phase("listening");
        return;
      }
      spoken = text;
      const w = socket("tts");
      tts = w;
      const start = performance.now();
      let audio = false;
      w.onopen = () => {
        if (w === tts) w.send(text.slice(0, 2300));
      };
      w.onmessage = (e) => {
        if (w !== tts || ended) return;
        if (!audio) {
          metric("tts_first_audio", performance.now() - start);
          if (lastEnd) metric("turn_audio", performance.now() - lastEnd);
          audio = true;
          phase("talking");
        }
        const raw = atob(e.data);
        const samples = new Int16Array(
          Uint8Array.from(raw, (c) => c.charCodeAt(0)).buffer,
        );
        const buf = ctx.createBuffer(1, samples.length, 16000);
        const out = buf.getChannelData(0);
        for (let i = 0; i < samples.length; i++) out[i] = samples[i] / 32768;
        const n = ctx.createBufferSource();
        n.buffer = buf;
        n.playbackRate.value = current().speed;
        n.connect(ctx.destination);
        nodes.add(n);
        n.onended = () => {
          nodes.delete(n);
          n.disconnect();
        };
        const at = Math.max(ctx.currentTime + 0.018, playingUntil);
        n.start(at);
        playingUntil = at + buf.duration / n.playbackRate.value;
      };
      w.onclose = (e) => {
        if (w !== tts || ended) return;
        if (!audio || e.code !== 1000) {
          metric("tts_error", e.code);
          finish("voiceFailed");
          return;
        }
        drain = window.setTimeout(
          () => {
            tts = undefined;
            lastSpeech = performance.now();
            phase("listening");
          },
          Math.max(0, playingUntil - ctx.currentTime) * 1000 + 35,
        );
      };
    };
    const processTurn = async () => {
      const words = pending.trim();
      pending = "";
      if (!words || ended || muted()) return;
      if (exit.test(localCommand(words, current().lang))) {
        finish("ended");
        return;
      }
      cancel();
      turn = new AbortController();
      const active = turn.signal;
      phase("thinking");
      caption("");
      try {
        let prefix = "";
        const answer = await current().respond(words, active, (sentence) => {
          if (active.aborted || ended || prefix) return;
          prefix = sentence;
          speak(sentence);
        });
        if (active.aborted || ended) return;
        if (!prefix) {
          speak(answer);
          return;
        }
        current().display(answer);
        const rest = answer.startsWith(prefix)
          ? answer.slice(prefix.length).trim()
          : "";
        if (!rest) return;
        while (tts && !active.aborted && !ended)
          await new Promise((resolve) => setTimeout(resolve, 40));
        if (!active.aborted && !ended) {
          speak(rest);
          current().display(answer);
        }
      } catch {
        if (!active.aborted) finish("voiceFailed");
      }
    };
    const connect = () => {
      if (ended) return;
      const w = socket("stt");
      stt = w;
      ready = false;
      index = -1;
      phase(first ? "connecting" : "reconnecting");
      watch = window.setTimeout(() => w.close(), 12000);
      w.onmessage = (e) => {
        if (ended || w !== stt) return;
        const m = JSON.parse(e.data);
        if (m.event === "session.begin") {
          ready = true;
          clearTimeout(watch);
          if (first) {
            first = false;
            speak(current().greeting);
          } else phase("listening");
          return;
        }
        if (m.idx <= index || muted()) return;
        const now = performance.now();
        if (
          m.event === "vad.speech_start" ||
          m.event === "transcript.partial"
        ) {
          if (m.event === "vad.speech_start") {
            lastVoice = now;
            lastSpeech = now;
            clearTimeout(settle);
          }
          if (tts || !turn.signal.aborted) {
            if (tts) metric("interruption");
            cancel();
            phase("listening");
          }
          if (m.text) caption((pending + " " + m.text).trim());
        }
        if (m.event === "vad.speech_end") {
          lastEnd = now;
          metric("endpoint", now - lastSpeech);
        }
        if (m.event === "transcript.final") {
          index = m.idx;
          retries = 0;
          metric("stt_final", now - (lastEnd || lastVoice));
          const text = m.text?.trim();
          if (
            !text ||
            (text.length > 8 &&
              spoken.toLowerCase().includes(text.toLowerCase()) &&
              now - lastSpeech < 300)
          )
            return;
          pending = (pending + " " + text).trim();
          caption(pending);
          clearTimeout(settle);
          const incomplete =
            /\b(and|but|with|to|a|the|my|um|or)\s*[.,…]*$|(?:और|लेकिन|ಮತ್ತು|மற்றும்)[।.]*$/i.test(
              pending,
            );
          settle = window.setTimeout(processTurn, incomplete ? 1100 : 170);
        }
      };
      w.onclose = (e) => {
        if (ended || w !== stt) return;
        ready = false;
        clearTimeout(watch);
        metric("stt_close", e.code);
        if (e.code === 4029 || ++retries > 3) {
          finish("voiceFailed");
          return;
        }
        phase("reconnecting");
        retry = window.setTimeout(connect, 350 * 2 ** (retries - 1));
      };
    };
    node.port.onmessage = ({ data }: { data: Int16Array }) => {
      if (!ready || stt?.readyState !== 1 || muted() || ended) return;
      if (stt.bufferedAmount > 64000) {
        stt.close();
        return;
      }
      let energy = 0;
      for (const n of data) energy += n * n;
      if (energy / data.length > 500 ** 2) lastSpeech = performance.now();
      stt.send(btoa(String.fromCharCode(...new Uint8Array(data.buffer))));
    };
    connect();
  });
}
