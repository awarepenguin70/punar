import { WelcomePage } from "./WelcomePage";
import { AccountMenu, type AccountStatus } from "./AccountMenu";
import { PassionRail } from "./PassionRail";
import { starter } from "./starters";
import { purpose, narrator } from "./purpose";
import { dictate } from "./speechStream";
import { journey, savedLearner } from "./journey";
import { useInterview } from "./useInterview";
import * as learner from "./learner";
import { welcome, accepts } from "./welcome";
import personas from "./personas.json";
import { request, json } from "./api/client";
import { assistant } from "./api/assistant";
import { practice, recorded } from "./practice";
import { localCommand } from "./i18n";
import { renderedControls, usePointer, orient, ordinal, locate } from "./coach";
import {
  LessonVideo,
  videoCommand,
  demonstrations,
  type VideoHandle,
} from "./LessonVideo";
import { flushSync } from "react-dom";
import { Diagram } from "./Diagram";
import {
  preference,
  preferences,
  tasks,
  isWait,
  isResume,
  isDiscover,
  isDone,
  languageRequest,
} from "./guidance";
import { useConversation } from "./conversation";
import {
  asksPrice,
  asksMaterials,
  quick,
  destination,
  destinations,
  hobbies,
} from "./commands";
import { products } from "./Products";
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
import { materialList, Kit, required } from "./Kit";
import { Market } from "./Market";
import { capture, intent, EngineClass } from "./voice";
import { useState, useEffect, useRef } from "react";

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
export type State = Account & {
  cart: Cart;
  page: number;
  lang: Lang;
  profile: string;
  plan: Plan | null;
  part?: number;
  hobby: Hobby | null;
  choices: Choices | null;
  items: string[];
  done: number[];
  saved: Resource[];
};
const enc = encodeURIComponent;
const voiceLabels: Record<string, string[]> = {
  en: ["Connecting…", "Reconnecting…", "Mute", "Unmute", "Listening…"],
  hi: ["जुड़ रहे हैं…", "फिर जुड़ रहे हैं…", "माइक बंद", "माइक चालू", "सुन रही हूँ…"],
  kn: ["ಸಂಪರ್ಕಿಸಲಾಗುತ್ತಿದೆ…", "ಮರುಸಂಪರ್ಕ…", "ಮೈಕ್ ಆಫ್", "ಮೈಕ್ ಆನ್", "ಕೇಳುತ್ತಿದ್ದೇನೆ…"],
  ta: ["இணைக்கிறது…", "மீண்டும் இணைக்கிறது…", "மைக் ஆஃப்", "மைக் ஆன்", "கேட்கிறேன்…"],
  bn: ["সংযোগ হচ্ছে…", "আবার সংযোগ হচ্ছে…", "মাইক বন্ধ", "মাইক চালু", "শুনছি…"],
  gu: ["જોડાઈ રહ્યું છે…", "ફરી જોડાઈ રહ્યું છે…", "માઇક બંધ", "માઇક ચાલુ", "સાંભળું છું…"],
  ml: ["ബന്ധിപ്പിക്കുന്നു…", "വീണ്ടും ബന്ധിപ്പിക്കുന്നു…", "മൈക്ക് ഓഫ്", "മൈക്ക് ഓൺ", "കേൾക്കുന്നു…"],
  mr: ["जोडत आहे…", "पुन्हा जोडत आहे…", "माइक बंद", "माइक चालू", "ऐकत आहे…"],
  or: ["ଯୋଡ଼ୁଛି…", "ପୁଣି ଯୋଡ଼ୁଛି…", "ମାଇକ୍ ବନ୍ଦ", "ମାଇକ୍ ଚାଲୁ", "ଶୁଣୁଛି…"],
  pa: ["ਜੁੜ ਰਿਹਾ ਹੈ…", "ਮੁੜ ਜੁੜ ਰਿਹਾ ਹੈ…", "ਮਾਈਕ ਬੰਦ", "ਮਾਈਕ ਚਾਲੂ", "ਸੁਣ ਰਹੀ ਹਾਂ…"],
  te: ["కలుపుతోంది…", "మళ్లీ కలుపుతోంది…", "మైక్ ఆఫ్", "మైక్ ఆన్", "వింటున్నాను…"],
};
export function App({
  account,
  realtime,
  personalized,
  initial,
  live,
  inventory,
}: {
  account: AccountStatus | null;
  initial: State;
  live: boolean;
  realtime: boolean;
  personalized: boolean;
  inventory: Store;
}) {
  const [store, setStore] = useState(inventory),
    [paying, lock] = useState(false);
  useEffect(() => setStore(inventory), [inventory]);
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
    copy = journey(lang),
    cards = catalog(lang),
    locked = busy || recording || paying;
  const next = plan?.steps.findIndex((_, i) => !done.includes(i)) ?? -1;
  const step = plan?.steps[next < 0 ? plan.steps.length - 1 : next];
  const current = page === 5 ? plan?.steps.at(-1) : step;
  const [access, setAccess] = useState(preferences);
  function adjust(patch: Partial<typeof access>) {
    const options = { ...access, ...patch };
    setAccess(options);
    try {
      localStorage.setItem("punar-access", JSON.stringify(options));
    } catch {}
  }
  const [storyOpen, openStory] = useState(location.hash === "#purpose");
  useEffect(() => {
    document.documentElement.dataset.size = String(access.size);
    if (player.current)
      player.current.playbackRate = storyOpen
        ? Math.min(0.9, access.speed)
        : access.speed;
  }, [access, audio, storyOpen]);
  const profile = savedLearner(s.profile);
  const presetIndex = profile
    ? -1
    : cards.findIndex((c) => c.plan.project === plan?.project);
  const parts = tasks(step);
  const section = Math.max(0, Math.min(s.part ?? 0, parts.length - 1));
  const instruction = parts[section] || step?.instruction || "";
  const lessonText = (i: number, j = 0, concise = true) => {
    const x = plan?.steps[i];
    if (!x) return t.done;
    const chunks = tasks(x);
    if (concise) return chunks[j] || x.instruction;
    return [
      x.title,
      chunks.length > 1 ? t.part + " " + (j + 1) + " / " + chunks.length : "",
      chunks[j] || x.instruction,
    ]
      .filter(Boolean)
      .join(". ");
  };
  function savePart(part: number) {
    update({ part, page: 1 });
  }
  const lastDone = plan?.steps[done.at(-1) ?? -1];
  const ownedNames =
    plan?.supplies.filter((_, i) => items[i] === "own").map((x) => x.name) ??
    [];
  const ownership = ownedNames.length
    ? t.own + " · " + ownedNames.join(", ")
    : "";
  const [returning, setReturning] = useState(!!initial.plan);
  const returningNow =
    returning &&
    plan &&
    next >= 0 &&
    (page === 0 || page === 1) &&
    !mode &&
    !s.choices;
  const recap = [
    t.welcome,
    lastDone ? t.lastTime + " · " + lastDone.title : plan?.project,
    ownership,
    t.next + " · " + step?.title,
  ]
    .filter(Boolean)
    .join(". ")
    .replace(/([!?.।])\. /g, "$1 ");
  const summary = plan
    ? [
        plan.project,
        lastDone ? t.lastTime + " · " + lastDone.title : "",
        next >= 0 ? lessonText(next, section, false) : t.done,
      ]
        .filter(Boolean)
        .join(". ")
    : "";
  function advance() {
    if (!plan || next < 0) return;
    if (section + 1 < parts.length) savePart(section + 1);
    else update({ done: [...done, next] });
    window.scrollTo(0, 0);
  }
  function changeLanguage(l: Lang) {
    const local = cards[presetIndex];
    clear();
    update({
      lang: l,
      choices: null,
      ...(local
        ? { plan: catalog(l)[local.i].plan, hobby: catalog(l)[local.i].hobby }
        : {}),
    });
  }
  const videoRef = useRef<VideoHandle>(null);
  const videoLesson = plan && current ? plan.steps.indexOf(current) : -1;
  const videoPart = page === 1 && next >= 0 ? section : 0;
  const pool = demonstrations[presetIndex]?.[videoLesson];
  const tutorial = pool?.[videoPart] ?? pool?.[0];
  const query = current
    ? [current.query, tutorial && tasks(current)[videoPart]]
        .filter(Boolean)
        .join(" ")
        .slice(0, 480)
    : "";
  const requestKey = JSON.stringify([query, lang, tutorial]);
  const [resolved, resolveVideos] = useState("");
  const pending = !!tutorial && !!query && resolved !== requestKey;
  const matches = videos.filter(
    (v) => resolved === requestKey && v.query === query,
  );
  const visualOnly = !!tutorial && !matches.length;
  const videoIds = visualOnly ? [tutorial] : matches.map((v) => v.video);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  useEffect(() => {
    let valid = true;
    list([]);
    resolveVideos("");
    if (query && (page === 1 || page === 5))
      json(
        "/api/resources?lang=" +
          lang +
          "&q=" +
          enc(query) +
          "&demo=" +
          (tutorial || ""),
      )
        .catch(() => [])
        .then((v) => {
          if (valid) {
            list(v);
            resolveVideos(requestKey);
          }
        });
    return () => {
      valid = false;
    };
  }, [query, page, lang, tutorial]);
  useEffect(() => {
    if (audio) {
      if (practice) player.current?.scrollIntoView({ block: "center" });
      player.current?.play().catch(() => {});
    }
    return () => URL.revokeObjectURL(audio);
  }, [audio]);
  function update(patch: Partial<State>) {
    if (patch.plan || patch.done) setReturning(false);
    remember(null);
    transcript("");
    const data = { ...s, ...patch };
    if (
      (patch.done && patch.done.join() !== done.join()) ||
      (patch.plan &&
        patch.lang === undefined &&
        patch.plan.project !== plan?.project)
    )
      data.part = patch.part ?? 0;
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
    player.current?.pause();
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
    if (page !== s.page) history.current.push(s.page);
    editCommand(false);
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
  async function listen(text: string, voiceId?: string) {
    silence();
    const recording = recorded(lang, text);
    if (recording) {
      if (audio === recording && player.current) {
        play(recording);
        player.current.currentTime = 0;
        void player.current.play().catch(() => explain(text));
      } else play(recording);
      return;
    }
    if (!live) {
      if (!window.speechSynthesis) {
        explain(text);
        return;
      }
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = lang + "-IN";
      utter.rate =
        0.88 * (storyOpen ? Math.min(0.9, access.speed) : access.speed);
      if (storyOpen)
        utter.voice =
          window.speechSynthesis
            .getVoices()
            .find(
              (v) =>
                v.lang.startsWith(lang + "-") &&
                /\b(male|rishi|daniel|david|alex|ravi)\b/i.test(v.name),
            ) ?? null;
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
      speaker: voiceId ?? speaker,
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
  const read = (text: string, voiceId?: string) => (
    <button
      className="light"
      disabled={locked}
      onClick={() => run(() => listen(text, voiceId))}
    >
      <Volume2 />
      {t.listen}
    </button>
  );
  const dictation = useRef<AbortController | null>(null);
  useEffect(() => {
    const cancel = () => dictation.current?.abort();
    const visibility = () => {
      if (document.hidden) cancel();
    };
    document.addEventListener("visibilitychange", visibility);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      cancel();
    };
  }, [mode, page]);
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
          true,
        );
        rec(true);
      } catch {
        rec(false);
        explain(t.unavailable);
      }
      return;
    }
    if (realtime) {
      const controller = new AbortController();
      dictation.current = controller;
      wait(true);
      explain("");
      void dictate(lang, controller.signal, type, (end) => {
        stop.current = () => {
          rec(false);
          wait(true);
          end();
        };
        wait(false);
        rec(true);
      })
        .catch((e) => {
          if (!controller.signal.aborted)
            explain(
              e.name === "NotAllowedError" ? copy.microphone : t.voiceFailed,
            );
        })
        .finally(() => {
          if (dictation.current === controller) {
            dictation.current = null;
            rec(false);
            wait(false);
          }
        });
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
  const ask = assistant(lang);
  function setItem(i: number, value: string) {
    const p = findItem(plan?.supplies[i].name || "");
    update({
      items: items.map((v, j) => (i === j ? value : v)),
      cart: p && value !== "need" ? changed(s.cart, p.id, 0) : s.cart,
    });
  }
  function submit() {
    if (mode === "intro") {
      const words = localCommand(input, lang);
      if (
        command(words) ||
        (plan && (asksMaterials(words) || asksPrice.test(words)))
      ) {
        run(() => navigate(input));
        return;
      }
      if (
        live &&
        personalized &&
        (learner.justPassion(input) || learner.delegatesChoice(input))
      ) {
        clear();
        answerByText(input);
        return;
      }
      const cmd = intent(localCommand(input, lang));
      if (
        typeof cmd === "number" &&
        (spoken ||
          localCommand(input, lang) !== input ||
          /learn|start|सीख|कलिय|ಕಲಿ|கற்க/i.test(input))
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
                : materialList(plan, Math.max(0, next), items, s.cart, t, lang)
                    .words,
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
    suggest(-1);
    run(async () => {
      const preset = cards.find((c) => c.hobby.name === h.name);
      let result: Plan;
      try {
        result = preset?.plan ?? (await ask("plan", h.name, profile || h.why));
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
  const [heard, transcript] = useState(""),
    [entry, editCommand] = useState(false),
    [draft, write] = useState("");
  const [previous, remember] = useState<State | null>(null);
  const history = useRef<number[]>([]);
  const voiceExample =
    page === 6 ? t.voiceCart : plan ? t.voiceActive : t.voiceExample;
  function undoAction() {
    if (!previous) return;
    clear();
    update(previous);
    remember(null);
    bump((n) => n + 1);
    transcript("");
    window.scrollTo(0, 0);
  }
  async function navigate(
    text: string,
    turn?: {
      signal: AbortSignal;
      forced: string;
      say: (message: string, prompt?: string) => void;
    },
  ) {
    text = text.trim().slice(0, 240);
    if (!text) return;
    silence();
    transcript(text);
    editCommand(false);
    write("");
    fail(false);
    explain("");
    const context = JSON.stringify({
      screen: destinations[page],
      controls: Object.keys(renderedControls(page)),
      focus: document
        .querySelector<HTMLElement>("[data-pointed]")
        ?.innerText.slice(0, 65),
      part: section + 1,
      instruction: instruction.slice(0, 85),
      project: plan?.project?.slice(0, 45),
      step: current?.title.slice(0, 60),
      cart: s.cart,
      supplies: plan?.supplies.map((x) => findItem(x.name)?.id).filter(Boolean),
    });
    let actions =
      turn?.forced === "confirm"
        ? pendingCart.current
        : turn?.forced
          ? ([
              { action: turn.forced === "offer" ? "all" : turn.forced },
            ] as ReturnType<typeof quick>)
          : quick(localCommand(text, lang));
    if (!actions.length && live) {
      try {
        const response = await ask("navigate", text, context, turn?.signal);
        turn?.signal.throwIfAborted();
        if (response.reply) {
          if (
            response.target &&
            Object.hasOwn(renderedControls(page), response.target) &&
            locate(response.target)
          )
            pointTo(response.target);
          if (turn) turn.say(response.reply, "guidance");
          else {
            explain(response.reply);
            await listen(response.reply);
          }
          return;
        }
        actions = response.actions;
      } catch {
        actions = [];
      }
    }
    turn?.signal.throwIfAborted();
    if (!actions.length) {
      const fallback = intent(localCommand(text, lang));
      if (command(text) === "cart" && !/except|without|छोड़/i.test(text))
        actions = [{ action: "cart" }];
      else if (fallback === "resume") actions = [{ action: "read" }];
      else if (fallback === "sell") actions = [{ action: "earn" }];
      else if (fallback === "supplies") actions = [{ action: "supplies" }];
    }
    const feedback = async (message: string, prompt?: string) => {
      if (turn) {
        turn.say(message, prompt);
        return;
      }
      explain(message);
      try {
        await listen(message);
      } catch {
        fail(true);
      }
    };
    const retry = async () => {
      if (!turn) {
        editCommand(true);
        write(text);
      }
      if (turn) {
        turn.say(t.tryAgain + " " + screenHint(), screenPrompt());
        return;
      }
      await feedback(t.tryAgain + " " + voiceExample);
    };
    const firstAction = actions[0]?.action;
    if (!actions.length || actions.some((a) => a.action === "unknown")) {
      await retry();
      return;
    }
    if (firstAction === "undo") {
      if (previous) {
        undoAction();
        turn?.say(t.voiceDone);
      } else await retry();
      return;
    }
    if (firstAction === "close" && (mode || entry)) {
      clear();
      return;
    }
    if (firstAction === "close" && page === 0 && s.choices) {
      clear();
      update({ choices: null });
      return;
    }
    if (firstAction === "close") {
      const detail =
        document.querySelector<HTMLDetailsElement>("main details[open]");
      if (detail) {
        detail.open = false;
        clear();
        return;
      }
    }
    const craft = hobbies.indexOf(firstAction);
    if (craft >= 0 && hobby?.name !== cards[craft].hobby.name) {
      suggest(-1);
      if (actions.length !== 1) {
        await retry();
        return;
      }
      if (plan && turn && turn.forced !== firstAction) {
        turn.say(cards[craft].hobby.name + ". " + t.replace, firstAction);
        return;
      }
      if (plan && !turn && !confirm(t.replace)) return;
      const preset = cards[craft];
      const nextState = {
        profile: text,
        page: 1,
        plan: preset.plan,
        hobby: preset.hobby,
        done: [],
        items: preset.plan.supplies.map(() => "need"),
        description: "",
        choices: null,
      };
      clear();
      if (turn && videoCommand(text.toLowerCase(), false) === "play") {
        flushSync(() => update(nextState));
        remember(s);
        transcript(text);
        history.current.push(page);
        turn.say(videoRef.current?.execute("play") || t.videoError, "finish");
        return;
      }
      update(nextState);
      remember(s);
      transcript(text);
      history.current.push(page);
      window.scrollTo(0, 0);
      if (turn) {
        turn.say(craft === 0 ? t.coachStart : preset.plan.project, "supplies");
        return;
      }
      await feedback(
        [
          t.thanks,
          preset.hobby.name,
          ...(craft === 0 ? [t.scrap] : []),
          ...required(preset.plan, 0)
            .filter((i) => !preset.plan.supplies[i].optional)
            .map((i) => preset.plan.supplies[i].name),
          preset.plan.steps[0].instruction,
        ].join(". "),
        "supplies",
      );
      return;
    }
    let target = page,
      cart = { ...s.cart },
      owned = [...items],
      completed = [...done],
      message = "",
      changedCart = false,
      back = false;
    for (const a of actions) {
      const action = hobbies.includes(a.action) ? "lesson" : a.action;
      const dest = destination(action);
      if (dest !== undefined) {
        if ([1, 4, 5].includes(dest) && !plan) {
          await retry();
          return;
        }
        target = dest;
        message =
          [
            t.home,
            step?.title,
            t.community,
            t.earn,
            t.shop,
            plan?.project,
            t.cart,
          ][dest] || t.voiceDone;
        if (dest === 1 && step) message = lessonText(next, section, !!turn);
        continue;
      }
      if (action === "close" || action === "back") {
        back = true;
        target = history.current.at(-1) ?? (page === 6 && plan ? 1 : 0);
        message = [
          t.home,
          t.journey,
          t.community,
          t.earn,
          t.shop,
          t.create,
          t.cart,
        ][target];
        continue;
      }
      if (action === "read" || action === "help") {
        message = plan ? lessonText(next, section, !!turn) : voiceExample;
        if (plan) target = 1;
        continue;
      }
      if (action === "complete" && plan && next >= 0) {
        completed = Array.from(new Set([...done, next]));
        target = 1;
        message =
          t.done +
          ". " +
          (plan.steps.find((_, i) => !completed.includes(i))?.title ||
            plan.project);
        continue;
      }
      if (action === "all" && plan) {
        const { extra } = materialList(
          plan,
          Math.max(0, next),
          owned,
          cart,
          t,
          lang,
        );
        if (!Object.keys(extra).length) {
          target = 4;
          continue;
        }
        Object.assign(cart, extra);
        changedCart = true;
        continue;
      }
      const product = products.find((p) => p.id === a.item);
      if (!product || !["own", "add", "remove"].includes(action)) {
        await retry();
        return;
      }
      const id = product.id,
        i = plan?.supplies.findIndex((x) => findItem(x.name)?.id === id) ?? -1;
      if (action === "own" && i >= 0) {
        owned[i] = "own";
        cart = changed(cart, id, 0);
      } else if (action === "remove" && cart[id]) cart = changed(cart, id, 0);
      else if (
        action === "add" &&
        (i < 0 || owned[i] === "need") &&
        (cart[id] || 0) + (a.quantity || 1) <= 10
      )
        cart = changed(cart, id, (cart[id] || 0) + (a.quantity || 1));
      else {
        await retry();
        return;
      }
      message =
        product.name(lang) +
        " · " +
        (action === "own" ? t.own : action === "remove" ? t.remove : t.inCart);
      changedCart = true;
    }
    if (
      turn &&
      (!turn.forced || turn.forced === "offer") &&
      sum(cart, store.prices) > sum(s.cart, store.prices)
    ) {
      pendingCart.current = actions;
      const additions = products
        .filter((p) => (cart[p.id] || 0) > (s.cart[p.id] || 0))
        .map((p) => p.name(lang) + " × " + (cart[p.id] - (s.cart[p.id] || 0)));
      turn.say(
        [
          t.demo,
          ...additions,
          t.quoted +
            " " +
            rupee(sum(cart, store.prices) - sum(s.cart, store.prices)),
          t.afterAdd + " " + rupee(sum(cart, store.prices)),
        ].join(". "),
        "confirm",
      );
      return;
    }
    if ((changedCart || target === 6) && firstAction !== "own") {
      const lines = products
        .filter((p) => cart[p.id])
        .map((p) => p.name(lang) + " × " + cart[p.id]);
      message = [
        message,
        ...(!turn || firstAction === "cart" ? lines : []),
        t.total + " " + rupee(sum(cart, store.prices)),
      ]
        .filter(Boolean)
        .join(". ");
    }
    if (back) history.current.pop();
    else if (target !== page) history.current.push(page);
    if (target === 6 && page !== 6) backPage.current = page;
    clear();
    update({
      page: target,
      cart,
      items: owned,
      done: completed,
      ...(target === 0 ? { choices: null } : {}),
    });
    if (changedCart || completed.length !== done.length) remember(s);
    if (changedCart) bump((v) => v + 1);
    transcript(text);
    window.scrollTo(0, 0);
    let prompt = "";
    if (plan && (turn || firstAction === "supplies" || firstAction === "own")) {
      const index = plan.steps.findIndex((_, i) => !completed.includes(i));
      if (target === 6 && firstAction !== "own") {
        message +=
          ". " + (store.mode === "local" ? t.localCheckout : t.testMode);
        prompt = "lesson";
      } else if (changedCart && firstAction !== "own") prompt = "cart";
      else if (index < 0 && target === 1) prompt = "earn";
      else if (target === 4 || firstAction === "own") {
        const { words, extra } = materialList(
          plan,
          Math.max(0, index),
          owned,
          cart,
          t,
          lang,
        );
        const canAdd = Object.keys(extra).length > 0;
        const firstList =
          page !== 4 && firstAction === "supplies" && canAdd && !turn?.forced;
        const quote = canAdd && asksPrice.test(localCommand(text, lang));
        message = [
          firstAction === "own" &&
            (lang === "en" ? "Got it. I’ve marked that as yours" : message),
          words,
          firstList &&
            !quote &&
            lang === "en" &&
            "Tell me what you already have, or say ‘continue’.",
          quote && t.demo,
          quote && t.quoted + " " + rupee(sum(extra, store.prices)),
        ]
          .filter(Boolean)
          .join(". ");
        prompt = quote
          ? "all"
          : canAdd && turn?.forced === "supplies"
            ? "offer"
            : lang === "en" && canAdd && firstAction === "supplies"
              ? "materials"
              : "lesson";
      } else if (target === 1 || firstAction === "read") {
        if (completed.length !== done.length && index >= 0)
          message = t.done + ". " + lessonText(index);
        prompt = "finish";
      } else if (target === 5) prompt = "earn";
      else if (target === 0) prompt = "lesson";
      else if (target === 3) message += ". " + t.coachPrice;
    }
    if (turn && target === 2) message = practice ? t.group : t.coachMarket;
    if (turn && target === 3 && !plan) message = t.earn + ". " + t.coachPrice;
    await feedback(message || voiceExample, prompt);
  }
  const pendingCart = useRef<ReturnType<typeof quick>>([]);
  const [waiting, setWaiting] = useState(false);
  const waitingRef = useRef(false);
  function standby(value: boolean) {
    waitingRef.current = value;
    setWaiting(value);
  }
  const proposed = useRef("");
  const lastReply = useRef("");
  const guideVoice = welcome(lang);
  const {
    profileDraft,
    setCandidateKind,
    pendingQuestion,
    typedAnswer,
    typeAnswer,
    readyToStart,
    resetInterview,
    interview,
    promptLearner,
  } = useInterview(lang, !!plan, proposed, lastReply, startProfile);
  const interviewing =
    !!(profileDraft.passion || pendingQuestion) &&
    page === 0 &&
    !mode &&
    !s.choices;
  async function startProfile(signal: AbortSignal) {
    const profile = JSON.stringify(profileDraft);
    const name = profileDraft.passion + " · " + profileDraft.kind;
    explain(learner.preparing(lang));
    try {
      const backup = starter(profileDraft, lang, cards);
      // The assistant client already bounds the full request, including regeneration.
      const result: Plan = await ask("plan", name, profile, signal).catch(
        (error) => {
          signal.throwIfAborted();
          if (!backup) throw error;
          return backup;
        },
      );
      signal.throwIfAborted();
      if (
        result.project.trim().toLowerCase() ===
        profileDraft.passion.toLowerCase()
      )
        result.project = name;
      const hobby: Hobby = {
        name: profileDraft.passion,
        why: result.reply,
        level: profileDraft.experience,
        start: result.steps[0].needs,
        idea: result.business,
        query: result.steps[0].query,
        time: result.steps[0].minutes + " " + t.min,
      };
      resetInterview();
      clear();
      history.current.push(page);
      update({
        profile,
        page: 1,
        plan: result,
        hobby,
        choices: null,
        done: [],
        items: result.supplies.map(() => "need"),
        description: "",
      });
      remember(s);
      proposed.current = "finish";
      const first = tasks(result.steps[0])[0] || result.steps[0].instruction;
      return (lastReply.current = first + " " + t.coachDone);
    } catch {
      signal.throwIfAborted();
      return promptLearner(
        profileDraft,
        lang === "en"
          ? "I couldn’t load the lesson. Say ‘start’ to retry, or tell me a different goal."
          : t.tryAgain + " " + guideVoice.start,
      );
    }
  }
  function answerByText(text: string) {
    run(async () => {
      const reply = await interview(text, new AbortController().signal);
      if (readyToStart && accepts.test(learner.clean(text).toLowerCase()))
        explain(reply);
      else explain("");
    });
  }
  function startFromCard(h: Hobby) {
    if (!live || !personalized) {
      choose(h);
      return;
    }
    startTopic(h.name);
  }
  function startTopic(name: string) {
    clear();
    setCandidateKind("");
    editCommand(false);
    if (s.choices) update({ choices: null });
    promptLearner({ ...learner.empty, passion: name });
    window.scrollTo(0, 0);
  }
  const discovery = useRef(0);
  const [suggestion, suggest] = useState(-1);
  function followUp(name: string) {
    if (realtime && name === "finish") {
      proposed.current = name;
      return "";
    }
    return nextQuestion(name);
  }
  const nextQuestion = (name: string) => {
    proposed.current = name;
    if (hobbies.includes(name) || name === "materials") return "";
    return (
      (
        {
          supplies: t.askKit,
          offer: t.askAdd,
          all: t.askAdd,
          cart: t.askCart,
          lesson:
            lang === "en" && page === 4
              ? "Shall we go back to your lesson?"
              : t.askLesson,
          earn: t.askEarn,
          finish: t.coachDone,
          confirm: t.confirmAdd,
        } as Record<string, string>
      )[name] || t.askOther
    );
  };
  const [point, pointTo] = useState("");
  const screenPrompt = () =>
    page === 6
      ? plan
        ? "lesson"
        : ""
      : page === 4
        ? "lesson"
        : page === 1 && plan
          ? next < 0
            ? "earn"
            : "finish"
          : page === 5
            ? "earn"
            : page === 0 && plan
              ? "lesson"
              : "";
  function screenHint() {
    if (page === 6)
      return count(s.cart)
        ? t.total +
            " " +
            rupee(sum(s.cart, store.prices)) +
            ". " +
            t.coachReview
        : t.emptyCart;
    if (page === 2) return practice ? t.group : t.coachMarket;
    if (page === 3) return t.coachPrice;
    if (page === 4 && plan)
      return materialList(plan, Math.max(0, next), items, s.cart, t, lang)
        .words;
    if (page === 5) return current?.title + ". " + t.askEarn;
    if (plan && next < 0) return t.done + ". " + t.askEarn;
    if (page === 1 && plan) return instruction + " " + t.coachDone;
    return plan ? plan.project + ". " + t.resumeChat : guideVoice.hello;
  }
  function targetKey() {
    if (waiting) return "";
    if (point) return point;
    if (videoRef.current?.opened()) return "video";
    if (page === 6) return "bill";
    if (page === 3) return "price";
    if (page === 2) return "community";
    if (proposed.current === "suggestion") return "suggestion";
    if (page === 0) return interviewing ? "suggestion" : plan ? "lesson" : "";
    if (proposed.current === "cart") return "cart";
    if (proposed.current === "all" || proposed.current === "offer")
      return "all";
    if (page === 4 || proposed.current === "supplies") return "supplies";
    if (proposed.current === "finish") return "finish";
    return "lesson";
  }
  const greeting = interviewing
    ? pendingQuestion
    : returningNow
      ? recap +
        ". " +
        (page === 1 ? instruction + " " + t.coachDone : t.resumeChat)
      : screenHint() +
        (page === 6 && plan
          ? " " + t.askLesson
          : page === 4 && plan
            ? ". " + t.askLesson
            : "");
  const [chosen, chooseVoice] = useState<Record<string, string>>({});
  const speaker = chosen[lang] ?? localStorage.getItem("speaker-" + lang) ?? "";
  const [candidate, preview] = useState("");
  useEffect(() => preview(speaker), [lang, speaker]);
  const [micBlocked, blockMic] = useState(false);
  const chat = useConversation({
    realtime,
    speaker,
    live,
    lang,
    speed: access.speed,
    listenTime: () =>
      waitingRef.current
        ? 120000
        : videoRef.current?.opened()
          ? 600000
          : proposed.current === "finish"
            ? 60000
            : live
              ? 30000
              : 15000,
    greeting,
    display: (message) => explain(message),
    stopped: (reason) => {
      pointTo("");
      if (videoRef.current?.opened()) videoRef.current.execute("pause");
      standby(false);
      pendingCart.current = [];
      proposed.current = "";
      if (reason) {
        blockMic(reason === "unavailable");
        explain(reason === "unavailable" ? "" : t[reason]);
        transcript("");
        if (reason === "unavailable" || reason === "voiceFailed")
          editCommand(true);
      }
    },
    respond: async (words, signal) => {
      const plain = localCommand(words, lang)
        .trim()
        .toLowerCase()
        .replace(/[।.!?,]+$/g, "");
      setReturning(false);
      const last = proposed.current;
      pointTo("");
      transcript(words);
      if (
        live &&
        personalized &&
        plan &&
        page !== 0 &&
        !waitingRef.current &&
        !videoCommand(plain, false) &&
        (/^(i want to learn |i.d like to learn |teach me |learn |मुझे .*सीख)/.test(
          plain,
        ) ||
          learner.justPassion(words))
      ) {
        go(0);
        return interview(words, signal);
      }
      if (
        personalized &&
        live &&
        page === 0 &&
        (!plan ||
          interviewing ||
          learner.justPassion(words) ||
          /learn |teach me |सीख|ಕಲಿ|கற்க/.test(plain)) &&
        !s.choices &&
        !mode &&
        !waitingRef.current &&
        !isWait.test(plain) &&
        !languageRequest(plain) &&
        !videoCommand(plain, false)
      ) {
        const action = quick(plain)[0]?.action;
        const commandOnly =
          action &&
          [
            "cart",
            "community",
            "earn",
            "close",
            "undo",
            "back",
            "home",
            "add",
            "remove",
          ].includes(action);
        if (commandOnly && !/learn|teach me|want to try|सीख|ಕಲಿ|கற்க/.test(plain))
          resetInterview();
        else if (
          !/^(speak |talk |read |go )?(slower|slowly|faster|slow down|normal speed|larger text|धीरे बोलो)$/i.test(
            plain,
          )
        ) {
          const reply = await interview(words, signal);
          // Keep an unchanged cue visible without speaking it back into
          // the live microphone. Learners can still ask to hear it again.
          if (realtime && reply === pendingQuestion && !learner.isRepeat(plain))
            return "";
          return reply;
        }
      }
      if (!waitingRef.current) {
        const selecting = last === "identifySupply";
        const position = selecting
          ? Math.max(
              ordinal(plain),
              /^[1-9]$/.test(plain) ? Number(plain) - 1 : -1,
              ["एक", "दो", "तीन", "चार", "पाँच", "छह"].indexOf(plain),
              ["ಒಂದು", "ಎರಡು", "ಮೂರು", "ನಾಲ್ಕು", "ಐದು", "ಆರು"].indexOf(plain),
            )
          : -1;
        if (
          plan &&
          (position >= 0 || (!asksMaterials(plain) && command(plain) === "own"))
        ) {
          const noun = plain
            .replace(
              /^i (already )?(have|own|got) (a |an |some |the |my )?/,
              "",
            )
            .replace(/ at home$/, "")
            .replace(/^मेरे पास (?:पहले से )?(.+?) (?:पहले से )?हैं?$/, "$1")
            .replace(/^ನನ್ನ ಬಳಿ (?:ಈಗಾಗಲೇ )?(.+?) (?:ಇದೆ|ಇವೆ)$/, "$1")
            .normalize("NFC");
          const ids = required(plan, Math.max(0, next)).filter(
            (i) => !plan.supplies[i].optional && items[i] === "need",
          );
          const matches = ids.filter(
            (i) =>
              plan.supplies[i].name.toLowerCase().normalize("NFC") === noun,
          );
          const selected =
            position >= 0
              ? ids[position]
              : matches.length === 1 && !findItem(noun)
                ? matches[0]
                : undefined;
          if (
            selected === undefined &&
            ids.length &&
            (lang === "hi" || lang === "kn") &&
            (position >= 0 ||
              (!findItem(noun) && !/^(मेरे पास है|ನನ್ನ ಬಳಿ ಇದೆ)$/.test(plain)))
          ) {
            proposed.current = "identifySupply";
            const choices = ids
              .map((i, j) => j + 1 + ". " + plan.supplies[i].name)
              .join(". ");
            return (lastReply.current =
              (lang === "hi"
                ? "कौन सा सामान आपके पास है? उसका नंबर बोलिए। "
                : "ನಿಮ್ಮ ಬಳಿ ಯಾವುದು ಇದೆ? ಅದರ ಸಂಖ್ಯೆ ಹೇಳಿ. ") + choices);
          }
          if (selected !== undefined) {
            const i = selected;
            setItem(i, "own");
            remember(s);
            const updated = items.map((v, j) => (i === j ? "own" : v));
            return (lastReply.current = [
              lang === "en"
                ? "Got it. I’ve marked that as yours"
                : t.own + " — " + plan.supplies[i].name,
              materialList(plan, Math.max(0, next), updated, s.cart, t, lang)
                .words,
              nextQuestion("lesson"),
            ].join(". "));
          }
        }
        const focused = products.find(
          (p) => point === "item-" + p.id && locate(point),
        );
        if (
          focused &&
          /^(i (already )?(have|own) (it|that|this)( already)?|मेरे पास है|ನನ್ನ ಬಳಿ ಇದೆ|என்னிடம் உள்ளது)$/.test(
            plain,
          )
        ) {
          words = "I already have " + focused.id;
        }
        const named = products.filter((p) => p.match(plain));
        if (
          plan &&
          named.length === 1 &&
          /^(where.s|where is|which (one )?is|show me (the |a )?|point to|how much (is|for))|कहाँ है|ಎಲ್ಲಿದೆ|எங்கே/.test(
            plain,
          ) &&
          !/(how to|how i|video|tutorial|add |remove )/.test(plain)
        ) {
          const product = named[0],
            key = "item-" + product.id;
          const inStep = required(plan, Math.max(0, next)).some(
            (j) => findItem(plan.supplies[j].name)?.id === product.id,
          );
          if (locate(key) || inStep) {
            if (!locate(key)) go(4);
            pointTo(key);
            proposed.current = "";
            return (lastReply.current = [
              product.name(lang),
              rupee(store.prices[product.id]),
              t.coachOwn,
            ].join(". "));
          }
        }
        const choice = ordinal(plain);
        if (
          page === 0 &&
          !s.choices &&
          choice >= 0 &&
          last !== "time" &&
          last !== "suggestion"
        )
          words = cards[choice].hobby.name;
        if (
          (orient.test(plain) && !asksMaterials(plain)) ||
          /^(where is|show me) (the )?(done|finish|video|watch|review|add all) (button|option)/.test(
            plain,
          )
        ) {
          const key = /video|वीडियो|ವಿಡಿಯೋ|வீடியோ/.test(plain)
            ? "video"
            : /review|checkout/.test(plain)
              ? "review"
              : /add all|missing essentials/.test(plain)
                ? "all"
                : /done|finish/.test(plain)
                  ? "done"
                  : targetKey();
          const el = locate(key);
          const label = el?.innerText.trim();
          pointTo(el ? key : "");
          if (interviewing && page === 0) return lastReply.current;
          if (el && ["done", "video", "review", "all"].includes(key)) {
            proposed.current =
              key === "all" ? "all" : key === "done" ? "finish" : "";
            return (lastReply.current = [
              t.coachPoint,
              key === "video" ? t.watch : label,
              key === "video"
                ? t.videoAsk
                : key === "done"
                  ? t.coachDone
                  : key === "all"
                    ? t.askAdd
                    : t.coachReview,
            ]
              .filter(Boolean)
              .join(" "));
          }
          if (
            last === "confirm" ||
            last === "suggestion" ||
            last === "time" ||
            last === "all" ||
            last === "offer"
          ) {
            if (page === 4 && plan && last !== "confirm") {
              proposed.current = "lesson";
              return (lastReply.current = screenHint() + ". " + t.askLesson);
            }
            return lastReply.current;
          }
          proposed.current = screenPrompt();
          return (lastReply.current =
            (el ? t.coachPoint + " " : "") +
            screenHint() +
            (page === 4 && plan
              ? ". " + t.askLesson
              : page === 6 && plan
                ? " " + t.askLesson
                : ""));
        }
      }
      const control =
        point === "video" &&
        /^(yes|yes please|please do|play it|go ahead|हाँ|हां|जी|ಹೌದು|ஆம்)$/.test(
          plain,
        )
          ? "play"
          : videoCommand(plain, !!videoRef.current?.opened());
      if (!plan && control === "play" && !waitingRef.current) {
        const requested = /needle|embroider|सुई|कढ़ाई|ಸೂಜಿ|ಕಸೂತಿ|ஊசி|தையல்/.test(
          plain,
        )
          ? 0
          : intent(plain);
        if (typeof requested === "number") {
          let response = "";
          await navigate(words, {
            signal,
            forced: hobbies[requested],
            say: (message, prompt) => {
              response = message;
              proposed.current = prompt || "";
            },
          });
          return (lastReply.current = response);
        }
        return t.beginChat;
      }
      if (plan && control && !waitingRef.current) {
        if (page !== 1 && page !== 5) flushSync(() => go(1));
        if (!videoRef.current) return t.videoError;
        proposed.current = "finish";
        transcript(words);
        const answer = videoRef.current.execute(control);
        if (control !== "close") pointTo("video");
        if (control === "close")
          return (lastReply.current =
            answer +
            ". " +
            lessonText(next, section) +
            " " +
            nextQuestion("finish"));
        return answer;
      }
      if (isWait.test(plain)) {
        if (videoRef.current?.opened()) videoRef.current.execute("pause");
        standby(true);
        return t.waiting;
      }
      if (waitingRef.current) {
        if (!isResume.test(plain) && !isDone.test(plain)) return t.waiting;
        standby(false);
        if (!isDone.test(plain) && videoRef.current?.opened())
          return videoRef.current.execute("play");
        if (!isDone.test(plain)) return lastReply.current || greeting;
      }
      if (
        /^(previous part|go back one part|पिछला भाग|ಹಿಂದಿನ ಭಾಗ|முந்தைய பகுதி)$/.test(
          plain,
        ) &&
        plan &&
        next >= 0
      ) {
        const prev = Math.max(0, section - 1);
        savePart(prev);
        return (lastReply.current =
          lessonText(next, prev) + " " + nextQuestion("finish"));
      }
      const pref = preference(plain);
      if (pref) {
        adjust(pref);
        const label = pref.speed
          ? t.speed +
            " " +
            (pref.speed < 1 ? t.slow : pref.speed === 1 ? t.regular : t.fast)
          : t.textSize + " " + [t.regular, t.large, t.largest][pref.size!];
        return label;
      }
      const language = languageRequest(plain);
      if (language) {
        changeLanguage(language);
        const tr = labels(language);
        proposed.current = plan ? "lesson" : "";
        resetInterview();
        return (lastReply.current = plan
          ? tr.resumeChat
          : welcome(language).hello);
      }
      if (isDiscover.test(plain)) {
        if (page !== 0 || s.choices) {
          clear();
          update({ page: 0, choices: null });
        }
        proposed.current = "time";
        suggest(-1);
        return (lastReply.current = t.pickTime);
      }
      if (
        (last === "time" &&
          /[0-9]+|ten|twenty|fifteen|दस|बीस|पंद्रह|ಹತ್ತು|ಇಪ್ಪತ್ತು|பத்து|இருபது/.test(
            plain,
          )) ||
        /^(another|something else|दूसरा|ಬೇರೆ|வேறு)$/.test(plain)
      ) {
        const i =
          last === "time"
            ? Number(plain.match(/[0-9]+/)?.[0]) >= 20 ||
              /twenty|बीस|ಇಪ್ಪತ್ತು|இருபது/.test(plain)
              ? 0
              : 1
            : (discovery.current + 1) % cards.length;
        discovery.current = i;
        suggest(i);
        proposed.current = "suggestion";
        const c = cards[i].hobby;
        return (lastReply.current = [c.name, c.why, c.time, t.tryThis].join(
          ". ",
        ));
      }
      if (
        plan &&
        (isResume.test(plain) ||
          (last === "lesson" && accepts.test(plain)) ||
          /^(pick up where (we|i) left off|resume my lesson|continue (my |the )?lesson|वहीं से शुरू करें|पाठ जारी रखें)$/.test(
            plain,
          ))
      ) {
        go(1);
        return (lastReply.current =
          (next < 0 ? t.done : instruction) +
          " " +
          nextQuestion(next < 0 ? "earn" : "finish"));
      }
      proposed.current = "";
      transcript(words);
      if (
        /^(repeat|again|say that again|repeat that|show me again|explain again|read that again|दोबारा|फिर से|दोबारा सुनाओ|फिर से बताइए|फिर से बोलो|ಮತ್ತೆ ಹೇಳಿ|ಮತ್ತೆ|மீண்டும்)$/.test(
          plain,
        ) &&
        lastReply.current
      ) {
        proposed.current = last;
        return lastReply.current;
      }
      const yes =
        /^(yes|yes please|please do|sure|ok|okay|go ahead|हाँ|हां|जी|जी हाँ|जी हां|ठीक है|ಹೌದು|ಸರಿ|ஆம்|சரி)$/.test(
          plain,
        );
      const no =
        /^(no|not now|no thanks|no thank you|skip|नहीं|अभी नहीं|ಬೇಡ|ಇಲ್ಲ|வேண்டாம்|இல்லை)$/.test(
          plain,
        );
      const finished =
        isDone.test(plain) &&
        plan &&
        next >= 0 &&
        (last === "finish" || (page === 1 && last === "lesson"));
      if (isDone.test(plain) && !finished && plan) {
        if (next < 0)
          return (lastReply.current = t.done + ". " + nextQuestion("earn"));
        go(1);
        return (lastReply.current =
          lessonText(next, section) + " " + nextQuestion("finish"));
      }
      if (finished && plan && next >= 0 && section + 1 < parts.length) {
        savePart(section + 1);
        window.scrollTo(0, 0);
        return (lastReply.current = [
          lessonText(next, section + 1),
          followUp("finish"),
        ]
          .filter(Boolean)
          .join(" "));
      }
      if (yes && last === "suggestion")
        words = cards[discovery.current].hobby.name;
      if (last === "suggestion") suggest(-1);
      if (no) {
        lastReply.current = nextQuestion(
          plan &&
            (last === "supplies" ||
              last === "all" ||
              last === "offer" ||
              last === "confirm" ||
              last === "cart" ||
              hobbies.includes(last))
            ? "lesson"
            : "",
        );
        return lastReply.current;
      }
      if (realtime && plan && page === 1 && last === "finish" && yes) {
        proposed.current = "finish";
        return (lastReply.current = t.coachDone);
      }
      if (yes && last === "materials")
        return (lastReply.current = nextQuestion("lesson"));
      if (yes && (!last || last === "finish"))
        return last === "finish"
          ? (lastReply.current =
              lessonText(next, section) + " " + nextQuestion("finish"))
          : screenHint();
      const forced =
        finished && plan
          ? "complete"
          : yes && last === "suggestion" && !plan
            ? hobbies[discovery.current]
            : yes && last !== "suggestion" && last !== "time"
              ? last
              : "";
      if (
        !forced &&
        !asksMaterials(plain) &&
        live &&
        /^(how (do|can|should)|where (can|is|are)|which button|why |what does |i('m| am) stuck|can you explain|मुझे समझ|कैसे |எப்படி|ಹೇಗೆ)|कैसे कर|समझ नहीं|समझाइए|புரியவில்லை|ಅರ್ಥವಾಗಲಿಲ್ಲ/i.test(
          plain,
        )
      ) {
        try {
          const controls = renderedControls(page);
          const help = await ask(
            "coach",
            words,
            JSON.stringify({
              screen: destinations[page],
              controls,
              focus: targetKey(),
              step: current?.title.slice(0, 45),
              task:
                page === 5
                  ? current?.instruction.slice(0, 100)
                  : instruction.slice(0, 100),
              prior: lastReply.current.slice(0, 60),
            }),
            signal,
            realtime,
          );
          signal.throwIfAborted();
          proposed.current = last === "finish" ? "finish" : "";
          if (Object.hasOwn(controls, help.target) && locate(help.target)) {
            pointTo(help.target);
            if (help.target === "video" && !videoRef.current?.opened()) {
              proposed.current = "finish";
              return (lastReply.current = t.watch + ". " + t.videoAsk);
            }
          }
          lastReply.current = help.reply;
          return lastReply.current;
        } catch {
          signal.throwIfAborted();
          proposed.current = screenPrompt();
          return (lastReply.current = screenHint());
        }
      }
      let answer = "";
      await navigate(words, {
        signal,
        forced,
        say: (message, prompt) => {
          if (prompt === "guidance") {
            proposed.current = last === "finish" ? "finish" : "";
            answer = message;
            return;
          }
          const spokenMessage = message.replace(/।\./g, "।").trim();
          answer = [
            spokenMessage && !/[.?!।]$/.test(spokenMessage)
              ? spokenMessage + "."
              : spokenMessage,
            prompt ? followUp(prompt) : "",
          ]
            .filter(Boolean)
            .join(" ");
        },
      });
      signal.throwIfAborted();
      lastReply.current = answer || t.askOther;
      return lastReply.current;
    },
  });
  usePointer(chat.active, targetKey(), hint + heard + page + section);
  const navMic = () => {
    if (chat.active) {
      chat.stop("ended");
      return;
    }
    silence();
    explain("");
    transcript("");
    editCommand(false);
    fail(false);
    blockMic(false);
    lastReply.current = greeting;
    proposed.current = interviewing ? "interview" : screenPrompt();
    void chat.start();
  };
  const welcomeScreen =
    !interviewing &&
    (page === 0 || (page === 1 && !plan)) &&
    !mode &&
    !s.choices &&
    !chat.active &&
    !entry &&
    !heard;
  const navigatorBar = (
    <div className="navVoice" data-active={chat.active}>
      <div className="navRow">
        <button
          data-session="true"
          aria-label={
            chat.active ? t.endChat : welcomeScreen ? t.speak : t.voiceNav
          }
          className={chat.active ? "red" : ""}
          disabled={!chat.active && (busy || paying || recording)}
          aria-pressed={chat.active}
          onClick={navMic}
        >
          {chat.active ? <Square /> : <Mic />}
          {chat.active ? t.endChat : welcomeScreen ? t.speak : t.voiceNav}
        </button>
        {chat.active ? (
          <span role="status" className="chatPhase" data-phase={chat.phase}>
            {chat.muted
              ? voiceLabels[lang][2]
              : realtime && chat.phase === "listening"
                ? voiceLabels[lang][4]
                : chat.phase === "connecting"
                  ? voiceLabels[lang][0]
                  : chat.phase === "reconnecting"
                    ? voiceLabels[lang][1]
                    : live && chat.phase === "talking"
                      ? t.interrupt
                      : t[chat.phase]}
          </span>
        ) : (
          !heard && !entry && <span>{busy ? t.wait : t.autoChat}</span>
        )}
        {!welcomeScreen && (
          <button
            className="light"
            disabled={locked}
            onClick={() => {
              silence();
              write(interviewing ? "" : heard);
              editCommand(!entry);
            }}
            aria-label={t.typeCommand}
          >
            <Keyboard />
            {t.typeCommand}
          </button>
        )}
      </div>
      {chat.active && realtime && (
        <div className="liveTurn">
          <button
            className="light"
            data-mute
            aria-pressed={chat.muted}
            onClick={chat.toggle}
          >
            <Mic />
            {chat.muted ? voiceLabels[lang][3] : voiceLabels[lang][2]}
          </button>
          <span dir="auto" lang={lang}>
            {chat.partial || heard}
          </span>
        </div>
      )}
      {micBlocked && !chat.active && <p role="alert">{copy.microphone}</p>}
      {entry && (
        <form
          className="navEntry"
          onSubmit={(e) => {
            e.preventDefault();
            if (
              live &&
              personalized &&
              page === 0 &&
              (!plan ||
                interviewing ||
                learner.delegatesChoice(draft) ||
                learner.justPassion(draft) ||
                /learn |teach me |सीख|ಕಲಿ|கற்க/.test(draft.toLowerCase())) &&
              !mode &&
              !s.choices &&
              !["cart", "community", "earn", "add", "remove"].includes(
                quick(draft)[0]?.action,
              )
            ) {
              editCommand(false);
              write("");
              answerByText(draft);
            } else run(() => navigate(draft));
          }}
        >
          <input
            autoFocus
            maxLength={240}
            aria-label={t.typeCommand}
            value={draft}
            onChange={(e) => write(e.target.value)}
            placeholder={voiceExample}
          />
          <button disabled={locked || !draft.trim()}>
            {t.more}
            <ArrowRight />
          </button>
          <button
            type="button"
            className="light"
            onClick={() => editCommand(false)}
          >
            {t.close}
          </button>
        </form>
      )}
      {chat.active && hint && (
        <div className="voiceCue status" role="status">
          {hint}
          {previous && (
            <button
              className="light undoVoice"
              onClick={() => {
                chat.stop();
                undoAction();
              }}
            >
              {t.undo}
            </button>
          )}
        </div>
      )}
      {heard && !entry && !chat.active && (
        <div className="heard" role="status">
          <span>
            <q>{heard}</q>
          </span>
          {previous && (
            <button className="light" disabled={locked} onClick={undoAction}>
              {t.undo}
            </button>
          )}
          <button
            className="light"
            disabled={locked}
            onClick={() => {
              transcript("");
              explain("");
              silence();
            }}
          >
            {t.close}
          </button>
        </div>
      )}
    </div>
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
        lang={lang}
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
  const market = (seller: boolean) =>
    practice ? null : (
      <Market
        lang={lang}
        live={live}
        read={read}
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
        dir="auto"
        lang={lang}
        readOnly={recording || busy}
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
        {r.video ? (
          <>
            <span>{r.title}</span>
            {!videoIds.includes(r.video) && (
              <LessonVideo
                ids={[r.video]}
                title={r.title}
                active={chat.active}
                lang={lang}
              />
            )}
          </>
        ) : (
          <a
            href={
              "https://www.youtube.com/results?search_query=" + enc(r.query)
            }
          >
            {t.search} · {r.query} ↗
          </a>
        )}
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
  function profileCard(person: learner.Learner) {
    return (
      <dl className="learnerSummary">
        {person.kind && (
          <>
            <dt>{copy.goal}</dt>
            <dd>{person.kind}</dd>
          </>
        )}
        {person.experience && (
          <>
            <dt>{copy.experience}</dt>
            <dd>{person.experience}</dd>
          </>
        )}
        {person.constraints && (
          <>
            <dt>{copy.limits}</dt>
            <dd>{person.constraints}</dd>
          </>
        )}
      </dl>
    );
  }

  const [entered, enter] = useState(
    () => sessionStorage.getItem("guest") === "yes",
  );
  const story = purpose[lang];
  useEffect(() => {
    const onHash = () => {
      silence();
      dictation.current?.abort();
      chat.stop();
      openStory(location.hash === "#purpose");
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [chat.stop]);
  function closeStory() {
    if (window.history.state?.punarPurpose) window.history.back();
    else {
      window.history.replaceState(
        null,
        "",
        location.pathname + location.search,
      );
      silence();
      openStory(false);
    }
    requestAnimationFrame(() =>
      document.getElementById("purposeLink")?.focus(),
    );
  }
  if (storyOpen)
    return (
      <main className="story">
        <div className="row spread">
          <span className="logo">
            <Flower2 /> punar
          </span>
          <button className="light" onClick={closeStory}>
            {t.close}
          </button>
        </div>
        <article>
          <div className="storyHero">
            <div>
              <h1
                tabIndex={-1}
                ref={(node) => {
                  if (node && !node.dataset.focused) {
                    node.dataset.focused = "1";
                    node.focus();
                  }
                }}
              >
                {story[0]}
              </h1>
              <div className="storyTag">{t.tag}</div>
            </div>
            <Art i={0} />
          </div>
          <div className="row storyAudio" aria-live="polite">
            {read(story.slice(1).join(" "), narrator[lang])}
            {busy && t.wait}
            {error && t.error}
            {audio && <audio ref={player} src={audio} controls />}
            {(audio || speaking) && <button onClick={silence}>{t.stop}</button>}
          </div>
          <div className="storyLetter">
            <p className="storyLead">{story[1]}</p>
            <strong>Rahul Prasad</strong>
          </div>
          <div className="storyStats">
            <p>
              <b aria-hidden="true">{story[2].match(/\p{N}+%/u)?.[0]}</b>
              {story[2]}{" "}
              <a
                href="https://link.springer.com/article/10.1186/s12889-026-30879-8"
                rel="noopener noreferrer"
              >
                LASI ↗
              </a>
            </p>
            <p>
              <b aria-hidden="true">{story[3].match(/\p{N}+%/u)?.[0]}</b>
              {story[3]}{" "}
              <a
                href="https://www.pib.gov.in/PressReleasePage.aspx?PRID=2240723"
                rel="noopener noreferrer"
              >
                PIB ↗
              </a>
            </p>
          </div>
          <div className="storyEnd">
            <p>{story[4]}</p>
            <Flower2 aria-hidden="true" />
            <p>{story[5]}</p>
          </div>
        </article>
        <button onClick={closeStory}>{t.close}</button>
      </main>
    );
  if (
    account &&
    !account.signedIn &&
    !entered &&
    !plan &&
    page === 0 &&
    !s.choices
  )
    return (
      <WelcomePage
        lang={lang}
        select={(l) => {
          silence();
          changeLanguage(l);
        }}
        listen={(words) => (
          <>
            {audio || speaking ? (
              <button onClick={silence}>
                <Square />
                {t.stop}
              </button>
            ) : (
              read(words)
            )}
            {audio && <audio ref={player} src={audio} onEnded={silence} />}
            {busy && t.wait}
            {error && t.error}
          </>
        )}
      >
        <AccountMenu
          key="welcome"
          lang={lang}
          account={account}
          disabled={busy}
          prepare={async () => {
            silence();
            await queue.current;
          }}
          enterGuest={() => {
            silence();
            enter(true);
            window.scrollTo(0, 0);
          }}
        />
      </WelcomePage>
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
          <div className="whyLink">
            <span className="tag">{t.tag}</span>
            <button
              id="purposeLink"
              className="light"
              disabled={locked}
              onClick={() => {
                silence();
                window.history.pushState(
                  { punarPurpose: true },
                  "",
                  "#purpose",
                );
                openStory(true);
                window.scrollTo(0, 0);
              }}
            >
              {story[0]}
            </button>
          </div>
          <label className="language">
            <Globe size={19} />
            <select
              aria-label={t.language}
              disabled={locked}
              value={lang}
              onChange={(e) => {
                changeLanguage(e.target.value as Lang);
              }}
            >
              {Object.entries(langs).map(([k, v]) => (
                <option key={k} lang={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <div className="headerActions">
            {account && !practice && (
              <AccountMenu
                account={account}
                lang={lang}
                disabled={locked || chat.active || paying}
                prepare={async () => {
                  silence();
                  await queue.current;
                }}
              />
            )}
            <button
              disabled={locked}
              className="cartButton"
              onClick={() => go(6)}
            >
              <ShoppingCart />
              {t.cart} ({count(s.cart)})
            </button>
          </div>
        </div>
      </header>
      {!practice && !live && (
        <aside className="fallback" role="status">
          {copy.offline}
        </aside>
      )}
      {!welcomeScreen && !mode && navigatorBar}
      {practice && !chat.active && (
        <aside className="practiceBanner">
          <strong>{t.localCheckout}</strong>
        </aside>
      )}
      <details className="access">
        <summary>{t.access}</summary>
        <div className="accessOptions">
          <label>
            {t.textSize}
            <select
              value={access.size}
              onChange={(e) => adjust({ size: Number(e.target.value) })}
            >
              {[t.regular, t.large, t.largest].map((label, i) => (
                <option key={i} value={i}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t.speed}
            <select
              value={access.speed}
              onChange={(e) => adjust({ speed: Number(e.target.value) })}
            >
              {[0.85, 1, 1.12].map((speed, i) => (
                <option key={i} value={speed}>
                  {[t.slow, t.regular, t.fast][i]}
                </option>
              ))}
            </select>
          </label>
          {live && personalized && (
            <div className="voicePick">
              <label>
                Sarvam · {t.access}
                <select
                  value={candidate}
                  onChange={(e) => preview(e.target.value)}
                >
                  <option value="">{t.regular}</option>
                  {personas
                    .filter((id) => {
                      const tag = id.split("_")[1];
                      return (
                        tag === lang ||
                        (tag === "enhi" && ["en", "hi"].includes(lang))
                      );
                    })
                    .sort()
                    .map((id) => (
                      <option key={id} value={id}>
                        {id.replaceAll("_", " ")}
                      </option>
                    ))}
                </select>
              </label>
              <button
                className="light"
                disabled={busy}
                onClick={() =>
                  run(() => listen(greeting.slice(0, 125), candidate))
                }
              >
                {t.listen}
              </button>
              <button
                disabled={candidate === speaker}
                onClick={() => {
                  silence();
                  localStorage.setItem("speaker-" + lang, candidate);
                  chooseVoice({ ...chosen, [lang]: candidate });
                }}
              >
                {t.voiceDone}
              </button>
            </div>
          )}
          <p>{t.ease}</p>
        </div>
      </details>
      <main>
        <div role="status" className={chat.active ? "notices" : "status"}>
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
          {hint && heard && !chat.active && <div>{hint}</div>}
          {hint && !heard && !chat.active && (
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
          {unsaved && (
            <div role="alert">
              {t.saveErr}{" "}
              <button onClick={() => update({})}>{t.retrySave}</button>
            </div>
          )}
          {audio && (
            <div className="row">
              {practice && <strong>Sarvam · Bulbul</strong>}
              <audio ref={player} src={audio} controls />
              {!heard && <button onClick={() => play("")}>{t.close}</button>}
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
                    <strong>
                      {plan && !interviewing ? t.welcome : t.hello}
                    </strong>
                    <h1>
                      {plan && !interviewing
                        ? plan.project
                        : interviewing
                          ? profileDraft.passion || t.ask
                          : t.ask}
                    </h1>
                    {!plan && !interviewing && (
                      <p className="purpose">{copy.intro}</p>
                    )}
                    {welcomeScreen && navigatorBar}
                    {plan && !interviewing ? (
                      <>
                        {progress}
                        {profile && profileCard(profile)}
                        {ownership && <small>{ownership}</small>}
                        {lastDone && (
                          <small>
                            {t.lastTime} · {lastDone.title}
                          </small>
                        )}
                        <p>
                          {next < 0 ? t.done : t.next + " · " + step?.title}
                        </p>
                        <button onClick={() => go(1)}>
                          {next < 0 ? t.journey : t.continue}
                          <ArrowRight />
                        </button>

                        {next >= 0 && (
                          <small>
                            {step?.minutes} {t.min} · {t.part} {section + 1}/
                            {parts.length}
                          </small>
                        )}
                        <button
                          className="light"
                          onClick={() => run(() => listen(summary))}
                        >
                          <Volume2 />
                          {t.recap}
                        </button>
                      </>
                    ) : (
                      <>
                        {interviewing && (
                          <div className="suggestion intake">
                            {profileCard(profileDraft)}
                            {!chat.active && (
                              <p role="status">{pendingQuestion}</p>
                            )}
                            {readyToStart && (
                              <button onClick={() => answerByText("yes")}>
                                {t.start}
                              </button>
                            )}
                            {!chat.active && !entry && (
                              <form
                                onSubmit={(e) => {
                                  e.preventDefault();
                                  answerByText(typedAnswer);
                                }}
                              >
                                <input
                                  aria-label={pendingQuestion}
                                  maxLength={240}
                                  value={typedAnswer}
                                  onChange={(e) => typeAnswer(e.target.value)}
                                />
                                <button disabled={!typedAnswer.trim()}>
                                  {t.more}
                                </button>
                              </form>
                            )}
                            <button
                              className="light"
                              onClick={() => {
                                resetInterview();
                                transcript("");
                                explain("");
                              }}
                            >
                              {t.close}
                            </button>
                          </div>
                        )}
                        {!live &&
                          !interviewing &&
                          !chat.active &&
                          suggestion < 0 && <p>{t.startVoice}</p>}
                        {suggestion >= 0 && (
                          <div className="suggestion">
                            <h2>{cards[suggestion].hobby.name}</h2>
                            <p>
                              {cards[suggestion].hobby.why} ·{" "}
                              {cards[suggestion].hobby.time}
                            </p>
                            <button
                              onClick={() => choose(cards[suggestion].hobby)}
                            >
                              {t.start}
                            </button>
                          </div>
                        )}
                        {!interviewing && (
                          <div className="row">
                            <button
                              className="light"
                              onClick={() =>
                                live && personalized
                                  ? editCommand(true)
                                  : show("intro")
                              }
                            >
                              <Keyboard />
                              {t.type}
                            </button>
                          </div>
                        )}
                      </>
                    )}
                    {!plan && (
                      <details className="moreHelp">
                        <summary>{t.helpMe}</summary>
                        {guide}
                      </details>
                    )}
                    {!live && (
                      <small>{EngineClass ? t.browser : t.unavailable}</small>
                    )}
                  </div>
                  {!interviewing && (
                    <div className="heroart">
                      <Art
                        i={
                          cards.find(
                            (c) =>
                              c.hobby.name ===
                              (profileDraft.passion || hobby?.name),
                          )?.i ?? 0
                        }
                      />
                    </div>
                  )}
                </section>
              )}
              {plan && !interviewing && actions}
              {!interviewing &&
                !plan &&
                !mode &&
                !s.choices &&
                !chat.active && (
                  <div className="pathChoices">
                    <button onClick={() => show("intro")}>
                      <Flower2 />
                      {t.discover}
                    </button>
                    <button
                      onClick={() =>
                        document.getElementById("craftList")?.focus()
                      }
                    >
                      <BookOpen />
                      {t.learn}
                    </button>
                    <button onClick={() => go(3)}>
                      <ShoppingBag />
                      {t.store}
                    </button>
                  </div>
                )}
              {!mode && !interviewing && (
                <>
                  {(!live || !personalized || s.choices) && (
                    <div className="row spread">
                      <h2 id="craftList" tabIndex={-1}>
                        {t.explore}
                      </h2>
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
                  )}
                  {s.choices && (
                    <p>
                      {s.choices.reply} {read(s.choices.reply)}
                    </p>
                  )}
                  {live && personalized && !s.choices ? (
                    <PassionRail
                      lang={lang}
                      names={options.map((h) => h.name)}
                      label={copy.explore}
                      onPick={startTopic}
                    />
                  ) : (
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
                            <>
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
                            </>
                            <button
                              className="light"
                              onClick={() => startFromCard(h)}
                            >
                              {live && personalized ? copy.explore : t.start}
                              <ArrowRight />
                            </button>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </>
              )}
            </>
          )}
          {plan && [1, 4, 5].includes(page) && (
            <>
              <small>{hobby?.name}</small>
              <h1>{plan.project}</h1>
              {progress}
              {page === 4 && actions}
              {page === 4 ? (
                <>
                  {kit(Math.max(0, next))}
                  <button onClick={() => go(1)}>{t.continue}</button>
                </>
              ) : (
                current && (
                  <>
                    <section className="mint guidedLesson">
                      {(!chat.active || page === 5 || next < 0) && (
                        <strong>
                          {page === 5 ? t.create : next < 0 ? t.done : t.next}
                        </strong>
                      )}
                      {returningNow && !chat.active && (
                        <p className="recap">{recap}</p>
                      )}
                      {profile && !chat.active && (
                        <details className="profile">
                          <summary>
                            {copy.goal} · {profile.kind}
                          </summary>
                          {profileCard(profile)}
                        </details>
                      )}
                      <h2>{current.title}</h2>
                      {page === 1 && next >= 0 && (
                        <>
                          {!chat.active && (
                            <small>
                              {t.part} {section + 1} / {parts.length} ·{" "}
                              {current.minutes} {t.min}
                            </small>
                          )}
                          <Diagram
                            craft={presetIndex}
                            lesson={next}
                            part={section}
                            title={instruction}
                          />
                        </>
                      )}
                      {page === 1 && next >= 0 && (
                        <p className="instruction" aria-live="polite">
                          {instruction}
                        </p>
                      )}
                      <LessonVideo
                        key={JSON.stringify([
                          lang,
                          query,
                          videoLesson,
                          videoPart,
                        ])}
                        ref={videoRef}
                        ids={videoIds}
                        visualOnly={visualOnly && !pending}
                        pending={pending}
                        lang={lang}
                        active={chat.active}
                        title={current.title}
                      />
                      {(page !== 1 || next < 0) && (
                        <p className="instruction" aria-live="polite">
                          {current.instruction}
                        </p>
                      )}
                      {page === 1 && next >= 0 && (
                        <div className="row">
                          <button data-done onClick={advance}>
                            {t.finishedPart} <ArrowRight />
                          </button>
                          {section > 0 && (
                            <button
                              className="light"
                              onClick={() => savePart(section - 1)}
                            >
                              {t.backPart}
                            </button>
                          )}
                        </div>
                      )}
                      <p>
                        {(page !== 1 || next < 0) &&
                          current.minutes + " " + t.min}
                        {plan.supplies.length === 0 && current.needs}
                      </p>
                      {practice && page === 1 && next >= 0 && (
                        <small>Sarvam · Bulbul</small>
                      )}
                      {read(
                        page === 1 && next >= 0
                          ? instruction
                          : current.instruction,
                      )}
                      {page === 1 && next >= 0 && !chat.active && (
                        <small>{t.practice}</small>
                      )}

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
                    {actions}
                    {kit(plan.steps.indexOf(current))}
                    {(videoIds.length
                      ? [
                          {
                            title: current.title,
                            query: current.query,
                            video: videoIds[0],
                          },
                        ]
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
              talk={null}
              read={read}
              back={() => go(plan ? backPage.current : 0)}
              lock={lock}
              post={async (url, data) => {
                await queue.current;
                return json(url, data);
              }}
              complete={(r) => {
                setStore({ ...store, history: [r, ...store.history] });
                remember(null);
                transcript("");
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
                              plan.project,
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
            <small>{practice ? t.practicePrivacy : t.privacy}</small>
            <button
              className="light"
              onClick={() => {
                if (confirm(t.reset + "?"))
                  run(async () => {
                    await queue.current;
                    await request("/api/state", undefined, "DELETE");
                    try {
                      localStorage.removeItem("punar-part");
                      localStorage.removeItem("punar-access");
                    } catch {}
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
            aria-label={t[names[i]]}
            disabled={locked}
            aria-current={
              page !== 6 && (page > 3 ? 1 : page) === i ? "page" : undefined
            }
            onClick={() => go(i)}
          >
            <Icon />
            <span className="fullLabel">{t[names[i]]}</span>
            <span className="shortLabel">
              {t[["home", "pathShort", "community", "sell"][i]]}
            </span>
          </button>
        ))}
      </nav>
    </>
  );
}
