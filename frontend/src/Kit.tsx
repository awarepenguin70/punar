import {
  changed,
  findItem,
  ProductImage,
  rupee,
  sum,
  type Cart,
} from "./Products";
import type { Plan } from "./catalog";
import type { ReactNode } from "react";
import { ShoppingBag } from "lucide-react";
export function required(plan: Plan, index: number) {
  const ids = plan.steps[index]?.supply_ids;
  const valid = ids?.filter((n, i) => plan.supplies[n] && ids.indexOf(n) === i);
  return valid?.length || ids?.length === 0
    ? valid!
    : plan.supplies.map((_, i) => i);
}
export function Kit({
  plan,
  index,
  items,
  setItem,
  t,
  read,
  cart,
  save,
  prices,
  open,
}: {
  plan: Plan;
  index: number;
  items: string[];
  setItem: (i: number, k: string) => void;
  t: Record<string, string>;
  read: (s: string) => ReactNode;
  cart: Cart;
  save: (cart: Cart) => void;
  prices: Cart;
  open: () => void;
}) {
  const ids =
    index < 0 ? plan.supplies.map((_, i) => i) : required(plan, index);
  if (!ids.length) return null;
  const essential = ids.filter((i) => !plan.supplies[i].optional);
  const missing = essential.filter((i) => items[i] === "need");
  const words = missing
    .filter((i) => !cart[findItem(plan.supplies[i].name)?.id ?? ""])
    .map((i) => {
      const x = plan.supplies[i];
      const p = findItem(x.name);
      return x.name + " " + (p ? rupee(prices[p.id]) : t.noStock);
    })
    .join(", ");
  const extra: Cart = {};
  for (const i of missing) {
    const p = findItem(plan.supplies[i].name);
    if (p && !cart[p.id]) extra[p.id] = 1;
  }
  const add = sum(extra, prices);
  return (
    <section className="kit">
      <div className="row">
        <ShoppingBag />
        <h3>{index < 0 ? t.shop : t.kit}</h3>
        <b>
          {essential.length - missing.length} / {essential.length}
        </b>
      </div>
      <p>
        {!missing.length ? t.ready : words ? t.thanks : t.inBasket}{" "}
        {read(
          !missing.length
            ? t.ready
            : !words
              ? t.inBasket
              : [
                  t.demo,
                  words,
                  t.quoted + " " + rupee(add),
                  t.afterAdd + " " + rupee(sum({ ...cart, ...extra }, prices)),
                ].join(". "),
        )}
      </p>
      <small className="demoLabel">{t.demo}</small>
      {add > 0 && (
        <small>
          {t.afterAdd} · {rupee(sum({ ...cart, ...extra }, prices))}
        </small>
      )}
      {add > 0 && (
        <button
          className="wide"
          aria-label={t.addAll + " · " + rupee(add)}
          onClick={() => save({ ...cart, ...extra })}
        >
          <span className="fullLabel">
            {t.addAll} · {rupee(add)}
          </span>
          <span className="shortLabel">
            {t.kitShort} · {rupee(add)}
          </span>
        </button>
      )}
      {ids.map((i) => {
        const x = plan.supplies[i],
          p = findItem(x.name);
        return (
          <div className="supply" data-product={p?.id} key={i}>
            <div className="skurow">
              {p && <ProductImage id={p.id} />}
              <div>
                <b>{x.name}</b>
                <small>
                  {p?.pack || x.quantity} ·{" "}
                  {x.optional ? t.optional : t.essential}
                </small>
              </div>
              {p && <strong>{rupee(prices[p.id])}</strong>}
            </div>
            <small>{x.purpose}</small>
            <div className="row">
              <select
                aria-label={x.name}
                value={items[i]}
                onChange={(e) => setItem(i, e.target.value)}
              >
                {["need", "own", "bought"].map((k) => (
                  <option key={k} value={k}>
                    {t[k]}
                  </option>
                ))}
              </select>
              {items[i] === "need" &&
                (p ? (
                  cart[p.id] ? (
                    <button className="inCart" onClick={open}>
                      ✓ {t.inCart} ({cart[p.id]})
                    </button>
                  ) : (
                    <button onClick={() => save(changed(cart, p.id, 1))}>
                      + {t.add}
                    </button>
                  )
                ) : (
                  <small>{t.noStock}</small>
                ))}
            </div>
          </div>
        );
      })}
      {Object.keys(cart).length > 0 && (
        <button className="wide" onClick={open}>
          <ShoppingBag />
          {t.cart} · {rupee(sum(cart, prices))}
        </button>
      )}
    </section>
  );
}
