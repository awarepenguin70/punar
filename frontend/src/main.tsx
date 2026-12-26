import { CartPage } from "./Cart";
import { ShoppingCart } from "lucide-react";
import {
  changed,
  findItem,
  count,
  command,
  rupee,
  sum,
  type Cart,
  type Store,
} from "./Products";
import { Kit, required } from "./Kit";
import { Market } from "./Market";
import { capture, intent, EngineClass } from "./voice";
import { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Flower2,
  Mic,
  Keyboard,
  House,
  Route,
  Users,
  Wallet,
  ArrowRight,
  Volume2,
  BookOpen,
  ShoppingBag,
  Scissors,
  IndianRupee,
  Globe,
  Square,
  Bookmark,
} from "lucide-react";
import { langs, labels, type Lang } from "./i18n";
import { catalog, type Hobby, type Plan } from "./catalog";
import { Art } from "./Art";
import { record } from "./audio";
import { Earn, type Account } from "./Earn";
import "./style.css";
type Resource = { title: string; query: string; video: string };
type Choices = { reply: string; options: Hobby[] };
type State = Account & {
  cart: Cart;
  page: number;
  lang: Lang;
  profile: string;
  plan: Plan | null;
  hobby: Hobby | null;
  choices: Choices | null;
  items: string[];
  done: number[];
  saved: Resource[];
};
async function request(
  path: string,
  data?: unknown,
  method = data ? "POST" : "GET",
) {
  const res = await fetch(path, {
    method,
    headers: {
      "X-Punar": "1",
      "Content-Type": data instanceof Blob ? "audio/wav" : "application/json",
    },
    body: data instanceof Blob ? data : JSON.stringify(data),
    signal: AbortSignal.timeout(105000),
  });
  if (!res.ok) throw Error(String(res.status));
  return res;
}
const json = async (path: string, data?: unknown) =>
  (await request(path, data)).json();
const enc = encodeURIComponent;
function App({
  initial,
  live,
  inventory,
}: {
  initial: State;
  live: boolean;
  inventory: Store;
}) {
  const [store, setStore] = useState(inventory),
    [paying, lock] = useState(false);
  const backPage = useRef(1);
  const [cartRevision, bump] = useState(0);

  const [paused, pause] = useState(false);
  const [speaking, speakingNow] = useState(false),
    [spoken, fromVoice] = useState(false),
    [hint, explain] = useState("");
  const [s, set] = useState(initial),
    [mode, show] = useState(""),
    [input, type] = useState(""),
    [first, keep] = useState(""),
    [busy, wait] = useState(false),
    [error, fail] = useState(false),
    [unsaved, warn] = useState(false),
    [reply, say] = useState(""),
    [audio, play] = useState(""),
    [recording, rec] = useState(false),
    [videos, list] = useState<Resource[]>([]);
  const stop = useRef<() => void>(() => {}),
    startTime = useRef(0),
    queue = useRef(Promise.resolve()),
    player = useRef<HTMLAudioElement>(null);
  const { plan, hobby, lang, page, done, items, saved } = s,
    t = labels(lang),
    cards = catalog(lang),
    locked = busy || recording || paying;
  const next = plan?.steps.findIndex((_, i) => !done.includes(i)) ?? -1;
  const step = plan?.steps[next < 0 ? plan.steps.length - 1 : next];
  const current = page === 5 ? plan?.steps.at(-1) : step;
  const query = current?.query;
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  useEffect(() => {
    let valid = true;
    list([]);
    if (query && (page === 1 || page === 5))
      json("/api/resources?lang=" + lang + "&q=" + enc(query))
        .then((v) => valid && list(v))
        .catch(() => {});
    return () => {
      valid = false;
    };
  }, [query, page, lang]);
  useEffect(() => {
    if (audio) player.current?.play().catch(() => {});
    return () => URL.revokeObjectURL(audio);
  }, [audio]);
  function update(patch: Partial<State>) {
    const data = { ...s, ...patch };
    set(data);
    queue.current = queue.current.then(async () => {
      try {
        await request("/api/state", data, "PUT");
        warn(false);
      } catch {
        warn(true);
      }
    });
  }
  function silence() {
    pause(false);
    window.speechSynthesis?.cancel();
    window.speechSynthesis?.resume();
    speakingNow(false);
    play("");
  }
  function clear() {
    silence();
    explain("");
    fromVoice(false);
    show("");
    say("");
    type("");
    fail(false);
    play("");
  }
  function go(page: number) {
    if (page === 6 && s.page !== 6) backPage.current = s.page;

    clear();
    update({ page });
    window.scrollTo(0, 0);
  }
  async function run(fn: () => Promise<void>) {
    wait(true);
    fail(false);
    try {
      await fn();
    } catch {
      fail(true);
    } finally {
      wait(false);
    }
  }
  async function listen(text: string) {
    silence();
    if (!live) {
      if (!window.speechSynthesis) {
        explain(text);
        return;
      }
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = lang + "-IN";
      utter.rate = 0.88;
      utter.onend = () => speakingNow(false);
      utter.onerror = () => {
        speakingNow(false);
        explain(text);
      };
      speakingNow(true);
      window.speechSynthesis.speak(utter);
      return;
    }
    play("");
    const res = await request("/api/voice/synthesize", {
      lang,
      text: text.slice(0, 2350),
    });
    play(URL.createObjectURL(await res.blob()));
    if (startTime.current) {
      console.info(
        JSON.stringify({
          voice_ms: Math.round(performance.now() - startTime.current),
          id: res.headers.get("X-Request-ID"),
        }),
      );
      startTime.current = 0;
    }
  }
  const read = (text: string) => (
    <button
      className="light"
      disabled={locked}
      onClick={() => run(() => listen(text))}
    >
      <Volume2 />
      {t.listen}
    </button>
  );
  function mic() {
    if (recording) {
      stop.current();
      return;
    }
    play("");
    silence();
    fromVoice(true);
    if (!live) {
      if (!EngineClass) {
        explain(t.unavailable);
        return;
      }
      try {
        stop.current = capture(
          lang,
          type,
          () => rec(false),
          () => {
            rec(false);
            explain(t.unavailable);
          },
        );
        rec(true);
      } catch {
        rec(false);
        explain(t.unavailable);
      }
      return;
    }
    startTime.current = performance.now();
    run(async () => {
      stop.current = await record((blob) => {
        rec(false);
        run(async () => {
          const a = await json("/api/voice/transcribe?lang=" + lang, blob);
          type(a.text.slice(0, 240));
        });
      });
      rec(true);
    });
  }
  const micBtn = (
    <button disabled={busy} className={recording ? "red" : ""} onClick={mic}>
      {recording ? <Square /> : <Mic />}
      {recording ? t.record : t.speak}
    </button>
  );
  const ask = (task: string, question: string, context: string) =>
    json("/api/assistant/message", {
      lang,
      task,
      question: question.slice(0, 500),
      context: context.slice(0, 500),
    });
  function setItem(i: number, value: string) {
    const p = findItem(plan?.supplies[i].name || "");
    update({
      items: items.map((v, j) => (i === j ? value : v)),
      cart: p && value !== "need" ? changed(s.cart, p.id, 0) : s.cart,
    });
  }
  function voiceCart() {
    const action = command(input);
    if (!action) return false;
    const p = findItem(input);
    const ids = plan
      ? page === 4
        ? plan.supplies.map((_, i) => i)
        : required(plan, Math.max(0, plan.steps.indexOf(current!)))
      : [];
    let cart = { ...s.cart };
    const i =
      plan?.supplies.findIndex((x) => findItem(x.name)?.id === p?.id) ?? -1;
    if (action === "cart") {
      go(6);
    } else if (action === "all" && plan) {
      for (const n of ids) {
        const item = plan.supplies[n],
          product = findItem(item.name);
        if (
          product &&
          !item.optional &&
          items[n] === "need" &&
          !cart[product.id]
        )
          cart[product.id] = 1;
      }
    } else if (p && action === "remove") {
      cart = changed(cart, p.id, 0);
    } else if (p && action === "own" && i >= 0) {
      cart = changed(cart, p.id, 0);
    } else if (p && action === "add" && i >= 0 && items[i] === "need") {
      const n = Number(
        input.match(/\b([1-9]|10)\b/)?.[1] ||
          (/two|दो|ಎರಡು|இரண்டு/i.test(input) ? 2 : 1),
      );
      cart = changed(cart, p.id, (cart[p.id] || 0) + n);
    } else {
      explain(t.voiceCart);
      run(() => listen(t.voiceCart));
      return true;
    }
    if (action !== "cart") {
      clear();
      bump((v) => v + 1);
      update({
        cart,
        items:
          action === "own" ? items.map((v, j) => (j === i ? "own" : v)) : items,
      });
    }
    const text =
      t.cart +
      " · " +
      count(cart) +
      " · " +
      t.total +
      " " +
      rupee(sum(cart, store.prices));
    explain(text);
    run(() => listen(text));
    return true;
  }
  function submit() {
    if (mode === "intro") {
      if (voiceCart()) return;
      const cmd = intent(input);
      if (
        typeof cmd === "number" &&
        (spoken || /learn|start|सीख|कलिय|ಕಲಿ|கற்க/i.test(input))
      ) {
        if (plan && hobby?.name === cards[cmd].hobby.name) {
          go(1);
          run(() => listen(step!.instruction));
          return;
        }
        choose(cards[cmd].hobby, input);
        return;
      }
      if (cmd === "sell" && !/learn|सीख|ಕಲಿ|கற்க/i.test(input)) {
        go(3);
        run(() => listen(t.store + ". " + t.newPost));
        return;
      }
      if (cmd === "resume" || cmd === "supplies") {
        if (plan) {
          go(cmd === "resume" ? 1 : 4);
          run(() =>
            listen(
              cmd === "resume"
                ? step!.instruction
                : plan.supplies
                    .filter((_, i) => items[i] === "need")
                    .map((x) => x.name)
                    .join(", ") || t.ready,
            ),
          );
          return;
        }
        if (spoken || cmd === "resume") {
          explain(t.guide);
          run(() => listen(t.guide));
          return;
        }
      }

      keep(input);
      type("");
      show("details");
      return;
    }
    run(async () => {
      if (mode === "help") {
        const a = await ask(
          "help",
          input,
          [plan?.project, current?.instruction, s.profile].join(" "),
        );
        say(a.reply);
        await listen(a.reply);
        return;
      }
      const profile = first + " / " + input;
      let choices: Choices;
      try {
        if (!live) throw Error();
        choices = await ask("discover", first, input);
      } catch {
        const index = [
          /embro|sew|कढ़|ಕಸೂ|தைய/i,
          /plant|gard|बाग|पौध|ತೋಟ|ಸಸಿ|தோட்ட|செடி/i,
          /art|rang|रंग|ರಂಗ|கோல/i,
        ].findIndex((x) => x.test(first));
        choices = {
          reply: t.offline,
          options: cards
            .sort((a, b) => Number(b.i === index) - Number(a.i === index))
            .map((c) => c.hobby),
        };
      }
      clear();
      update({ profile, choices });
      window.scrollTo(0, 0);
      if (live && choices.reply !== t.offline)
        await listen(
          choices.reply +
            " " +
            choices.options.map((o) => o.name + ". " + o.why).join(" "),
        );
    });
  }
  function choose(h: Hobby, profile = s.profile) {
    if (plan && !confirm(t.replace)) return;
    run(async () => {
      const preset = cards.find((c) => c.hobby.name === h.name);
      let result: Plan;
      try {
        result = live
          ? await ask("plan", h.name, profile || h.why)
          : preset!.plan;
      } catch (e) {
        if (!preset) throw e;
        result = preset.plan;
        fail(true);
      }
      clear();
      update({
        profile,
        page: 1,
        plan: result,
        hobby: h,
        done: [],
        items: result.supplies.map(() => "need"),
        description: "",
        choices: null,
      });
      window.scrollTo(0, 0);
      const names = required(result, 0)
        .filter((i) => !result.supplies[i].optional)
        .map((i) => result.supplies[i].name);
      if (live || spoken || (profile === input && !!input))
        await listen(
          [t.thanks, h.name, ...names, result.steps[0].instruction].join(". "),
        );
    });
  }
  const talk = (
    <button
      onClick={() => {
        clear();
        show("intro");
        window.scrollTo(0, 0);
        mic();
      }}
    >
      <Mic />
      {t.speak}
    </button>
  );
  const guide = (
    <button
      className="light"
      onClick={() => {
        const text =
          plan && step
            ? t.next + ". " + step.title + ". " + step.instruction
            : t.guide;
        explain(text);
        run(() => listen(text));
      }}
    >
      <Volume2 />
      {t.helpMe}
    </button>
  );
  const kit = (index: number) =>
    plan && (
      <Kit
        index={index}
        plan={plan}
        cart={s.cart}
        prices={store.prices}
        save={(cart) => update({ cart })}
        open={() => go(6)}
        items={items}
        setItem={setItem}
        read={read}
        t={t}
      />
    );
  const market = (seller: boolean) => (
    <Market
      key={String(seller)}
      seller={seller}
      title={plan?.project || ""}
      details={s.description}
      price={s.costs[3]}
      t={t}
      record={(entry) => update({ entries: [entry, ...s.entries] })}
    />
  );
  const form = mode && (
    <section>
      <label htmlFor="answer">{t[mode]}</label>
      {read(t[mode])}
      {plan && mode === "intro" && <small>{t.voiceCart}</small>}
      <textarea
        autoFocus
        id="answer"
        value={input}
        maxLength={240}
        placeholder={mode === "details" ? t.example : ""}
        onChange={(e) => type(e.target.value)}
      />
      <div className="row">
        {micBtn}
        <button disabled={locked || !input.trim()} onClick={submit}>
          {mode === "details" ? t.find : t.more}
          <ArrowRight />
        </button>
        <button className="light" disabled={locked} onClick={clear}>
          {t.close}
        </button>
      </div>
      {reply && <p>{reply}</p>}
      <small>{live ? t.privacy : t.browser}</small>
    </section>
  );
  const lesson = (r: Resource) => {
    const exists = saved.some(
      (x) => x.video === r.video && x.query === r.query,
    );
    return (
      <div key={r.query + r.video} className="row lesson">
        {r.video && (
          <img
            width="105"
            alt=""
            src={"https://i.ytimg.com/vi/" + r.video + "/default.jpg"}
          />
        )}
        <a
          href={
            r.video
              ? "https://www.youtube.com/watch?v=" + r.video
              : "https://www.youtube.com/results?search_query=" + enc(r.query)
          }
        >
          {r.video ? r.title : t.search + " · " + r.query} ↗
        </a>
        <button
          className="light"
          onClick={() =>
            update({
              saved: exists
                ? saved.filter(
                    (x) => x.video !== r.video || x.query !== r.query,
                  )
                : [...saved, r],
            })
          }
        >
          <Bookmark />
          {exists ? t.remove : t.save}
        </button>
      </div>
    );
  };
  const nav = [House, Route, Users, Wallet],
    names = ["home", "journey", "community", "earn"];
  const progress = plan && (
    <>
      <progress value={done.length} max={plan.steps.length} />
      <small>
        {done.length} / {plan.steps.length} · {t.done}
      </small>
    </>
  );
  const actions = (
    <div className="actions">
      {[BookOpen, ShoppingBag, Scissors, IndianRupee].map((Icon, i) => (
        <button key={i} onClick={() => go([1, 4, 5, 3][i])}>
          <Icon />
          {t[["learn", "shop", "create", "sell"][i]]}
        </button>
      ))}
    </div>
  );
  const options = s.choices?.options ?? cards.map((c) => c.hobby);
  return (
    <>
      <header>
        <div className="row">
          <button className="logo" disabled={locked} onClick={() => go(0)}>
            <Flower2 />
            punar
          </button>
          <span className="tag">{t.tag}</span>
          <label className="language">
            <Globe size={19} />
            <select
              aria-label="Language"
              disabled={locked}
              value={lang}
              onChange={(e) => {
                const l = e.target.value as Lang;
                const local = cards.find(
                  (c) => c.plan.project === plan?.project,
                );
                clear();
                update({
                  lang: l,
                  choices: null,
                  ...(local
                    ? {
                        plan: catalog(l)[local.i].plan,
                        hobby: catalog(l)[local.i].hobby,
                      }
                    : {}),
                });
              }}
            >
              {Object.entries(langs).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <button
            disabled={locked}
            className="cartButton"
            onClick={() => go(6)}
          >
            <ShoppingCart />
            {t.cart} ({count(s.cart)})
          </button>
        </div>
      </header>
      <main>
        <div role="status" className="status">
          {speaking && (
            <>
              <button
                className="light"
                onClick={() => {
                  if (paused) window.speechSynthesis.resume();
                  else window.speechSynthesis.pause();
                  pause(!paused);
                }}
              >
                {paused ? t.resume : t.pause}
              </button>
              <button onClick={silence}>{t.stop}</button>
            </>
          )}
          {hint && (
            <div>
              {hint}
              <button
                className="light"
                onClick={() => {
                  silence();
                  explain("");
                }}
              >
                {t.close}
              </button>
            </div>
          )}
          {busy && t.wait}
          {error && t.error}
          {unsaved && <button onClick={() => update({})}>{t.saveErr}</button>}
          {audio && (
            <div className="row">
              <audio ref={player} src={audio} controls />
              <button onClick={() => play("")}>{t.close}</button>
            </div>
          )}
        </div>
        {form}
        <fieldset disabled={locked}>
          {(page === 0 || (page === 1 && !plan)) && (
            <>
              {!mode && !s.choices && (
                <section className="hero">
                  <div>
                    <strong>{plan ? t.welcome : t.hello}</strong>
                    <h1>{plan ? plan.project : t.ask}</h1>
                    {plan ? (
                      <>
                        {progress}
                        <p>
                          {next < 0 ? t.done : t.next + " · " + step?.title}
                        </p>
                        <button onClick={() => go(1)}>
                          {t.journey}
                          <ArrowRight />
                        </button>
                        {talk}
                        {read(step!.instruction)}
                      </>
                    ) : (
                      <>
                        <p>{t.intro}</p>
                        <div className="row">
                          {talk}
                          <button
                            className="light"
                            onClick={() => show("intro")}
                          >
                            <Keyboard />
                            {t.type}
                          </button>
                        </div>
                      </>
                    )}
                    {guide}
                    {!live && (
                      <small>{EngineClass ? t.browser : t.unavailable}</small>
                    )}
                  </div>
                  <div className="heroart">
                    <Art
                      i={
                        cards.find((c) => c.hobby.name === hobby?.name)?.i ?? 0
                      }
                    />
                  </div>
                </section>
              )}
              {plan && actions}
              {!mode && (
                <>
                  <div className="row spread">
                    <h2>{t.explore}</h2>
                    {s.choices && (
                      <button
                        className="light"
                        onClick={() => {
                          type(first || s.profile.split(" / ")[0]);
                          show("intro");
                        }}
                      >
                        {t.edit}
                      </button>
                    )}
                  </div>
                  {s.choices && (
                    <p>
                      {s.choices.reply} {read(s.choices.reply)}
                    </p>
                  )}
                  <div className="grid">
                    {options.map((h, i) => (
                      <article key={i}>
                        {!s.choices && (
                          <div className={"art a" + i}>
                            <Art i={i} />
                          </div>
                        )}
                        <div className="pad">
                          <h3>{h.name}</h3>
                          <small>
                            {h.level} · {h.time}
                          </small>
                          <p>{h.why}</p>
                          <details>
                            <summary>
                              {t.material} · {t.learn}
                            </summary>
                            {h.start}
                            <p>{h.idea}</p>
                            <a
                              href={
                                "https://www.youtube.com/results?search_query=" +
                                enc(h.query)
                              }
                            >
                              {t.search} ↗
                            </a>
                            {read(h.name + ". " + h.why + " " + h.start)}
                          </details>
                          <button className="light" onClick={() => choose(h)}>
                            {t.start}
                            <ArrowRight />
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                </>
              )}
            </>
          )}
          {plan && [1, 4, 5].includes(page) && (
            <>
              <small>{hobby?.name}</small>
              <h1>{plan.project}</h1>
              {progress}
              {actions}
              {page === 4 ? (
                <>
                  {kit(-1)}
                  <button onClick={() => go(1)}>{t.continue}</button>
                </>
              ) : (
                current && (
                  <>
                    <section className="mint">
                      <strong>
                        {page === 5 ? t.create : next < 0 ? t.done : t.next}
                      </strong>
                      <h2>{current.title}</h2>
                      <p>{current.instruction}</p>
                      <p>
                        {current.minutes} {t.min}{" "}
                        {plan.supplies.length === 0 && current.needs}
                      </p>
                      {read(current.instruction)}
                      {talk}
                      {live && (
                        <button
                          className="light"
                          onClick={() => {
                            show("help");
                            window.scrollTo(0, 0);
                          }}
                        >
                          <Mic />
                          {t.help}
                        </button>
                      )}
                      {page === 5 && (
                        <button onClick={() => go(3)}>
                          {t.sell}
                          <ArrowRight />
                        </button>
                      )}
                    </section>
                    {kit(plan.steps.indexOf(current))}
                    {(videos.length
                      ? videos
                      : [
                          {
                            title: current.query,
                            query: current.query,
                            video: "",
                          },
                        ]
                    ).map(lesson)}
                    <a
                      href={
                        "https://www.udemy.com/courses/search/?q=" +
                        enc((hobby?.name || "") + " " + langs[lang])
                      }
                    >
                      {t.course} ↗
                    </a>
                    <small>{t.courseHint}</small>
                    {/language|english|भाषा|ಭಾಷೆ|மொழி/i.test(
                      hobby?.name || "",
                    ) && <a href="https://www.duolingo.com/">Duolingo ↗</a>}
                    {plan.steps.map((x, i) => (
                      <div key={i} className="step">
                        <label>
                          <input
                            type="checkbox"
                            checked={done.includes(i)}
                            onChange={(e) =>
                              update({
                                done: e.target.checked
                                  ? [...done, i]
                                  : done.filter((j) => j !== i),
                              })
                            }
                          />
                          {i + 1}. {x.title}
                        </label>
                        <details>
                          <summary>
                            {x.minutes} {t.min}
                          </summary>
                          {x.instruction}
                          {plan.supplies.length ? kit(i) : <p>{x.needs}</p>}
                          {read(x.instruction)}
                          {lesson({
                            title: x.query,
                            query: x.query,
                            video: "",
                          })}
                        </details>
                      </div>
                    ))}
                    {saved.length > 0 && (
                      <>
                        <h2>{t.saved}</h2>
                        {saved.map(lesson)}
                      </>
                    )}
                  </>
                )
              )}
            </>
          )}
          {page === 6 && (
            <CartPage
              key={cartRevision}
              store={store}
              cart={s.cart}
              lang={lang}
              t={t}
              save={(cart) => update({ cart })}
              talk={talk}
              read={read}
              back={() => go(plan ? backPage.current : 0)}
              lock={lock}
              post={async (url, data) => {
                await queue.current;
                return json(url, data);
              }}
              complete={(r) => {
                setStore({ ...store, history: [r, ...store.history] });
                set({ ...s, cart: {} });
              }}
            />
          )}
          {page === 2 && (
            <>
              <h1>{t.community}</h1>
              {market(false)}
              <p>{t.group}</p>
              {cards.map(({ hobby: h }, i) => (
                <div key={i}>
                  <a
                    href={
                      "https://www.google.com/search?q=" +
                      enc(h.name + " workshops near me " + langs[lang])
                    }
                  >
                    {h.name} ↗
                  </a>
                </div>
              ))}
            </>
          )}
          {page === 3 && (
            <Earn
              shop={market(true)}
              t={t}
              s={s}
              update={update}
              read={read}
              generate={(price) =>
                run(async () => {
                  if (plan)
                    update({
                      description: live
                        ? (
                            await ask(
                              "description",
                              plan.project + " " + price,
                              plan.business,
                            )
                          ).reply
                        : (
                            plan.project +
                            " · " +
                            price +
                            " · " +
                            plan.business
                          ).slice(0, 500),
                    });
                })
              }
            />
          )}
          <footer>
            <small>{t.privacy}</small>
            <button
              className="light"
              onClick={() => {
                if (confirm(t.reset + "?"))
                  run(async () => {
                    await queue.current;
                    await request("/api/state", undefined, "DELETE");
                    location.reload();
                  });
              }}
            >
              {t.reset}
            </button>
          </footer>
        </fieldset>
      </main>
      <nav>
        {nav.map((Icon, i) => (
          <button
            key={i}
            disabled={locked}
            aria-current={(page > 3 ? 1 : page) === i ? "page" : undefined}
            onClick={() => go(i)}
          >
            <Icon />
            {t[names[i]]}
          </button>
        ))}
      </nav>
    </>
  );
}
const root = createRoot(document.getElementById("root")!);
Promise.all([json("/api/state"), json("/health")])
  .then(async ([s, h]) => [s, h, await json("/api/shop")])
  .then(([s, h, inventory]) =>
    root.render(<App initial={s} live={h.voice} inventory={inventory} />),
  )
  .catch(() =>
    root.render(
      <button onClick={() => location.reload()}>
        Retry · फिर कोशिश करें · ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ · மீண்டும் முயலுங்கள்
      </button>,
    ),
  );
