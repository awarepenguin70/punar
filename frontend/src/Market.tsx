import { useState, useEffect } from "react";
import type { ReactNode } from "react";
import type { Lang } from "./i18n";
import type { Entry } from "./Earn";
type Product = {
  id: string;
  title: string;
  details: string;
  price: number;
  photo: boolean;
  mine: boolean;
  sold: boolean;
  requests: { id: string; message: string; reply: string }[];
};
const root = "/api/market";
async function api(path = "", data?: unknown, method = data ? "POST" : "GET") {
  const r = await fetch(root + path, {
    method,
    headers: { "X-Punar": "1", "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!r.ok) throw Error();
  return r.json();
}
async function resize(file: File) {
  if (file.size > 12000000) throw Error();
  const bitmap = await createImageBitmap(file);
  const ratio = Math.min(1, 800 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width * ratio;
  canvas.height = bitmap.height * ratio;
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.75);
}
type T = Record<string, string>;
function LocalListing({
  id,
  lang,
  t,
  read,
}: {
  id: string;
  lang: Lang;
  t: T;
  read: (text: string) => ReactNode;
}) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  async function translate() {
    setBusy(true);
    setFailed(false);
    try {
      const result = await api("/" + id + "/translate?lang=" + lang, {});
      setText(result.text);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div aria-live="polite">
      {text ? (
        <section className="mint">
          <strong>{t.machineTranslation}</strong>
          <p>{text}</p>
          {read(text)}
        </section>
      ) : (
        <>
          <button disabled={busy} className="light" onClick={translate}>
            {busy ? t.wait : t.translateListing}
          </button>
          {failed && <p>{t.translationFailed}</p>}
        </>
      )}
    </div>
  );
}
export function Market({
  lang,
  live,
  read,
  t,
  seller,
  title,
  details,
  price,
  record,
}: {
  lang: Lang;
  live: boolean;
  read: (text: string) => ReactNode;
  t: T;
  seller: boolean;
  title: string;
  details: string;
  price: number;
  record: (e: Entry) => void;
}) {
  const [rows, set] = useState<Product[]>([]),
    [busy, wait] = useState(false),
    [msg, say] = useState(""),
    [photo, pic] = useState(""),
    [preview, review] = useState(false),
    [draft, edit] = useState({ title, details, price: price / 100 }),
    [open, toggle] = useState(false);
  async function run(action: () => Promise<void>, notice = "") {
    wait(true);
    say("");
    try {
      await action();
      say(notice);
    } catch {
      say(t.error);
    } finally {
      wait(false);
    }
  }
  const load = async () => set(await api());
  useEffect(() => {
    run(load);
  }, [seller]);
  const change = async (path: string, data?: unknown, method?: string) => {
    await api(path, data, method);
    await load();
  };
  const send = (path: string, label: string) => (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const text = new FormData(e.currentTarget).get("text");
        run(() => change(path, { text }), t.sent);
      }}
    >
      <label>
        {label}
        <textarea required maxLength={500} name="text" />
      </label>
      <small>{t.private}</small>
      <button>{t.send}</button>
    </form>
  );
  const rowsHere = rows.filter((p) => !seller || p.mine);
  return (
    <section id="market">
      <div className="row spread">
        <h2>{seller ? t.store : t.market}</h2>
        <button disabled={busy} className="light" onClick={() => run(load)}>
          {t.refresh}
        </button>
      </div>
      <small>
        {location.hostname.endsWith(".pages.dev") ||
        location.hostname === "punar-live.tastysunflower512.chatgpt.site"
          ? t.visible
          : t.local}
      </small>
      <div role="status">{busy ? t.wait : msg}</div>
      <fieldset disabled={busy}>
        {seller && !open && (
          <button
            onClick={() => {
              edit({ title, details, price: price / 100 });
              toggle(true);
              say("");
            }}
          >
            {t.newPost}
          </button>
        )}
        {seller && open && (
          <div className="listing">
            {photo && <img className="product" src={photo} alt={draft.title} />}
            {!preview ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  review(true);
                }}
              >
                <label>
                  {t.photo}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      pic("");
                      if (f) run(async () => pic(await resize(f)));
                    }}
                  />
                </label>
                <label>
                  {t.product}
                  <input
                    required
                    maxLength={100}
                    value={draft.title}
                    onChange={(e) => edit({ ...draft, title: e.target.value })}
                  />
                </label>
                <label>
                  {t.amount} ₹
                  <input
                    type="number"
                    required
                    min=".01"
                    max="1000000"
                    step=".01"
                    value={draft.price || ""}
                    onChange={(e) => edit({ ...draft, price: +e.target.value })}
                  />
                </label>
                <label>
                  {t.description}
                  <textarea
                    maxLength={500}
                    required
                    value={draft.details}
                    onChange={(e) =>
                      edit({ ...draft, details: e.target.value })
                    }
                  />
                </label>
                <button>{t.preview}</button>
                <button
                  type="button"
                  className="light"
                  onClick={() => {
                    toggle(false);
                    pic("");
                  }}
                >
                  {t.close}
                </button>
              </form>
            ) : (
              <>
                <h3>
                  {draft.title} · ₹{draft.price}
                </h3>
                <p>{draft.details}</p>
                <p>{t.visible}</p>
                <button
                  onClick={() =>
                    run(async () => {
                      await api("", {
                        ...draft,
                        price: Math.round(draft.price * 100),
                        photo: photo.split(",")[1] || "",
                      });
                      toggle(false);
                      review(false);
                      pic("");
                      await load();
                    }, t.published)
                  }
                >
                  {t.publish}
                </button>
                <button className="light" onClick={() => review(false)}>
                  {t.editPost}
                </button>
                <div>
                  <button
                    className="light"
                    onClick={() =>
                      run(
                        async () =>
                          navigator.clipboard.writeText(
                            draft.title +
                              " · ₹" +
                              draft.price +
                              "\n" +
                              draft.details,
                          ),
                        t.copied,
                      )
                    }
                  >
                    {t.copy}
                  </button>
                  <a href="https://www.facebook.com/marketplace/create/item">
                    Facebook Marketplace ↗
                  </a>
                  <small>{t.manual}</small>
                </div>
              </>
            )}
          </div>
        )}
        {!seller && !rowsHere.length && !busy && <p>{t.empty}</p>}
        {rowsHere.map((p) => (
          <article className="listing" key={p.id}>
            {p.photo && (
              <img
                className="product"
                src={root + "/" + p.id + "/photo"}
                alt={p.title}
                loading="lazy"
              />
            )}
            <h3>
              {p.title} · ₹{p.price / 100}
            </h3>
            <p>{p.details}</p>
            {live && !p.sold && (
              <LocalListing
                key={p.id + lang}
                id={p.id}
                lang={lang}
                t={t}
                read={read}
              />
            )}
            {!!p.sold && <b>{t.sold}</b>}
            {!!p.mine ? (
              <div className="row">
                {!p.sold && (
                  <button
                    onClick={() => {
                      if (confirm(t.confirmSale + " ₹" + p.price / 100 + "?"))
                        run(async () => {
                          await api("/" + p.id + "/sold", {}, "POST");
                          record({
                            kind: "sale",
                            date: new Date().toLocaleDateString("sv-SE"),
                            note: p.title,
                            amount: p.price,
                          });
                          await load();
                        }, t.sold);
                    }}
                  >
                    {t.mark}
                  </button>
                )}
                <button
                  className="light"
                  onClick={() => {
                    if (confirm(t.remove + " " + p.title + "?"))
                      run(() => change("/" + p.id, undefined, "DELETE"));
                  }}
                >
                  {t.remove}
                </button>
              </div>
            ) : (
              !p.sold &&
              !p.requests.length && (
                <details>
                  <summary>{t.inquire}</summary>
                  {send("/" + p.id + "/ask", t.inquire)}
                </details>
              )
            )}
            {p.requests.map((q) => (
              <div key={q.id}>
                <p>
                  <strong>{t.inquire}</strong> · {q.message}
                </p>
                {q.reply ? (
                  <p>
                    {t.respond} · {q.reply}
                  </p>
                ) : !!p.mine ? (
                  send("/" + q.id + "/reply", t.respond)
                ) : (
                  <small>{t.sent}</small>
                )}
              </div>
            ))}
          </article>
        ))}
      </fieldset>
    </section>
  );
}
