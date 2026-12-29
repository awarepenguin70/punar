import { json, request } from "./client";
import type { Lang } from "../i18n";
type Task =
  | "welcome"
  | "plan"
  | "discover"
  | "help"
  | "navigate"
  | "coach"
  | "description";
const endpoint = "/api/assistant/message";
export function assistant(lang: Lang) {
  return async (
    task: Task,
    question: string,
    context: string,
    signal?: AbortSignal,
    stream = false,
  ) => {
    const body = {
      task,
      lang,
      question: question.slice(0, 500),
      context: context.slice(0, 500),
    };
    if (!stream) return json(endpoint, body, signal);
    // The Worker emits only a complete, validated cue.
    const response = await request(
      endpoint,
      { ...body, stream: true },
      "POST",
      signal,
      18000,
    );
    const cue = await response.json();
    signal?.throwIfAborted();
    if (!cue.reply) throw Error("incomplete");
    return cue;
  };
}
