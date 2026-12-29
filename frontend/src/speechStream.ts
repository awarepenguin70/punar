import type { Lang } from "./i18n";

export function voiceSocket(
  kind: "stt" | "tts",
  lang: Lang,
  speaker = "",
  dictation = false,
) {
  const url = new URL("/api/voice/stream", location.href);
  url.protocol = location.protocol === "https:" ? "wss:" : "ws:";
  url.search = new URLSearchParams({ kind, lang, speaker }).toString();
  if (dictation) url.searchParams.set("dictation", "1");
  return new WebSocket(url);
}
export function sendFrame(socket: WebSocket, data: Int16Array) {
  socket.send(btoa(String.fromCharCode(...new Uint8Array(data.buffer))));
}

// One editable answer. Partials replace each other, only a final ends the turn.
export async function dictate(
  lang: Lang,
  signal: AbortSignal,
  write: (s: string) => void,
  started: (stop: () => void) => void,
) {
  const ctx = new AudioContext({ sampleRate: 16000 });
  let stream: MediaStream | undefined,
    socket: WebSocket | undefined,
    mic: AudioWorkletNode | undefined;
  const timers: number[] = [];
  try {
    await ctx.resume();
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true },
    });
    await ctx.audioWorklet.addModule("/mic.js");
    signal.throwIfAborted();
    const source = ctx.createMediaStreamSource(stream);
    const node = (mic = new AudioWorkletNode(ctx, "punar-mic"));
    const ws = (socket = voiceSocket("stt", lang, "", true));
    await new Promise<void>((resolve, reject) => {
      const fail = () => reject(new Error("Dictation unavailable"));
      const timeout = window.setTimeout(fail, 12000);
      timers.push(timeout);
      signal.addEventListener("abort", fail, { once: true });
      let stopping = false;
      const stop = () => {
        if (stopping) return;
        stopping = true;
        stream?.getTracks().forEach((t) => t.stop());
        // Keep sending silence for the server's end-of-speech detector.
        timers.push(window.setTimeout(resolve, 3000));
      };
      ws.onerror = ws.onclose = fail;
      ws.onmessage = ({ data }) => {
        const m = JSON.parse(data);
        if (m.event === "session.begin") {
          clearTimeout(timeout);
          node.port.onmessage = ({ data }) => {
            if (ws.readyState !== 1) return;
            if (ws.bufferedAmount > 64000) return fail();
            sendFrame(ws, stopping ? new Int16Array(1600) : data);
          };
          source.connect(node).connect(ctx.destination);
          started(stop);
          timers.push(window.setTimeout(stop, 30000));
        }
        if (
          m.event === "transcript.partial" ||
          m.event === "transcript.final"
        ) {
          if (m.text?.trim()) write(m.text.trim().slice(0, 240));
          if (m.event === "transcript.final") resolve();
        }
      };
    });
  } finally {
    timers.forEach((t) => clearTimeout(t));
    if (mic) mic.port.onmessage = null;
    socket?.close();
    stream?.getTracks().forEach((t) => t.stop());
    await ctx.close();
  }
}
