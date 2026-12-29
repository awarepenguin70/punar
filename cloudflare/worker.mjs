import app from "../hosted/api.mjs";
// D1 binary storage keeps this deployment independent of R2 enrollment.
function photos(db) {
  return {
    async put(id, body) {
      await db
        .prepare("INSERT OR REPLACE INTO photos VALUES(?,?)")
        .bind(id, body.buffer)
        .run();
    },
    async get(id) {
      const row = await db
        .prepare("SELECT body FROM photos WHERE id=?")
        .bind(id)
        .first();
      return row ? { body: new Uint8Array(row.body) } : null;
    },
    async delete(ids) {
      const keys = [ids].flat();
      if (keys.length)
        await db.batch(
          keys.map((k) => db.prepare("DELETE FROM photos WHERE id=?").bind(k)),
        );
    },
  };
}
export default {
  async fetch(req, env) {
    const u = new URL(req.url);
    if (
      !["localhost", "127.0.0.1"].includes(u.hostname) &&
      env.PUBLIC_ORIGIN &&
      u.origin !== env.PUBLIC_ORIGIN &&
      u.pathname !== "/health"
    )
      return new Response(null, { status: 403 });
    return app.fetch(req, { ...env, BUCKET: photos(env.DB) });
  },
  async scheduled(_, env) {
    if (env.GOOGLE_CLIENT_ID)
      await env.DB.prepare("DELETE FROM google_sessions WHERE expires<=?")
        .bind(Date.now())
        .run();
    const min = Math.floor(Date.now() / 60000);
    await env.DB.prepare(
      "DELETE FROM limits WHERE (name LIKE 'ip:%' OR name LIKE 'socket:%' OR name LIKE 'voice:%') AND substr(name,-8)< ?",
    )
      .bind(String(min - 60))
      .run();
  },
};
