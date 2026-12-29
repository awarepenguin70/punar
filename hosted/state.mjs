import { check, ok, valid } from "./common.mjs";
import { prices, initial, stateSchema } from "./generated.mjs";
function normalize(input) {
  check(input && typeof input === "object" && !Array.isArray(input), 422);
  const state = { ...initial, ...input };
  check(
    valid(state, stateSchema, stateSchema) &&
      Object.entries(state.cart).every(
        ([key, n]) =>
          Object.hasOwn(prices, key) &&
          Number.isInteger(n) &&
          n >= 1 &&
          n <= 10,
      ),
    422,
  );
  return state;
}
export async function loadState(query, owner, sid) {
  const row = await query(
    "SELECT data FROM sessions WHERE owner=?",
    owner,
  ).first();
  return ok(row ? normalize(JSON.parse(row.data)) : initial, {
    "Set-Cookie":
      "__Host-punar=" +
      sid +
      "; Path=/; Max-Age=31536000; Secure; HttpOnly; SameSite=Lax",
  });
}
export async function saveState(query, owner, b) {
  b = normalize(b);
  await query(
    "INSERT OR REPLACE INTO sessions VALUES(?,?)",
    owner,
    JSON.stringify(b),
  ).run();
  return ok(b);
}
export async function eraseState(env, db, query, owner) {
  const photos = await query(
    "SELECT id FROM listings WHERE seller=? AND photo=1",
    owner,
  ).all();
  await db.batch(
    [
      "DELETE FROM notes WHERE buyer=?",
      "DELETE FROM listings WHERE seller=?",
      "DELETE FROM orders WHERE owner=?",
      "DELETE FROM sessions WHERE owner=?",
    ].map((s) => query(s, owner)),
  );
  if (photos.results.length)
    await env.BUCKET.delete(photos.results.map((x) => x.id));
  return ok(initial, {
    "Set-Cookie":
      "__Host-punar=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax",
  });
}
