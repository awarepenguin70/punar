import { check, str } from "../../../hosted/common.mjs";
import { charge, locale, catalog, upgrade } from "./client.mjs";
/** WS /speech-to-text-realtime/ws https://docs.sarvam.ai/api-reference/speech-to-text/transcribe/realtime/ws
 * WS /text-to-speech/ws https://docs.sarvam.ai/api-reference/text-to-speech/stream */
export async function relay(env, lang, speaker, stt, dictation = false) {
  const kind = stt ? "stt" : "tts";
  if (stt) await charge(env, 62);
  const pair = new WebSocketPair(),
    client = pair[0],
    down = pair[1];
  down.accept();
  let up,
    closed = false,
    authorized = 600,
    count = 0,
    once = false,
    started = Date.now(),
    last = started;
  const log = (event, extra = {}) =>
    console.info(
      JSON.stringify({ event, kind, ms: Date.now() - started, ...extra }),
    );
  function end(code = 1000) {
    if (closed) return;
    closed = true;
    clearTimeout(timer);
    if (code !== 1000) log("ws_close", { code });
    for (const socket of [down, up])
      try {
        socket?.close(code);
      } catch {}
  }
  const timer = setTimeout(() => end(4008), stt ? 310000 : 35000);
  down.addEventListener("close", () => end());
  down.addEventListener("error", () => end(4001));
  async function connect(text) {
    const endpoint = stt
      ? catalog.stt.stream +
        "?" +
        new URLSearchParams({
          model: catalog.stt.model,
          language_code: dictation ? "auto" : lang + "-IN",
          encoding: "linear16",
          sample_rate: "16000",
          endpointing: "vad",
          silence_duration_ms: "1100",
          min_speech_duration_ms: "220",
          prefix_padding_ms: "300",
          threshold: "0.4",
        })
      : catalog.tts.stream +
        "?model=" +
        catalog.tts.model +
        "&send_completion_event=true";
    const response = await upgrade(env, endpoint);
    up = response.webSocket;
    if (!up) {
      log("provider_error", { status: response.status });
      return end(response.status === 429 ? 4029 : 4002);
    }
    up.accept();
    if (closed) {
      up.close();
      return;
    }
    up.addEventListener("close", () => end(4003));
    up.addEventListener("error", () => end(4004));
    let first = true;
    up.addEventListener("message", ({ data }) => {
      try {
        if (closed) return;
        const msg = JSON.parse(data);
        if (msg.type === "error" || msg.event === "error") {
          log("provider_error", { code: msg.code });
          return end(4005);
        }
        if (stt) {
          if (msg.event === "transcript.final")
            log("stt_final", { after_vad_ms: Date.now() - last });
          if (msg.event === "vad.speech_end") last = Date.now();
          if (
            [
              "session.begin",
              "vad.speech_start",
              "vad.speech_end",
              "transcript.partial",
              "transcript.final",
            ].includes(msg.event)
          )
            down.send(
              JSON.stringify({
                event: msg.event,
                text: msg.text,
                idx: msg.utterance_idx,
              }),
            );
        } else if (msg.type === "audio") {
          if (first) {
            log("tts_first_audio");
            first = false;
          }
          down.send(msg.data.audio);
        } else if (msg.type === "event" && msg.data.event_type === "final")
          end();
      } catch {
        end(4006);
      }
    });
    if (!stt) {
      const send = (type, data) => up.send(JSON.stringify({ type, data }));
      send("config", {
        language_code: locale(lang),
        speaker,
        pace: 0.88,
        speech_sample_rate: 16000,
        output_audio_codec: "linear16",
        min_buffer_size: 40,
        max_chunk_length: 150,
      });
      send("text", { text });
      send("flush", {});
    }
  }
  down.addEventListener("message", async ({ data }) => {
    try {
      if (closed) return;
      if (!stt) {
        check(!once);
        once = true;
        const text = str(data, 2400);
        await charge(env, Math.ceil(text.length * 0.25) + 2);
        if (!closed) await connect(text);
        return;
      }
      check(
        up &&
          typeof data === "string" &&
          data.length === 4268 &&
          /^[A-Za-z0-9+/]{4267}=$/.test(data),
      );
      check(++count <= 3000 && count * 100 <= Date.now() - started + 1200);
      check(count <= authorized, 429);
      if (count === authorized - 15 && authorized < 3000) {
        charge(env, 62)
          .then(() => (authorized += 600))
          .catch(() => end(4029));
      }
      up.send('{"event":"audio_input","audio":"' + data + '"}');
    } catch (e) {
      log("failed", { reason: e.name });
      end(e.status === 429 ? 4029 : 4007);
    }
  });
  if (stt)
    connect().catch((e) => {
      log("failed", { reason: e.name });
      end(4002);
    });
  return new Response(null, { status: 101, webSocket: client });
}
