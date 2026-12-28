import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import assert from "node:assert/strict";
import worker from "./index.mjs";
Date.now = () => Date.UTC(2026, 11, 28);
const db = new DatabaseSync(":memory:");
db.exec(
  fs.readFileSync(new URL("./drizzle/0000_punar.sql", import.meta.url), "utf8"),
);
const env = {
  SARVAM_API_KEY: "test",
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
  return Response.json({ audios: ["AAAA"] });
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
state.cart = { needle: 1 };
await test("state", "PUT", state);
assert.deepEqual(await (await test("state")).json(), state);
cookie = "";
assert.deepEqual((await (await test("state")).json()).cart, {});
db.exec("INSERT INTO limits VALUES('lifetime',15997)");
await test("voice/synthesize", "POST", { text: "Hi", lang: "en" });
cookie = "";
await test("state");
await test("voice/synthesize", "POST", { text: "Hi", lang: "en" }, 429);
assert.equal(calls, 1);
console.log("Isolation, state and global cutoff passed");
