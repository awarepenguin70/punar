import { catalog, locale, post, persona } from "./client.mjs";
import { check, str } from "../../../hosted/common.mjs";
/** POST /text-to-speech https://docs.sarvam.ai/api-reference/text-to-speech/convert
 * @param {object} env @param {import("./types").Speech} b @returns {Promise<Uint8Array>} */
export async function speech(env, b) {
  const text = str(b.text, 2400);
  const result = await post(
    env,
    catalog.tts,
    {
      model: catalog.tts.model,
      language_code: locale(b.lang),
      speaker: persona(b.lang, b.speaker),
      text,
      output_audio_codec: "wav",
    },
    Math.ceil(text.length * 0.25) + 2,
  );
  const raw = atob(result.audios[0]);
  check(raw.startsWith("RIFF") && raw.slice(8, 12) === "WAVE", 502);
  return Uint8Array.from(raw, (x) => x.charCodeAt(0));
}
