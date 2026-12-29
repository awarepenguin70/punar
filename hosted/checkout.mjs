import { check, nextID, ok } from "./common.mjs";
import { prices } from "./generated.mjs";
export async function inventory(query, owner) {
  const rows = await query(
    "SELECT id,amount,stamp,cart FROM orders WHERE owner=? ORDER BY rowid DESC LIMIT 20",
    owner,
  ).all();
  return ok({
    mode: "local",
    prices,
    history: rows.results.map((r) => ({
      ...r,
      status: "simulated",
      cart: JSON.parse(r.cart),
    })),
  });
}
export async function order(db, query, owner, b) {
  const saved = (
    await query("SELECT data FROM sessions WHERE owner=?", owner).first()
  )?.data;
  check(saved && b.simulate === true, 409);
  const state = JSON.parse(saved),
    cart = state.cart;
  const amount = Object.entries(cart).reduce(
    (a, [k, n]) => a + prices[k] * n,
    0,
  );
  check(
    amount > 0 &&
      amount === b.amount &&
      JSON.stringify(b.cart) === JSON.stringify(cart),
    409,
  );
  const id = nextID(),
    stamp = Math.floor(Date.now() / 1000);
  const results = await db.batch([
    query(
      "INSERT INTO orders SELECT ?,owner,?,?,? FROM sessions WHERE owner=? AND data=?",
      id,
      JSON.stringify(cart),
      amount,
      stamp,
      owner,
      saved,
    ),
    query(
      "UPDATE sessions SET data=? WHERE owner=? AND data=?",
      JSON.stringify({ ...state, cart: {} }),
      owner,
      saved,
    ),
  ]);
  check(results[0].meta.changes, 409);
  return ok({ id, amount, stamp, status: "simulated", cart });
}
