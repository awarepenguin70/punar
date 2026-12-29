import { catalog } from "./catalog";
import { tasks } from "./guidance";
import { labels, type Lang } from "./i18n";
import type { Cart, Receipt } from "./Products";
import type { State } from "./App";

export const practice = import.meta.env.MODE === "pages";
const storageKey = "punar.practice.v1";
const start: State = {
  lang: "en",
  page: 0,
  profile: "",
  choices: null,
  hobby: null,
  plan: null,
  done: [],
  items: [],
  saved: [],
  entries: [],
  costs: [15000, 2000, 10000, 35000],
  description: "",
  cart: {},
};
export const prices: Cart = {
  cloth: 9900,
  needle: 4900,
  thread: 12900,
  hoop: 8900,
  scissors: 7900,
  pot: 7900,
  soil: 5900,
  mint: 3900,
  paper: 4900,
  pencil: 1500,
  crayons: 6500,
};
type PracticeSession = { state: State; history: Receipt[] };
let session: PracticeSession = { state: start, history: [] };
if (practice) {
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey) ?? "null");
    if (saved?.state && Array.isArray(saved.history)) session = saved;
  } catch {
    /* Private browsing can disable storage. Keep this tab usable. */
  }
}
function save(value: PracticeSession) {
  session = value;
  sessionStorage.setItem(storageKey, JSON.stringify(value));
}

// A closed set of local operations. An unknown route must never fall through to a server.
export function localResponse(
  path: string,
  body: unknown,
  method: string,
): Response {
  if (path === "/health") return Response.json({ voice: false });
  if (path.startsWith("/api/resources?")) return Response.json([]);
  if (path === "/api/state") {
    if (method === "PUT") save({ ...session, state: body as State });
    if (method === "DELETE") {
      sessionStorage.removeItem(storageKey);
      session = { state: start, history: [] };
    }
    return Response.json(session.state);
  }
  if (path === "/api/shop")
    return Response.json({ mode: "local", prices, history: session.history });
  if (path === "/api/shop/order" && method === "POST") {
    const { simulate, amount } = body as { simulate: boolean; amount: number };
    const cart = session.state.cart;
    if (
      !simulate ||
      amount <= 0 ||
      amount !==
        Object.entries(cart).reduce((a, [id, n]) => a + n * prices[id], 0)
    )
      throw Error("Practice cart changed");
    const receipt: Receipt = {
      status: "simulated",
      id: crypto.randomUUID(),
      cart,
      amount,
      stamp: Date.now() / 1000,
    };
    save({
      state: { ...session.state, cart: {} },
      history: [receipt, ...session.history].slice(0, 20),
    });
    return Response.json(receipt);
  }
  throw Error("Unavailable in practice mode");
}

// Only fixed greetings and lesson instructions have public audio. No learner input is sent.
export function recorded(lang: Lang, text: string) {
  if (!practice) return "";
  const lines = [
    labels(lang).coachHome,
    ...catalog(lang).flatMap((c) => c.plan.steps.flatMap(tasks)),
  ];
  const index = lines.findIndex(
    (line) => text === line || text === line + " " + labels(lang).coachDone,
  );
  return index < 0
    ? ""
    : import.meta.env.BASE_URL + "bulbul/" + lang + "/" + index + ".mp3";
}
