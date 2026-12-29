import { account, login } from "./account.mjs";
import {
  check,
  problem,
  fail,
  ok,
  sql,
  hash,
  nextID,
  reserve,
} from "./common.mjs";
import { order, inventory } from "./checkout.mjs";
import { loadState, saveState, eraseState } from "./state.mjs";
import { assets } from "./generated.mjs";
import { availability } from "../backend/sarvam_proxy/worker/client.mjs";
import { assistant } from "./assistant.mjs";
import { market } from "./market.mjs";
import { resources } from "./resources.mjs";
import { streamVoice, hear, synthesize } from "./voice.mjs";

async function readBody(req, max) {
  const declared = Number(req.headers.get("Content-Length"));
  check(declared <= max, 413);
  if (!req.body) return new ArrayBuffer(0);
  const reader = req.body.getReader(),
    chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel();
      fail(413);
    }
    chunks.push(value);
  }
  return new Blob(chunks).arrayBuffer();
}
async function api(req, env, url) {
  const db = env.DB,
    path = url.pathname,
    method = req.method;
  if (path === "/health") {
    const reason = await availability(env);
    return ok({
      ok: true,
      realtime: true,
      voice: reason === "ready",
      reason,
      interview: true,
    });
  }
  const write = method !== "GET";
  if (write)
    check(
      req.headers.get("X-Punar") === "1" &&
        (!req.headers.get("Origin") ||
          req.headers.get("Origin") === url.origin),
      403,
    );
  const token = req.headers
    .get("Cookie")
    ?.match(/(?:^|;\s*)__Host-punar=([a-f0-9]{64})(?:;|$)/)?.[1];
  check(token || (path === "/api/state" && !write), 401);
  const sid = token || nextID() + nextID(),
    guest = await hash(sid),
    active = await account(req, env, guest),
    owner = active?.owner ?? guest;
  const query = (s, ...a) => sql(db, s, ...a);
  if (write || path === "/api/voice/stream") {
    const ip = req.headers.get("CF-Connecting-IP");
    if (ip)
      await reserve(
        db,
        "ip:" +
          (await hash(ip)).slice(0, 20) +
          ":" +
          Math.floor(Date.now() / 60000),
        1,
        80,
      );
  }
  if (path === "/api/voice/stream") return streamVoice(req, env, url, owner);
  if (path === "/api/state" && !write) return loadState(query, owner, sid);
  if (path === "/api/resources" && !write)
    return resources(env, url).catch(() => ok([]));
  if (path === "/api/shop" && !write) return inventory(query, owner);
  let b = {};
  if (write) {
    const length = Number(req.headers.get("Content-Length"));
    const max =
      path === "/api/market" || path.startsWith("/api/voice/")
        ? 1100000
        : path === "/api/state"
          ? 250000
          : 16000;
    check(length <= max, 413);
    const data = await readBody(req, max);
    check(data.byteLength <= max, 413);
    if (
      path.startsWith("/api/voice/") ||
      path.startsWith("/api/assistant/") ||
      path.endsWith("/translate")
    ) {
      await reserve(
        db,
        "voice:" + owner.slice(0, 16) + ":" + Math.floor(Date.now() / 60000),
        1,
        36,
      );
    }
    if (path === "/api/voice/transcribe" && method === "POST")
      return hear(
        { ...env, turnSignal: req.signal },
        url.searchParams.get("lang"),
        data,
      );
    if (data.byteLength) {
      try {
        b = JSON.parse(new TextDecoder().decode(data));
      } catch {
        fail(400);
      }
    }
    check(b && typeof b === "object");
  }
  if (path === "/api/account" || path.startsWith("/api/account/"))
    return login(req, env, path, guest, active, b);
  if (path === "/api/state" && method === "PUT")
    return saveState(query, owner, b);
  if (path === "/api/state" && method === "DELETE")
    return eraseState(env, db, query, owner);
  if (path === "/api/shop/order" && method === "POST")
    return order(db, query, owner, b);
  if (path.startsWith("/api/market"))
    return market(env, owner, path, method, {
      ...b,
      lang: url.searchParams.get("lang"),
    });
  if (path === "/api/assistant/message" && method === "POST")
    return assistant({ ...env, turnSignal: req.signal }, b);
  if (path === "/api/voice/synthesize" && method === "POST")
    return synthesize({ ...env, turnSignal: req.signal }, b);
  fail(404);
}
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    try {
      const file = assets[url.pathname === "/" ? "/index.html" : url.pathname];
      const res = Array.isArray(file)
        ? new Response(
            file[0].startsWith("image/")
              ? Uint8Array.from(atob(file[1]), (c) => c.charCodeAt(0))
              : file[1],
            { headers: { "Content-Type": file[0] } },
          )
        : await api(req, env, url);
      if (res.status === 101) return res;
      res.headers.set("Cache-Control", "no-store");
      res.headers.set("X-Content-Type-Options", "nosniff");
      res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
      if (!res.headers.has("Content-Security-Policy"))
        res.headers.set(
          "Content-Security-Policy",
          "default-src 'self'; script-src 'self' https://www.youtube.com; frame-src https://www.youtube-nocookie.com https://www.youtube.com; img-src 'self' data: https://i.ytimg.com; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
        );
      return res;
    } catch (e) {
      return e instanceof Response ? e : problem(502);
    }
  },
};
