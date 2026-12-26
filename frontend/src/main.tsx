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
function App({ initial, live }: { initial: State; live: boolean }) {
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
    locked = busy || recording;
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
  function clear() {
    show("");
    say("");
    type("");
    fail(false);
    play("");
  }
  function go(page: number) {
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
  const read = (text: string) =>
    live && (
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
  function submit() {
    if (mode === "intro") {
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
  function choose(h: Hobby) {
    if (plan && !confirm(t.replace)) return;
    run(async () => {
      const preset = cards.find((c) => c.hobby.name === h.name);
      let result: Plan;
      try {
        result = live
          ? await ask("plan", h.name, s.profile || h.why)
          : preset!.plan;
      } catch (e) {
        if (!preset) throw e;
        result = preset.plan;
        fail(true);
      }
      show("");
      play("");
      update({
        page: 1,
        plan: result,
        hobby: h,
        done: [],
        items: result.supplies.map(() => "need"),
        description: "",
        choices: null,
      });
      window.scrollTo(0, 0);
      if (live) await listen(result.reply + " " + result.steps[0].instruction);
    });
  }
  const form = mode && (
    <section>
      <label htmlFor="answer">{t[mode]}</label>
      {read(t[mode])}
      <textarea
        autoFocus
        id="answer"
        value={input}
        maxLength={240}
        placeholder={mode === "details" ? t.example : ""}
        onChange={(e) => type(e.target.value)}
      />
      <div className="row">
        {live && micBtn}
        <button disabled={locked || !input.trim()} onClick={submit}>
          {mode === "details" ? t.find : t.more}
          <ArrowRight />
        </button>
        <button className="light" disabled={locked} onClick={clear}>
          {t.close}
        </button>
      </div>
      {reply && <p>{reply}</p>}
      <small>{live ? t.privacy : t.offline}</small>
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
        </div>
      </header>
      <main>
        <div role="status" className="status">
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
                        {read(step!.instruction)}
                      </>
                    ) : (
                      <>
                        <p>{t.intro}</p>
                        {!live && <small>{t.offline}</small>}
                        <div className="row">
                          {live && (
                            <button
                              onClick={() => {
                                show("intro");
                                mic();
                              }}
                            >
                              <Mic />
                              {t.speak}
                            </button>
                          )}
                          <button
                            className={live ? "light" : ""}
                            onClick={() => show("intro")}
                          >
                            <Keyboard />
                            {t.type}
                          </button>
                        </div>
                      </>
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
                  <h2>{t.shop}</h2>
                  {plan.supplies.map((x, i) => (
                    <section key={i}>
                      <h3>
                        {x.name} × {x.quantity}
                      </h3>
                      <p>
                        {x.optional ? t.optional : t.essential} · {x.purpose}
                      </p>
                      <div className="row">
                        <select
                          aria-label={x.name}
                          value={items[i]}
                          onChange={(e) =>
                            update({
                              items: items.map((v, j) =>
                                j === i ? e.target.value : v,
                              ),
                            })
                          }
                        >
                          {["need", "own", "bought"].map((k) => (
                            <option value={k} key={k}>
                              {t[k]}
                            </option>
                          ))}
                        </select>
                        <a href={"https://www.amazon.in/s?k=" + enc(x.name)}>
                          Amazon.in ↗
                        </a>
                        {read(x.name + " " + x.purpose)}
                      </div>
                    </section>
                  ))}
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
                        {current.minutes} {t.min} · {current.needs}
                      </p>
                      {read(current.instruction)}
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
                          <p>{x.needs}</p>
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
          {page === 2 && (
            <>
              <h1>{t.community}</h1>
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
  .then(([s, h]) => root.render(<App initial={s} live={h.voice} />))
  .catch(() =>
    root.render(
      <button onClick={() => location.reload()}>
        Retry · फिर कोशिश करें · ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ · மீண்டும் முயலுங்கள்
      </button>,
    ),
  );
