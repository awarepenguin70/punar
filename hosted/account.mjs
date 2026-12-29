import { createRemoteJWKSet, jwtVerify } from "jose";
import { check, hash, nextID, ok, sql, str } from "./common.mjs";

// Google Identity Services ID tokens. Trust only Google's pinned JWKS URL.
// https://developers.google.com/identity/gsi/web/guides/verify-google-id-token
const googleKeys = createRemoteJWKSet(
  new URL("https://www.googleapis.com/oauth2/v3/certs"),
);
async function verify(jwt, client, nonce) {
  const { payload: c } = await jwtVerify(jwt, googleKeys, {
    issuer: ["accounts.google.com", "https://accounts.google.com"],
    audience: client,
    algorithms: ["RS256"],
    maxTokenAge: "10m",
    requiredClaims: ["exp", "iat", "sub", "nonce"],
    currentDate: new Date(Date.now()),
  });
  check(
    c.aud === client &&
      (!c.azp || c.azp === client) &&
      c.nonce === nonce &&
      typeof c.sub === "string" &&
      c.sub.length > 0 &&
      c.sub.length <= 255,
    401,
  );
  return hash("google:" + c.sub);
}
const attrs = "; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=";
export async function account(req, env, guest) {
  const token = req.headers
    .get("cookie")
    ?.match(/(?:^|;\s*)__Host-account=([a-f0-9]{64})(?:;|$)/)?.[1];
  if (!token) return null;
  const id = await hash(token + guest);
  const row = await sql(
    env.DB,
    "SELECT owner FROM google_sessions WHERE id=? AND expires>?",
    id,
    Date.now(),
  ).first();
  return row ? { id, owner: row.owner } : null;
}
export async function login(req, env, path, guest, active, b) {
  const client = env.GOOGLE_CLIENT_ID;
  if (path === "/api/account" && req.method === "GET")
    return ok({ signedIn: !!active, clientId: client || null });
  check(req.method === "POST", 405);
  if (path === "/api/account/logout") {
    if (active)
      await sql(
        env.DB,
        "DELETE FROM google_sessions WHERE id=?",
        active.id,
      ).run();
    const response = ok({}, { "Set-Cookie": "__Host-account=" + attrs + "0" });
    // Never reopen a previous visitor's lessons on a shared device.
    if (active)
      response.headers.append(
        "Set-Cookie",
        "__Host-punar=" + nextID() + nextID() + attrs + "31536000",
      );
    return response;
  }
  check(client && !active, 403);
  if (path === "/api/account/challenge") {
    const nonce = nextID() + nextID();
    await sql(
      env.DB,
      "INSERT OR REPLACE INTO google_sessions VALUES(?,?,?)",
      "challenge:" + guest,
      nonce,
      Date.now() + 600000,
    ).run();
    return ok({ nonce });
  }
  check(path === "/api/account/google", 404);
  const challenge = await sql(
    env.DB,
    "DELETE FROM google_sessions WHERE id=? AND expires>? RETURNING owner",
    "challenge:" + guest,
    Date.now(),
  ).first();
  check(challenge, 401);
  let owner;
  try {
    owner = await verify(str(b.credential, 8192), client, challenge.owner);
  } catch (e) {
    if (e instanceof Response) throw e;
    check(false, 401);
  }
  const token = nextID() + nextID(),
    ttl = 86400 * 7;
  await sql(
    env.DB,
    "INSERT INTO google_sessions VALUES(?,?,?)",
    await hash(token + guest),
    owner,
    Date.now() + ttl * 1000,
  ).run();
  return ok({}, { "Set-Cookie": "__Host-account=" + token + attrs + ttl });
}
