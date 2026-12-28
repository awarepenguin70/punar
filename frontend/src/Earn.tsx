import { practice } from "./practice";
import React from "react";
import type { Plan } from "./catalog";
export type Entry = {
  kind: "sale" | "expense";
  amount: number;
  note: string;
  date: string;
};
export type Account = {
  entries: Entry[];
  description: string;
  costs: number[];
};
const money = (n: number) =>
  "₹" + (n / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 });
export function Earn({
  shop,
  t,
  s,
  update,
  read,
  generate,
}: {
  shop: React.ReactNode;
  t: Record<string, string>;
  s: Account & { plan: Plan | null };
  update: (p: Partial<Account>) => void;
  read: (x: string) => React.ReactNode;
  generate: (price: string) => void;
}) {
  const { plan, costs, entries, description } = s,
    cost = costs[0] + costs[1] + costs[2],
    price = money(costs[3]);
  const total = (k: string) =>
    entries.reduce((n, x) => n + (x.kind === k ? x.amount : 0), 0);
  return (
    <>
      <h1>{t.earn}</h1>
      {shop}
      {plan && (
        <section className="mint">
          <h2>{plan.project}</h2>
          {plan.business}
          <p>{plan.packaging}</p>
          {read(plan.business + " " + plan.packaging)}
        </section>
      )}
      <section>
        <h2>{t.price}</h2>
        <div className="fields">
          {["material", "pack", "labour", "amount"].map((k, i) => (
            <label key={i}>
              {t[k]}
              <input
                type="number"
                min="0"
                max="1000000"
                step=".01"
                defaultValue={costs[i] / 100}
                onChange={(e) => {
                  if (e.target.validity.valid)
                    update({
                      costs: costs.map((n, j) =>
                        i === j ? Math.round(+e.target.value * 100) : n,
                      ),
                      description: "",
                    });
                }}
              />
            </label>
          ))}
        </div>
        <p>
          {t.cost} · {costs.slice(0, 3).map(money).join(" + ")} = {money(cost)}
        </p>
        <b>
          {t.margin} · {price} − {money(cost)} = {money(costs[3] - cost)}
        </b>
        {plan && (
          <>
            <p>
              <button onClick={() => generate(price)}>{t.listing}</button>
            </p>
            {description && (
              <>
                <textarea
                  aria-label={t.listing}
                  value={description}
                  maxLength={500}
                  onChange={(e) => update({ description: e.target.value })}
                />
                {!practice && (
                  <a
                    href={
                      "https://wa.me/?text=" + encodeURIComponent(description)
                    }
                  >
                    WhatsApp ↗
                  </a>
                )}
              </>
            )}
          </>
        )}
        <p>{t.tip}</p>
        {!practice && <a href="https://supplier.meesho.com/">Meesho ↗</a>}
      </section>
      <section>
        <h2>{t.ledger}</h2>
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault();
            const f = e.currentTarget,
              d = new FormData(f);
            update({
              entries: [
                {
                  kind: d.get("kind") as Entry["kind"],
                  amount: Math.round(Number(d.get("amount")) * 100),
                  note: String(d.get("note")),
                  date: new Date().toLocaleDateString("sv-SE"),
                },
                ...entries,
              ],
            });
            f.reset();
          }}
        >
          <select name="kind" aria-label={t.ledger}>
            <option value="sale">{t.sale}</option>
            <option value="expense">{t.expense}</option>
          </select>
          <input
            name="amount"
            type="number"
            aria-label="₹"
            placeholder="₹"
            required
            min=".01"
            step=".01"
            max="1000000"
          />
          <input
            name="note"
            aria-label={t.note}
            placeholder={t.note}
            maxLength={120}
          />
          <button>{t.save}</button>
        </form>
        <p>
          {t.balance} · {money(total("sale"))} − {money(total("expense"))} ={" "}
          {money(total("sale") - total("expense"))}
        </p>
        {entries.map((x, i) => (
          <div key={i}>
            {x.date} · {x.note} · {t[x.kind]} {money(x.amount)}{" "}
            <button
              className="light"
              onClick={() =>
                update({ entries: entries.filter((_, j) => i !== j) })
              }
            >
              {t.remove}
            </button>
          </div>
        ))}
      </section>
      <h2>{t.money}</h2>
      <p>{t.safe}</p>
      {read(t.safe)}
      <a href="https://www.npci.org.in/what-we-do/upi/faqs">NPCI · UPI ↗</a>
    </>
  );
}
