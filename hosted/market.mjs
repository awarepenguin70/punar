import { check, str, ok, sql, nextID } from "./common.mjs";
import { translate } from "../backend/sarvam_proxy/worker/translate.mjs";
export async function market(env, owner, path, method, b) {
  const db = env.DB,
    query = (s, ...a) => sql(db, s, ...a);
  const id = path.split("/")[3],
    action = path.split("/")[4];
  if (!id && method === "GET") {
    const rows = (
      await query(
        "SELECT id,title,details,price,photo,sold,seller=? AS mine FROM listings WHERE seller=? OR sold=0 OR id IN(SELECT product FROM notes WHERE buyer=?) ORDER BY mine DESC,rowid DESC LIMIT 80",
        owner,
        owner,
        owner,
      ).all()
    ).results;
    const notes = (
      await query(
        "SELECT id,product,message,reply FROM notes WHERE buyer=? OR product IN(SELECT id FROM listings WHERE seller=?) ORDER BY rowid DESC LIMIT 300",
        owner,
        owner,
      ).all()
    ).results;
    return ok(
      rows.map((v) => ({
        ...v,
        requests: notes.filter((n) => n.product === v.id),
      })),
    );
  }
  if (!id && method === "POST") {
    const key = nextID(),
      photo = !!b.photo;
    check(Number.isSafeInteger(b.price) && b.price > 0 && b.price <= 1e8);
    const title = str(b.title, 100),
      details = str(b.details);
    check(
      (
        await query(
          "SELECT COUNT(*) n FROM listings WHERE seller=?",
          owner,
        ).first()
      ).n < 20,
      409,
    );
    if (photo) {
      const raw = atob(str(b.photo, 850000));
      check(raw.startsWith("\xff\xd8\xff") && raw.endsWith("\xff\xd9"));
      await env.BUCKET.put(
        key,
        Uint8Array.from(raw, (c) => c.charCodeAt(0)),
      );
    }
    await query(
      "INSERT INTO listings VALUES(?,?,?,?,?,?,0)",
      key,
      owner,
      title,
      details,
      b.price,
      +photo,
    ).run();
    return ok({ id: key });
  }
  check(/^[0-9a-f]{32}$/.test(id), 404);
  if (action === "photo" && method === "GET") {
    check(
      await query("SELECT id FROM listings WHERE id=? AND photo=1", id).first(),
      404,
    );
    const f = await env.BUCKET.get(id);
    check(f, 404);
    return new Response(f.body, {
      headers: {
        "Content-Type": "image/jpeg",
        "Content-Security-Policy": "default-src 'none'; sandbox",
      },
    });
  }
  if (action === "translate" && method === "POST") {
    const row = await query(
      "SELECT details FROM listings WHERE id=? AND sold=0",
      id,
    ).first();
    check(row, 404);
    return ok(await translate(env, row.details, b.lang));
  }
  let update;
  if (action === "ask" && method === "POST")
    update = query(
      "INSERT OR IGNORE INTO notes(id,product,buyer,message) SELECT ?,id,?,? FROM listings WHERE id=? AND sold=0 AND seller!=?",
      nextID(),
      owner,
      str(b.text),
      id,
      owner,
    );
  if (action === "reply" && method === "POST")
    update = query(
      "UPDATE notes SET reply=? WHERE id=? AND product IN(SELECT id FROM listings WHERE seller=?)",
      str(b.text),
      id,
      owner,
    );
  if (action === "sold" && method === "POST")
    update = query(
      "UPDATE listings SET sold=1 WHERE id=? AND seller=? AND sold=0",
      id,
      owner,
    );
  if (!action && method === "DELETE")
    update = query("DELETE FROM listings WHERE id=? AND seller=?", id, owner);
  check(update, 404);
  check((await update.run()).meta.changes, 409);
  if (method === "DELETE") await env.BUCKET.delete(id);
  return ok();
}
