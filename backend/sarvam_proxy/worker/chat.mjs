import { post, catalog } from "./client.mjs";
import { bytes, check } from "../../../hosted/common.mjs";
export class TruncatedCompletion extends Error {}

/** POST /v2/chat/completions https://docs.sarvam.ai/api/token-factory/chat-completions
 * @param {object} env
 * @param {import("./types").Prompt} input
 * @returns {Promise<string|ReadableStream<Uint8Array>>}
 */
export async function complete(
  env,
  { task, system, user, schema, stream = false },
) {
  const draft = task === "description",
    cap = draft ? catalog.draft : catalog.chat;
  const max_tokens =
    { plan: 2400, discover: 1600, description: 400, welcome: 350 }[task] ?? 500;
  const payload = {
    model: cap.model,
    reasoning_effort: draft ? "none" : null,
    max_tokens,
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
  };
  if (!draft)
    payload.response_format = schema
      ? {
          type: "json_schema",
          json_schema: {
            name:
              task === "navigate"
                ? "navigation"
                : task === "welcome"
                  ? "learner"
                  : task,
            strict: true,
            schema,
          },
        }
      : { type: "json_object" };
  if (task === "plan") payload.temperature = 0.35;
  if (stream) payload.stream = true;
  const size = bytes(JSON.stringify(payload));
  check(size < 16500);
  const result = await post(
    env,
    cap,
    payload,
    task === "welcome"
      ? 22
      : Math.ceil((size + 1500) * 0.002 + max_tokens * 0.007) + 4,
  );
  if (stream)
    return result.body
      .pipeThrough(new TextDecoderStream())
      .pipeThrough(deltas());
  const choice = result.choices?.[0];
  if (task === "plan" && choice?.finish_reason === "length") {
    throw new TruncatedCompletion();
  }
  const text = choice?.message?.content;
  check(typeof text === "string" && text.trim(), 502);
  return text.trim();
}
function deltas() {
  let buffer = "",
    done = false;
  return new TransformStream({
    transform(chunk, controller) {
      buffer += chunk;
      check(buffer.length <= 131072, 502);
      const lines = buffer.split("\n");
      buffer = lines.pop();
      for (const line of lines) {
        if (!line.startsWith("data:")) continue;
        const data = line.slice(5).trim();
        if (data === "[DONE]") {
          done = true;
          continue;
        }
        const chunk = JSON.parse(data);
        if (chunk.error) throw Error("provider stream");
        const delta = chunk.choices?.[0]?.delta?.content;
        if (delta) controller.enqueue(delta);
      }
    },
    flush() {
      check(done || buffer.trim() === "data: [DONE]", 502);
    },
  });
}
