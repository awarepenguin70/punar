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
  subject,
}: {
  plan: Plan;
  index: number;
  items: string[];
  setItem: (i: number, k: string) => void;
  t: Record<string, string>;
  read: (s: string) => ReactNode;
  subject: string;
}) {
  const ids =
    index < 0 ? plan.supplies.map((_, i) => i) : required(plan, index);
  if (!ids.length) return null;
  const essential = ids.filter((i) => !plan.supplies[i].optional);
  const missing = essential.filter((i) => items[i] === "need");
  const words = missing.map((i) => plan.supplies[i].name).join(", ");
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
        {missing.length ? t.thanks : t.ready}{" "}
        {read(missing.length ? t.thanks + " " + words : t.ready)}
      </p>
      {ids.map((i) => {
        const x = plan.supplies[i],
          q = encodeURIComponent(subject + " " + x.name);
        return (
          <div className="supply" key={i}>
            <div className="row">
              <div>
                <b>
                  {x.name} × {x.quantity}
                </b>
                <small>
                  {x.optional ? t.optional : t.essential} · {x.purpose}
                </small>
              </div>
              <select
                value={items[i]}
                aria-label={x.name}
                onChange={(e) => setItem(i, e.target.value)}
              >
                {["need", "own", "bought"].map((k) => (
                  <option key={k} value={k}>
                    {t[k]}
                  </option>
                ))}
              </select>
            </div>
            {items[i] === "need" && (
              <details>
                <summary>
                  {t.buy} · {x.name}
                </summary>
                <small>{t.checkout}</small>
                <div className="row">
                  <a href={"https://www.amazon.in/s?k=" + q}>Amazon.in ↗</a>
                  <a href={"https://www.meesho.com/search?q=" + q}>Meesho ↗</a>
                </div>
              </details>
            )}
          </div>
        );
      })}
    </section>
  );
}
