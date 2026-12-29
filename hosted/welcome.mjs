import { check, str, ok, valid } from "./common.mjs";
import { welcomePrompt } from "./generated.mjs";
import { complete } from "../backend/sarvam_proxy/worker/chat.mjs";
import { locale } from "../backend/sarvam_proxy/worker/client.mjs";
export async function welcomeTurn(env, b) {
  const language = locale(b.lang),
    question = str(b.question),
    context = str(b.context);
  const fields = ["passion", "kind", "experience", "constraints", "reply"];
  const schema = {
    type: "object",
    additionalProperties: false,
    required: ["intent", ...fields],
    properties: {
      intent: {
        type: "string",
        enum: ["learn", "switch", "question", "suggest"],
      },
      ...Object.fromEntries(fields.map((k) => [k, { type: "string" }])),
    },
  };
  const value = JSON.parse(
    await complete(env, {
      task: "welcome",
      system: welcomePrompt.replace("{language}", language),
      user: JSON.stringify({ context, utterance: question }),
      schema,
    }),
  );
  check(valid(value, schema, schema), 502);
  for (const field of fields.slice(0, 4)) {
    const v = value[field].trim();
    value[field] =
      v &&
      question.normalize().toLowerCase().includes(v.normalize().toLowerCase())
        ? v
        : "";
  }
  return ok(value);
}
