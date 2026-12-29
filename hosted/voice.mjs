import {
  availability,
  persona,
} from "../backend/sarvam_proxy/worker/client.mjs";
import { check, ok, reserve } from "./common.mjs";
import { transcribe } from "../backend/sarvam_proxy/worker/stt.mjs";
import { speech } from "../backend/sarvam_proxy/worker/tts.mjs";
import { relay } from "../backend/sarvam_proxy/worker/stream.mjs";
export async function synthesize(env, b) {
  return new Response(await speech(env, b), {
    headers: { "Content-Type": "audio/wav" },
  });
}
export async function hear(env, lang, body) {
  // Canonical mono PCM16 only. Never trust the client-supplied duration.
  check(
    body.byteLength > 44 &&
      body.byteLength <= 960044 &&
      body.byteLength % 2 === 0,
  );
  const h = new DataView(body);
  const tag = (at) => String.fromCharCode(...new Uint8Array(body, at, 4));
  check(
    tag(0) === "RIFF" &&
      h.getUint32(4, true) === body.byteLength - 8 &&
      tag(8) === "WAVE" &&
      tag(12) === "fmt " &&
      h.getUint32(16, true) === 16 &&
      h.getUint32(20, true) === 65537 &&
      h.getUint32(24, true) === 16000 &&
      h.getUint32(28, true) === 32000 &&
      h.getUint32(32, true) === 1048578 &&
      tag(36) === "data" &&
      h.getUint32(40, true) === body.byteLength - 44,
  );
  return ok(await transcribe(env, lang, body));
}

export async function streamVoice(req, env, url, owner) {
  const lang = url.searchParams.get("lang"),
    kind = url.searchParams.get("kind");
  const speaker = persona(lang, url.searchParams.get("speaker"));
  check(
    req.headers.get("Upgrade")?.toLowerCase() === "websocket" &&
      req.headers.get("Origin") === url.origin,
    403,
  );
  check(kind === "stt" || kind === "tts");
  check((await availability(env)) === "ready", 429);
  const stt = kind === "stt";
  await reserve(
    env.DB,
    "socket:" + owner.slice(0, 16) + ":" + Math.floor(Date.now() / 60000),
    1,
    stt ? 12 : 36,
  );
  return relay(
    env,
    lang,
    speaker,
    stt,
    stt && url.searchParams.get("dictation") === "1",
  );
}
