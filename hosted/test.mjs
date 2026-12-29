import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import assert from "node:assert/strict";
import { KEY_NAME } from "../backend/sarvam_proxy/worker/client.mjs";
import worker from "./api.mjs";
Date.now = () => Date.UTC(2026, 11, 28);
const db = new DatabaseSync(":memory:");
db.exec(
  fs.readFileSync(new URL("./drizzle/0000_punar.sql", import.meta.url), "utf8"),
);
const env = {
  [KEY_NAME]: "test",
  DB: {
    prepare: (s) => ({
      bind: (...a) => ({
        first: () => db.prepare(s).get(...a),
        run: () => ({ meta: db.prepare(s).run(...a) }),
        all: () => ({ results: db.prepare(s).all(...a) }),
      }),
    }),
    batch: (a) => a.map((x) => x.run()),
  },
};
let cookie = "",
  calls = 0;
globalThis.fetch = async () => {
  calls++;
  return Response.json({ audios: [btoa("RIFF0000WAVE")] });
};
async function test(path, method = "GET", data, status = 200) {
  const r = await worker.fetch(
    new Request("https://punar.example/api/" + path, {
      headers: { cookie, "X-Punar": "1" },
      method,
      body: JSON.stringify(data),
    }),
    env,
  );
  assert.equal(r.status, status, path);
  cookie = r.headers.get("Set-Cookie")?.split(";")[0] || cookie;
  return r;
}
const state = await (await test("state")).json();
await test("state", "PUT", { cart: {} });
assert.deepEqual(await (await test("state")).json(), state);
await test(
  "state",
  "PUT",
  { cart: {}, saved: [{ video: "!", query: "a", title: "a" }] },
  422,
);
state.cart = { needle: 1 };
await test("state", "PUT", state);
assert.deepEqual(await (await test("state")).json(), state);
cookie = "";
assert.deepEqual((await (await test("state")).json()).cart, {});
await test("state", "PUT", state);
const order = { cart: state.cart, amount: 4900, simulate: true };
await test("shop/order", "POST", { ...order, amount: 1 }, 409);
await test("shop/order", "POST", order);
await test("shop/order", "POST", order, 409);
assert.equal((await (await test("shop")).json()).history.length, 1);
db.exec("INSERT OR REPLACE INTO limits VALUES('lifetime',15997)");
await test("voice/synthesize", "POST", { text: "Hi", lang: "en" });
cookie = "";
await test("state");
await test("voice/synthesize", "POST", { text: "Hi", lang: "en" }, 429);
assert.equal(calls, 1);
console.log("Isolation, state and global cutoff passed");
await test(
  "voice/synthesize",
  "POST",
  { text: "Hi", lang: "en", speaker: "ishita_hi_ads" },
  400,
);
await test("voice/stream?lang=en&kind=stt", "GET", undefined, 403);
assert.equal(calls, 1);
const ids = JSON.parse(
  fs.readFileSync(
    new URL("../frontend/src/personas.json", import.meta.url),
    "utf8",
  ),
);
assert.equal(new Set(ids).size, ids.length);
for (const lang of [
  "en",
  "hi",
  "kn",
  "ta",
  "te",
  "pa",
  "mr",
  "or",
  "gu",
  "ml",
  "bn",
]) {
  assert(ids.some((id) => id.split("_")[1] === lang));
}
console.log(
  "Voice catalog, incompatible speakers and invalid upgrades checked",
);
db.exec("DELETE FROM limits");
const question = {
  lang: "en",
  question: "floral rangoli",
  context: "home",
  task: "welcome",
};
const ask = (task, extra = {}, status = 200) =>
  test("assistant/message", "POST", { ...question, task, ...extra }, status);
let count = 0;
globalThis.fetch = async () => {
  count++;
  return new Response(null, { status: 401 });
};
await ask("plan", {}, 503);
assert.equal(count, 1);
const choice = (content) =>
  Response.json({
    choices: [{ message: { content: JSON.stringify(content) } }],
  });
globalThis.fetch = async () =>
  choice({
    intent: "learn",
    passion: "rangoli",
    kind: "floral",
    experience: "invented",
    constraints: "",
    reply: "",
  });
assert.equal((await (await ask("welcome")).json()).experience, "");
const step = {
  title: "Petal",
  instruction: "Draw a petal",
  minutes: 4,
  materials: ["chalk"],
  query: "rangoli",
};
globalThis.fetch = async () =>
  choice({
    project: "Floral rangoli",
    business: "Offer a design",
    packaging: "Envelope",
    steps: [step, step, step],
    supplies: [],
  });
const plan = await (await ask("plan")).json();
assert.deepEqual(plan.steps[0].supply_ids, [0]);
assert.equal(plan.supplies[0].name, "chalk");
const validPlan = globalThis.fetch;
let languageAttempts = 0;
globalThis.fetch = async () => {
  if (++languageAttempts === 1) return validPlan();
  const localStep = {
    ...step,
    title: "ಹೂವು",
    instruction: "ಹೂವು ಬಿಡಿಸಿ",
    materials: ["ಸೀಮೆಸುಣ್ಣ"],
  };
  return choice({
    project: "ರಂಗೋಲಿ",
    business: "ಮಾರಾಟ",
    packaging: "ಕಾಗದ",
    steps: [localStep, localStep, localStep],
    supplies: [],
  });
};
const localPlan = await (await ask("plan", { lang: "kn" })).json();
assert.equal(languageAttempts, 2);
assert.equal(localPlan.steps[0].instruction, "ಹೂವು ಬಿಡಿಸಿ");
globalThis.fetch = validPlan;
const profile = {
  passion: "rangoli",
  kind: "white flowers",
  experience: "dot grids",
  constraints: "ten minutes",
};
const personalized = { context: JSON.stringify(profile) };
for (const [finish_reason, content] of [
  ["length", '{"project":"rangoli","supplies":[' + " \n".repeat(500)],
  ["stop", "{"],
  ["stop", '{"steps":[]}'],
]) {
  const requests = [];
  globalThis.fetch = async (_, init) => {
    const payload = JSON.parse(init.body);
    requests.push(payload);
    return requests.length === 1
      ? Response.json({ choices: [{ finish_reason, message: { content } }] })
      : validPlan();
  };
  assert.equal(
    (await (await ask("plan", personalized)).json()).steps.length,
    3,
  );
  assert.equal(requests.length, 2);
  assert.match(requests[0].messages[0].content, /minified JSON/);
  assert.notEqual(
    requests[0].messages[0].content,
    requests[1].messages[0].content,
  );
  assert.equal(
    requests[0].messages[1].content,
    requests[1].messages[1].content,
  );
  for (const v of Object.values(profile))
    assert.ok(requests[1].messages[1].content.includes(v));
}
count = 0;
globalThis.fetch = async () => {
  count++;
  return Response.json({
    choices: [{ finish_reason: "length", message: { content: "{" } }],
  });
};
await ask("plan", {}, 502);
assert.equal(count, 2);
count = 0;
globalThis.fetch = async () => {
  count++;
  return new Response(null, { status: 429 });
};
await ask("plan", {}, 429);
assert.equal(count, 1);
db.exec("DELETE FROM limits");
const cue = { reply: "Draw a petal.", target: "lesson" };
globalThis.fetch = async (url) =>
  url.endsWith("systemone")
    ? Response.json({
        answers: { intent: { choice: "explain", confidence: 0.93 } },
      })
    : choice(cue);
assert.deepEqual(await (await ask("navigate")).json(), cue);
globalThis.fetch = async () =>
  new Response(
    "data: " +
      JSON.stringify({
        choices: [{ delta: { content: JSON.stringify(cue) } }],
      }) +
      "\n\ndata: [DONE]\n\n",
  );
assert.deepEqual(await (await ask("coach", { stream: true })).json(), cue);
globalThis.fetch = async () => new Response("data: [DONE]\n");
await assert.rejects((await ask("coach", { stream: true })).json());
const listing = await (
  await test("market", "POST", { title: "Art", price: 100, details: "Flower" })
).json();
globalThis.fetch = async () => Response.json({ translated_text: "फूल" });
assert.deepEqual(
  await (
    await test("market/" + listing.id + "/translate?lang=hi", "POST", {})
  ).json(),
  { text: "फूल" },
);
Date.now = () => Date.UTC(2027, 0, 31, 18, 29);
assert.equal(
  (
    await (
      await worker.fetch(new Request("https://punar.example/health"), env)
    ).json()
  ).voice,
  true,
);
Date.now = () => Date.UTC(2027, 0, 31, 18, 30);
const health = await (
  await worker.fetch(new Request("https://punar.example/health"), env)
).json();
assert.equal(health.reason, "expired");
assert.equal(health.voice, false);
console.log(
  "Orders, provider failures, onboarding, plans, coaching, translation and expiry passed",
);

// Local test issuer only. The Worker still verifies a signed, single-use token.
db.exec(
  fs.readFileSync(
    new URL("../cloudflare/0002_google.sql", import.meta.url),
    "utf8",
  ),
);
cookie = "";
await test("state");
const guestCookie = cookie;
await test("state", "PUT", { lang: "kn" });
await test("account/challenge", "POST", {}, 403);
env.GOOGLE_CLIENT_ID = "test-client";
const pair = await crypto.subtle.generateKey(
  {
    name: "RSASSA-PKCS1-v1_5",
    modulusLength: 2048,
    publicExponent: new Uint8Array([1, 0, 1]),
    hash: "SHA-256",
  },
  true,
  ["sign", "verify"],
);
const pub = await crypto.subtle.exportKey("jwk", pair.publicKey);
globalThis.fetch = async (url) => {
  assert.equal(String(url), "https://www.googleapis.com/oauth2/v3/certs");
  return Response.json({ keys: [{ ...pub, kid: "test", use: "sig" }] });
};
const encode = (value) =>
  Buffer.from(JSON.stringify(value)).toString("base64url");
async function credential(overrides = {}) {
  const { nonce } = await (await test("account/challenge", "POST", {})).json();
  const now = Math.floor(Date.now() / 1000);
  const message =
    encode({ alg: "RS256", kid: "test" }) +
    "." +
    encode({
      iss: "accounts.google.com",
      sub: "learner",
      aud: "test-client",
      nonce,
      iat: now,
      exp: now + 300,
      ...overrides,
    });
  const signature = await crypto.subtle.sign(
    pair.privateKey.algorithm.name,
    pair.privateKey,
    new TextEncoder().encode(message),
  );
  return {
    credential: message + "." + Buffer.from(signature).toString("base64url"),
  };
}
for (const bad of [
  { aud: "other" },
  { nonce: "other" },
  { iss: "other" },
  { exp: 0 },
])
  await test("account/google", "POST", await credential(bad), 401);
const proof = await credential();
await test("account/google", "POST", proof);
const signed = guestCookie + "; " + cookie;
cookie = signed;
assert.equal((await (await test("account")).json()).signedIn, true);
assert.equal((await (await test("state")).json()).lang, "en");
cookie = signed;
const lesson = {
  ...state,
  lang: "hi",
  plan,
  done: [0],
  part: 1,
  items: ["own"],
  cart: { thread: 2 },
  saved: [{ title: "Petal", query: "rangoli", video: "abcdefghijk" }],
};
await test("state", "PUT", lesson);
const logout = await test("account/logout", "POST", {});
const fresh = logout.headers
  .getSetCookie()
  .find((c) => c.startsWith("__Host-punar="))
  .split(";")[0];
assert.notEqual(guestCookie, fresh);
cookie = fresh;
const blank = await (await test("state")).json();
assert.equal(blank.plan, null);
assert.equal(blank.lang, "en");
assert.deepEqual(blank.cart, {});
assert.deepEqual(blank.done, []);
assert.deepEqual(blank.saved, []);
assert.equal(blank.part, 0);
await test("state", "PUT", { cart: { cloth: 1 } });

cookie = signed;
assert.equal((await (await test("state")).json()).lang, "kn");
await test("account/google", "POST", proof, 401);
cookie = "";
await test("state");
const another = cookie;
await test("account/google", "POST", await credential());
cookie = another + "; " + cookie;
assert.deepEqual(await (await test("state")).json(), lesson);
console.log(
  "Guest isolation, Google claims, saved progress, replay and logout passed",
);
