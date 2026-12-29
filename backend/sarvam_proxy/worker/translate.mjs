import { catalog, locale, post } from "./client.mjs";
import { str } from "../../../hosted/common.mjs";
/** POST /translate https://docs.sarvam.ai/api-reference/text/translate-text
 * @param {object} env @param {string} details @param {string} lang @returns {Promise<{text:string}>} */
export async function translate(env, details, lang) {
  const r = await post(
    env,
    catalog.translate,
    {
      input: details,
      model: catalog.translate.model,
      source_language_code: "auto",
      target_language_code: locale(lang),
    },
    Math.ceil(details.length * 0.25) + 2,
  );
  return { text: str(r.translated_text, 2400) };
}
