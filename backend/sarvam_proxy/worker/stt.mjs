import { catalog, locale, post } from "./client.mjs";
import { str } from "../../../hosted/common.mjs";
/** POST /speech-to-text https://docs.sarvam.ai/api-reference/speech-to-text/transcribe
 * @param {object} env @param {string} lang @param {ArrayBuffer} body @returns {Promise<import("./types").Transcript>} */
export async function transcribe(env, lang, body) {
  const form = new FormData();
  form.append("file", new Blob([body], { type: "audio/wav" }), "clip.wav");
  form.append("model", catalog.stt.model);
  form.append("mode", "transcribe");
  form.append("language_code", locale(lang));
  const r = await post(
    env,
    catalog.stt,
    form,
    Math.ceil(body.byteLength / 32000) + 2,
  );
  return { lang, text: str(r.transcript, 2400) };
}
