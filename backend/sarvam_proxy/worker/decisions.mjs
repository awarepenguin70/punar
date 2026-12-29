import { catalog, post } from "./client.mjs";

/** POST /v2/systemone https://docs.sarvam.ai/api/token-factory/models/sarvam-prism
 * @param {object} env @param {string} q @returns {Promise<import("./types").Decision>} */
export async function classify(env, q) {
  const r = await post(
    env,
    catalog.decisions,
    {
      model: catalog.decisions.model,
      state: q,
      questions: {
        intent: {
          type: "choice",
          instructions: "What does this learner want?",
          criteria: {
            explain: "Confused, wants guidance on a learning task",
            act: "Navigate, control the player or change a project or cart",
            other: "Response or unclear",
          },
        },
      },
    },
    5,
  );
  const i = r.answers.intent;
  return i;
}
