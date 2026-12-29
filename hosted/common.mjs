const encoder = new TextEncoder(),
  bytes = (s) => encoder.encode(s).length;
const fail = (status) => {
  throw problem(status);
};
const check = (v, status = 400) => {
  if (!v) fail(status);
};
const str = (s, max = 500) => {
  check(typeof s === "string" && s.trim() && s.length <= max);
  return s.trim();
};
const nextID = () => crypto.randomUUID().replaceAll("-", "");
const ok = (x = { ok: true }, headers = {}) => Response.json(x, { headers });
const sql = (db, s, ...args) => db.prepare(s).bind(...args);
const hash = async (text) =>
  Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(text))),
    (x) => x.toString(16).padStart(2, "0"),
  ).join("");
async function reserve(db, name, cost, limit) {
  check(Number.isSafeInteger(cost) && cost > 0 && cost <= limit, 429);
  const result = await sql(
    db,
    `INSERT INTO limits(name,used) VALUES(?,?)
 ON CONFLICT(name) DO UPDATE SET used=used+excluded.used
 WHERE used+excluded.used<=? RETURNING used`,
    name,
    cost,
    limit,
  ).first();
  check(result, 429);
}
function valid(v, s, root) {
  if (s.$ref) return valid(v, root.$defs[s.$ref.split("/").pop()], root);
  if (s.anyOf) return s.anyOf.some((c) => valid(v, c, root));
  if (s.enum) return s.enum.includes(v);
  switch (s.type) {
    case "object":
      if (s.patternProperties)
        return (
          !!v &&
          typeof v === "object" &&
          !Array.isArray(v) &&
          Object.keys(v).length <= (s.maxProperties ?? 11) &&
          Object.entries(v).every(([key, value]) =>
            Object.entries(s.patternProperties).some(
              ([pattern, spec]) =>
                new RegExp(pattern).test(key) && valid(value, spec, root),
            ),
          )
        );
      return (
        !!v &&
        typeof v === "object" &&
        !Array.isArray(v) &&
        (s.required || []).every((k) => Object.hasOwn(v, k)) &&
        Object.entries(v).every(
          ([k, x]) =>
            Object.hasOwn(s.properties, k) && valid(x, s.properties[k], root),
        )
      );
    case "array":
      return (
        Array.isArray(v) &&
        v.length >= (s.minItems || 0) &&
        v.length <= (s.maxItems || 50) &&
        v.every((x) => valid(x, s.items, root))
      );
    case "string":
      return (
        typeof v === "string" &&
        (!s.pattern || new RegExp(s.pattern).test(v)) &&
        v.length <= (s.maxLength || 500) &&
        v.trim().length >= (s.minLength || 0)
      );
    case "integer":
      return (
        Number.isSafeInteger(v) &&
        v >= (s.minimum ?? 0) &&
        v <= (s.maximum ?? 1e8)
      );
    case "boolean":
      return typeof v === "boolean";
    case "null":
      return v === null;
    default:
      return false;
  }
}

export function problem(status) {
  const code =
    {
      400: "BAD_REQUEST",
      401: "SESSION_REQUIRED",
      403: "FORBIDDEN",
      404: "NOT_FOUND",
      409: "CONFLICT",
      413: "TOO_LARGE",
      422: "INVALID_INPUT",
      429: "LIMIT_REACHED",
      502: "INVALID_UPSTREAM",
      503: "UNAVAILABLE",
      504: "TIMEOUT",
    }[status] || "INTERNAL_ERROR";
  return Response.json(
    { error: { code, retryable: [502, 503, 504].includes(status) } },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}
export {
  encoder,
  bytes,
  fail,
  check,
  str,
  nextID,
  ok,
  sql,
  hash,
  reserve,
  valid,
};
