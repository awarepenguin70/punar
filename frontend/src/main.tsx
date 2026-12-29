import type { AccountStatus } from "./AccountMenu";
import { createRoot } from "react-dom/client";
import { useState, useEffect } from "react";
import { App, type State } from "./App";
import { json, request } from "./api/client";
import { prices } from "./practice";
import type { Store } from "./Products";
import { labels } from "./i18n";
export type { State } from "./App";

type Health = { voice: boolean; realtime?: boolean; interview?: boolean };
function Bootstrap() {
  const [account, setAccount] = useState<AccountStatus | null>();
  const [state, setState] = useState<State>();
  const [health, setHealth] = useState<Health>();
  const [store, setStore] = useState<Store>({
    mode: "invalid",
    prices,
    history: [],
  });
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    json("/api/state")
      .then((saved) => {
        setState(saved);
        request("/api/account", undefined, "GET", undefined, 6000)
          .then((r) => r.json())
          .then((a) => setAccount(typeof a?.signedIn === "boolean" ? a : null))
          .catch(() => setAccount(null));
        return request("/api/shop", undefined, "GET", undefined, 6000)
          .then((r) => r.json())
          .then(setStore)
          .catch(() => setStore({ mode: "invalid", prices, history: [] }));
      })
      .catch(() => setFailed(true));
    request("/health", undefined, "GET", undefined, 6000)
      .then((r) => r.json())
      .then(setHealth)
      .catch(() => setHealth({ voice: false }));
  }, []);
  if (failed)
    return (
      <button onClick={() => location.reload()}>
        Retry · फिर कोशिश करें · ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ · மீண்டும் முயலுங்கள்
      </button>
    );
  if (!state || !health || account === undefined)
    return (
      <main aria-busy="true" role="status">
        Punar · {labels(state?.lang ?? "en").wait}
      </main>
    );
  return (
    <App
      account={account}
      realtime={!!health.realtime}
      personalized={!!(health.interview || health.realtime)}
      initial={state}
      live={health.voice}
      inventory={store}
    />
  );
}
window.addEventListener("storage", (event) => {
  if (event.key === "punar-account-change") location.reload();
});
createRoot(document.getElementById("root")!).render(<Bootstrap />);
