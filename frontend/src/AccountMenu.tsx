import { useState, useEffect, useRef } from "react";
import { CircleUserRound } from "lucide-react";
import { json } from "./api/client";
import { labels, type Lang } from "./i18n";
const actions: Record<Lang, string[]> = {
  en: ["Sign in", "Continue as guest", "Sign out", "Guest"],
  hi: ["साइन इन", "अतिथि बनकर जारी रखें", "साइन आउट", "अतिथि"],
  kn: ["ಸೈನ್ ಇನ್", "ಅತಿಥಿಯಾಗಿ ಮುಂದುವರಿಸಿ", "ಸೈನ್ ಔಟ್", "ಅತಿಥಿ"],
  ta: ["உள்நுழைக", "விருந்தினராக தொடர்க", "வெளியேறு", "விருந்தினர்"],
  bn: ["সাইন ইন", "অতিথি হিসেবে চলুন", "সাইন আউট", "অতিথি"],
  mr: ["साइन इन", "पाहुणे म्हणून पुढे जा", "साइन आउट", "पाहुणे"],
  ml: ["സൈൻ ഇൻ", "അതിഥിയായി തുടരുക", "സൈൻ ഔട്ട്", "അതിഥി"],
  gu: ["સાઇન ઇન", "મહેમાન તરીકે આગળ વધો", "સાઇન આઉટ", "મહેમાન"],
  or: ["ସାଇନ୍ ଇନ୍", "ଅତିଥି ଭାବେ ଜାରି ରଖନ୍ତୁ", "ସାଇନ୍ ଆଉଟ୍", "ଅତିଥି"],
  pa: ["ਸਾਈਨ ਇਨ", "ਮਹਿਮਾਨ ਵਜੋਂ ਅੱਗੇ ਵਧੋ", "ਸਾਈਨ ਆਊਟ", "ਮਹਿਮਾਨ"],
  te: ["సైన్ ఇన్", "అతిథిగా కొనసాగించండి", "సైన్ అవుట్", "అతిథి"],
};
type Identity = {
  initialize: (opts: {
    client_id: string;
    nonce: string;
    callback: (response: { credential: string }) => void;
  }) => void;
  renderButton: (el: HTMLElement, options: Record<string, string>) => void;
};
async function googleButton() {
  const id = () =>
    (window as Window & { google?: { accounts: { id: Identity } } }).google
      ?.accounts.id;
  if (!id())
    await new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.onload = () => resolve();
      script.onerror = reject;
      document.head.append(script);
    });
  return id()!;
}
export type AccountStatus = { signedIn: boolean; clientId: string | null };
export function AccountMenu({
  lang,
  disabled,
  prepare,
  account,
  enterGuest,
}: {
  lang: Lang;
  disabled: boolean;
  prepare: () => Promise<void>;
  account: AccountStatus;
  enterGuest?: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    slot = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false),
    [failed, fail] = useState(false),
    [guest, setGuest] = useState(sessionStorage.getItem("guest") === "yes");
  const [sign, enter, logout, visitor] = actions[lang],
    t = labels(lang);
  const [shown, show] = useState(false);
  const landing = !!enterGuest;
  const displayGoogle = landing || shown;
  const [ready, setReady] = useState(false);
  const callback = useRef(change);
  callback.current = change;
  useEffect(() => {
    if (!displayGoogle || !account.clientId || account.signedIn) return;
    const container = slot.current!;
    let active = true;
    const client_id = account.clientId;
    async function mount() {
      setReady(false);
      fail(false);
      try {
        const [id, { nonce }] = await Promise.all([
          googleButton(),
          json("/api/account/challenge", {}),
        ]);
        if (!active) return;
        id.initialize({
          client_id,
          nonce,
          callback: ({ credential }) => {
            if (active) void callback.current("google", { credential });
          },
        });
        id.renderButton(container, {
          size: "large",
          theme: "outline",
          shape: "pill",
          locale: lang,
          text: "signin_with",
          width: String(
            Math.min(
              372,
              container.parentElement!.clientWidth,
              window.innerWidth - 54,
            ),
          ),
        });
        setReady(true);
      } catch {
        if (active) fail(true);
      }
    }
    void mount();
    return () => {
      active = false;
      container.replaceChildren();
    };
  }, [displayGoogle, account.clientId, account.signedIn, lang]);
  async function change(path: string, body = {}) {
    setBusy(true);
    try {
      await prepare();
      await json("/api/account/" + path, body);
      sessionStorage.removeItem("guest");
      localStorage.setItem("punar-account-change", Date.now().toString());
      location.reload();
    } catch {
      fail(true);
      setBusy(false);
    }
  }
  function open() {
    dialog.current?.showModal();
    show(true);
    fail(false);
  }
  const message =
    lang === "hi"
      ? "Google पर आपका पाठ और कार्ट अलग से सहेजे जाते हैं। साइन आउट के बाद अतिथि फिर से शुरुआत करेंगे।"
      : lang === "kn"
        ? "Google ಖಾತೆಯಲ್ಲಿ ಪಾಠ ಮತ್ತು ಕಾರ್ಟ್ ಪ್ರತ್ಯೇಕವಾಗಿ ಉಳಿಯುತ್ತವೆ. ಸೈನ್ ಔಟ್ ಮಾಡಿದಾಗ ಹೊಸ ಅತಿಥಿ ಅವಧಿ ಆರಂಭವಾಗುತ್ತದೆ."
        : "Google saves your lesson and cart separately. Signing out starts a new guest session without previous guest progress.";
  const unavailable =
    lang === "hi"
      ? "Google साइन इन अभी उपलब्ध नहीं है।"
      : lang === "kn"
        ? "Google ಸೈನ್ ಇನ್ ಈಗ ಲಭ್ಯವಿಲ್ಲ."
        : "Google sign-in is currently unavailable.";
  const choices = (
    <>
      {account.clientId ? (
        <div className="googleSlot" ref={slot} aria-busy={!ready && !failed} />
      ) : (
        <p>{unavailable}</p>
      )}
      <button
        disabled={busy}
        onClick={() => {
          sessionStorage.setItem("guest", "yes");
          setGuest(true);
          dialog.current?.close();
          enterGuest?.();
          requestAnimationFrame(() =>
            document.querySelector<HTMLElement>("[data-session]")?.focus(),
          );
        }}
      >
        {enter}
      </button>
    </>
  );
  const status = (
    <>
      {failed && <p role="alert">{t.error}</p>}
      {busy && <p role="status">{t.wait}</p>}
    </>
  );
  if (landing)
    return (
      <>
        {choices}
        {status}
      </>
    );
  return (
    <>
      <button
        className="light accountButton"
        disabled={disabled}
        onClick={open}
        aria-haspopup="dialog"
      >
        <CircleUserRound />
        {account.signedIn ? "Google" : guest ? visitor : sign}
      </button>
      <dialog
        className="accountModal"
        aria-labelledby="loginTitle"
        ref={dialog}
        onClose={() => show(false)}
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
      >
        <h2 id="loginTitle">{account.signedIn ? "Google" : sign}</h2>
        <p>{message}</p>
        {account.signedIn ? (
          <button disabled={busy} onClick={() => change("logout")}>
            {logout}
          </button>
        ) : (
          choices
        )}
        {status}
        <button
          className="light"
          disabled={busy}
          onClick={() => dialog.current?.close()}
        >
          {t.close}
        </button>
      </dialog>
    </>
  );
}
