import catalog from "../catalog.json" with { type: "json" };
import personas from "../personas.json" with { type: "json" };
import { check, fail, sql, reserve } from "../../../hosted/common.mjs";
export { catalog };
export const KEY_NAME = "SARVAM_API_KEY";
const voices = catalog.voices;
const limit = (env) => Math.min(Number(env.VOICE_LIMIT_PAISE ?? 16000), 16000);
const active = (env) =>
  Date.now() < Date.parse(env.VOICE_END ?? "2026-12-31T00:00:00Z");
export async function availability(env) {
  if (!env[KEY_NAME]) return "unconfigured";
  if (!active(env)) return "expired";
  const row = await sql(
    env.DB,
    "SELECT used FROM limits WHERE name='lifetime'",
  ).first();
  return (row?.used ?? 0) < limit(env) - 120 ? "ready" : "budget";
}
export async function charge(env, paise) {
  check(env[KEY_NAME], 503);
  check(active(env), 429);
  await reserve(env.DB, "lifetime", paise, limit(env));
}
// Authenticated POST. Never repeat a stream, a rate limit, or a permanent failure.
export async function post(env, cap, payload, paise) {
  const form = payload instanceof FormData;
  const deadline = AbortSignal.timeout(
    cap === catalog.decisions ? 3000 : 42000,
  );
  const signal = env.turnSignal
    ? AbortSignal.any([env.turnSignal, deadline])
    : deadline;
  for (let attempt = 0; attempt < 2; attempt++) {
    signal.throwIfAborted();
    await charge(env, paise);
    try {
      const res = await fetch(catalog.base + cap.path, {
        method: "POST",
        redirect: "manual",
        headers: {
          "api-subscription-key": env[KEY_NAME],
          ...(form ? {} : { "Content-Type": "application/json" }),
        },
        body: form ? payload : JSON.stringify(payload),
        signal,
      });
      if (res.ok) return payload.stream ? res : await res.json();
      if ([402, 429].includes(res.status)) fail(429);
      if ([401, 403].includes(res.status)) fail(503);
      if (
        attempt ||
        payload.stream ||
        ![502, 503, 504].includes(res.status) ||
        res.headers.has("Retry-After")
      )
        fail(502);
      await new Promise((resolve) => setTimeout(resolve, 350));
    } catch (error) {
      if (error instanceof Response) throw error;
      fail(signal.aborted ? 504 : 502);
    }
  }
}
export async function upgrade(env, endpoint) {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 8000);
  try {
    return await fetch(catalog.base + endpoint, {
      headers: {
        Upgrade: "websocket",
        "api-subscription-key": env[KEY_NAME],
      },
      redirect: "manual",
      signal: abort.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}
export const locale = (l) => {
  check(typeof l === "string" && Object.hasOwn(voices, l));
  return (l === "or" ? "od" : l) + "-IN";
};
export function persona(lang, id) {
  locale(lang);
  if (!id) return voices[lang];
  check(personas.includes(id));
  const tag = id.split("_")[1];
  check(tag === lang || (tag === "enhi" && ["en", "hi"].includes(lang)));
  return id;
}
