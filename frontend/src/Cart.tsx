import { useState, type ReactNode } from "react";
import { Minus, Plus, ShoppingBag, CheckCircle } from "lucide-react";
import {
  byId,
  changed,
  ProductImage,
  sum,
  rupee,
  type Cart,
  type Store,
  type Receipt,
} from "./Products";
import type { Lang } from "./i18n";

type Proof = {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
};
type Order = { key: string; id: string; amount: number };
type Gateway = new (opts: Record<string, unknown>) => { open: () => void };
function gateway() {
  return (window as Window & { Razorpay?: Gateway }).Razorpay;
}
async function load() {
  if (gateway()) return;
  await new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve();
    script.onerror = () => reject(Error());
    document.head.appendChild(script);
  });
}
async function pay(order: Order, description: string) {
  const Razorpay = gateway();
  if (!Razorpay || !order.key.startsWith("rzp_test_")) throw Error();
  return new Promise<Proof | null>((resolve) => {
    const checkout = new Razorpay({
      key: order.key,
      amount: order.amount,
      currency: "INR",
      order_id: order.id,
      name: "punar",
      description,
      theme: { color: "#154f40" },
      handler: (proof: Proof) => resolve(proof),
      modal: { ondismiss: () => resolve(null) },
    });
    checkout.open();
  });
}
export function CartPage({
  cart,
  store,
  lang,
  t,
  save,
  talk,
  read,
  back,
  post,
  complete,
  lock,
}: {
  cart: Cart;
  store: Store;
  lang: Lang;
  t: Record<string, string>;
  save: (c: Cart) => void;
  talk: ReactNode;
  read: (x: string) => ReactNode;
  back: () => void;
  post: (url: string, data: unknown) => Promise<any>;
  complete: (r: Receipt) => void;
  lock: (value: boolean) => void;
}) {
  const [review, check] = useState(false),
    [receipt, show] = useState<Receipt | null>(null),
    [msg, notice] = useState(""),
    [pending, keep] = useState<Proof | null>(null);
  const total = sum(cart, store.prices),
    local = store.mode === "local";
  const summary = Object.entries(cart)
    .map(([id, n]) => byId(id).name(lang) + " × " + n)
    .join(", ");
  async function submit() {
    lock(true);
    notice(t.wait);
    let proof = pending;
    try {
      const body = { cart, amount: total, simulate: local };
      if (!local && !proof) {
        await load();
        const order = await post("/api/shop/order", body);
        proof = await pay(order, t.testMode + " · " + t.kit);
        if (!proof) {
          notice(t.cancelled);
          return;
        }
        keep(proof);
      }
      const result = local
        ? await post("/api/shop/order", body)
        : await post("/api/shop/verify", proof);
      const r = { ...result, cart, amount: total, stamp: Date.now() / 1000 };
      show(r);
      complete(r);
      check(false);
      notice("");
      keep(null);
    } catch {
      notice(proof ? t.pending : t.failed);
    } finally {
      lock(false);
      window.scrollTo(0, 0);
    }
  }
  return (
    <>
      <button className="light" onClick={back}>
        ← {t.continue}
      </button>
      {receipt && !total ? (
        <section className="mint">
          <CheckCircle />
          <h2>{receipt.status === "verified" ? t.verified : t.simulated}</h2>
          <strong>{rupee(receipt.amount)}</strong>
          <p>{t.noMoney}</p>
          <button onClick={back}>{t.continue}</button>
        </section>
      ) : (
        <>
          <div className="row spread cartHead">
            <h1>{review ? t.review : t.cart}</h1>
            {!review && talk}
          </div>
          <div role="status">{msg}</div>
          <p className="notice">
            {local
              ? t.localCheckout
              : store.mode === "invalid"
                ? t.invalid
                : t.testMode}{" "}
            {t.noMoney}
          </p>
          {total > 0 ? (
            <>
              <section className="basket">
                {Object.entries(cart).map(([id, n]) => {
                  const p = byId(id),
                    name = p.name(lang);
                  return (
                    <div key={id} className="line" data-product={id}>
                      <ProductImage id={id} />
                      <div>
                        <b>{name}</b>
                        <small>
                          {p.pack} · {rupee(store.prices[id])} × {n}
                        </small>
                      </div>
                      <strong>{rupee(store.prices[id] * n)}</strong>
                      {!review && (
                        <div className="controls">
                          <button
                            disabled={n === 1}
                            aria-label={t.less + " " + name}
                            onClick={() => save(changed(cart, id, n - 1))}
                          >
                            <Minus />
                          </button>
                          <b>{n}</b>
                          <button
                            disabled={n === 10}
                            aria-label={t.moreQty + " " + name}
                            onClick={() => save(changed(cart, id, n + 1))}
                          >
                            <Plus />
                          </button>
                          <button
                            className="light"
                            onClick={() => save(changed(cart, id, 0))}
                          >
                            {t.remove}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
                <div className="bill">
                  <b>{t.total}</b>
                  <strong>{rupee(total)}</strong>
                </div>
                {read(
                  summary +
                    ". " +
                    t.total +
                    " " +
                    rupee(total) +
                    ". " +
                    t.noMoney,
                )}
                {!review ? (
                  <button
                    className="wide reviewButton"
                    disabled={store.mode === "invalid"}
                    onClick={() => {
                      check(true);
                      window.scrollTo(0, 0);
                    }}
                  >
                    {t.review} · {rupee(total)}
                  </button>
                ) : (
                  <>
                    <button
                      className="wide"
                      onClick={submit}
                      aria-label={
                        (pending ? t.retryVerify : local ? t.simulate : t.pay) +
                        " · " +
                        rupee(total)
                      }
                    >
                      {pending ? (
                        t.retryVerify
                      ) : local ? (
                        t.simulate
                      ) : (
                        <>
                          <span className="fullLabel">{t.pay}</span>
                          <span className="shortLabel">{t.payShort}</span>
                        </>
                      )}{" "}
                      · {rupee(total)}
                    </button>
                    {!pending && (
                      <button
                        className="light"
                        onClick={() => {
                          check(false);
                          notice("");
                        }}
                      >
                        {t.editPost}
                      </button>
                    )}
                  </>
                )}
              </section>
            </>
          ) : (
            <p>{t.emptyCart}</p>
          )}
          {!review && (
            <div>
              <p>{t.voiceCart}</p>
            </div>
          )}
        </>
      )}
      {store.history.length > 0 && (
        <section>
          <h2>
            <ShoppingBag /> {t.orders}
          </h2>
          {store.history.map((r) => (
            <details key={r.id}>
              <summary>
                {new Date(r.stamp * 1000).toLocaleDateString(lang + "-IN")} ·{" "}
                {rupee(r.amount)} ·{" "}
                {r.status === "verified" ? t.verified : t.simulated}
              </summary>
              {Object.entries(r.cart).map(([id, n]) => (
                <p key={id}>
                  {byId(id).name(lang)} × {n}
                </p>
              ))}
              <small>{r.id}</small>
            </details>
          ))}
        </section>
      )}
    </>
  );
}
