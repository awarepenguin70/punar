import { useRef, useEffect, useState } from "react";
import { capture } from "./voice";
import { record } from "./audio";
import type { Lang } from "./i18n";

type Phase = "idle" | "listening" | "thinking" | "talking";
type Options = {
  live: boolean;
  lang: Lang;
  greeting: string;
  respond: (words: string, signal: AbortSignal) => Promise<string>;
  display: (text: string) => void;
  stopped: (reason: string) => void;
};
const exit =
  /^(?:please )?(?:stop(?: listening| talking| now| the conversation)?|goodbye|bye|end (?:the )?(?:conversation|session|chat)|that's all|बस|रुको|रुक जाओ|बातचीत बंद करो|बात करना बंद करो|अलविदा|ಸಾಕು|ನಿಲ್ಲಿಸಿ|ಮಾತು ನಿಲ್ಲಿಸಿ|போதும்|நிறுத்து|நிறுத்துங்கள்|வணக்கம் முடிக்கவும்)[.।!?\s]*$/i;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
async function api(path: string, body: Blob | object, signal: AbortSignal) {
  const res = await fetch("/api/voice/" + path, {
    method: "POST",
    headers: {
      "X-Punar": "1",
      "Content-Type": body instanceof Blob ? "audio/wav" : "application/json",
    },
    body: body instanceof Blob ? body : JSON.stringify(body),
    signal: AbortSignal.any([signal, AbortSignal.timeout(25000)]),
  });
  if (!res.ok) throw Error("voice");
  return res;
}

// Clean up on normal completion and abort, including while permission is pending.
function operation<T>(
  signal: AbortSignal,
  begin: (done: (x: T) => void, fail: () => void) => () => void,
  timeout: number,
) {
  return new Promise<T>((resolve, reject) => {
    signal.throwIfAborted();
    let cleanup = () => {},
      over = false;
    const finish = () => {
      if (over) return;
      over = true;
      clearTimeout(timer);
      signal.removeEventListener("abort", fail);
      cleanup();
    };
    const fail = () => {
      if (!over) {
        finish();
        reject(Error("interrupted"));
      }
    };
    const timer = setTimeout(fail, timeout);
    signal.addEventListener("abort", fail, { once: true });
    try {
      cleanup = begin((value) => {
        if (!over) {
          finish();
          resolve(value);
        }
      }, fail);
      if (over) cleanup();
    } catch {
      fail();
    }
  });
}
export function useConversation(options: Options) {
  const latest = useRef(options);
  latest.current = options;
  const active = useRef<AbortController | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const stop = (reason = "") => {
    if (!active.current) return;
    const session = active.current;
    active.current = null;
    session.abort();
    setPhase("idle");
    latest.current.stopped(reason);
  };
  useEffect(() => {
    const hidden = () => {
      if (document.hidden) stop("ended");
    };
    const end = () => stop("ended");
    const touch = (event: Event) => {
      const el = event.target;
      if (
        el instanceof Element &&
        el.closest("button,select,input,textarea,summary,a") &&
        !el.closest("[data-session]")
      )
        stop();
    };
    window.addEventListener("pagehide", end);
    document.addEventListener("visibilitychange", hidden);
    document.addEventListener("click", touch, true);
    return () => {
      window.removeEventListener("pagehide", end);
      document.removeEventListener("visibilitychange", hidden);
      document.removeEventListener("click", touch, true);
      active.current?.abort();
    };
  }, []);
  async function start() {
    if (active.current) {
      stop("ended");
      return;
    }
    const session = new AbortController();
    active.current = session;
    const { signal } = session;
    const { live, lang } = latest.current;
    const player = new Audio();
    const timeout = setTimeout(
      () => {
        if (active.current === session) stop("ended");
      },
      15 * 60 * 1000,
    );
    let stream: MediaStream | undefined;
    const release = () => stream?.getTracks().forEach((track) => track.stop());
    signal.addEventListener("abort", release, { once: true });
    try {
      setPhase("thinking");
      if (live) {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true },
        });
        signal.throwIfAborted();
        stream.getAudioTracks().forEach((track) => (track.enabled = false));
      }
      let reply = latest.current.greeting;
      while (!signal.aborted) {
        latest.current.display(reply);
        setPhase("thinking");
        if (live) {
          const response = await api(
            "synthesize",
            { lang, text: reply.slice(0, 2300) },
            signal,
          );
          const audio = await response.blob();
          signal.throwIfAborted();
          const url = URL.createObjectURL(audio);
          try {
            await operation<void>(
              signal,
              (done, fail) => {
                player.onended = () => done();
                player.onerror = fail;
                player.src = url;
                player.onplaying = () => setPhase("talking");
                player.play().catch(fail);
                return () => {
                  player.onplaying = null;
                  player.onerror = null;
                  player.onended = null;
                  player.pause();
                  player.removeAttribute("src");
                };
              },
              90000,
            );
          } finally {
            URL.revokeObjectURL(url);
          }
        } else {
          setPhase("talking");
          await operation<void>(
            signal,
            (done, fail) => {
              const speech = new SpeechSynthesisUtterance(reply);
              speech.lang = lang + "-IN";
              speech.rate = 0.92;
              speech.onend = () => done();
              speech.onerror = fail;
              window.speechSynthesis.speak(speech);
              return () => {
                speech.onend = null;
                speech.onerror = null;
                window.speechSynthesis.cancel();
              };
            },
            90000,
          );
        }
        await wait(330);
        signal.throwIfAborted();
        setPhase("listening");
        let words = "";
        if (stream) {
          const mic = stream;
          mic.getAudioTracks().forEach((track) => (track.enabled = true));
          const clip = await operation<Blob>(
            signal,
            (done, fail) => {
              let cancel: (() => void) | undefined,
                closed = false;
              record(done, true, mic)
                .then((fn) => {
                  cancel = fn;
                  if (closed) fn();
                })
                .catch(fail);
              return () => {
                closed = true;
                cancel?.();
                mic
                  .getAudioTracks()
                  .forEach((track) => (track.enabled = false));
              };
            },
            32000,
          );
          if (clip.size > 44) {
            setPhase("thinking");
            const resp = await api("transcribe?lang=" + lang, clip, signal);
            words = (await resp.json()).text.trim();
          }
        } else {
          words = await operation<string>(
            signal,
            (done, fail) => {
              let transcript = "";
              const cancel = capture(
                lang,
                (x) => {
                  transcript = x;
                },
                () => done(transcript),
                fail,
              );
              return () => {
                try {
                  cancel();
                } catch {}
              };
            },
            32000,
          );
        }
        signal.throwIfAborted();
        if (!words || exit.test(words.trim())) {
          stop(words ? "ended" : "quietEnd");
          break;
        }
        setPhase("thinking");
        reply = await latest.current.respond(words, signal);
        signal.throwIfAborted();
        await wait(40);
      }
    } catch (e) {
      if (!signal.aborted)
        stop(
          e instanceof DOMException && e.name === "NotAllowedError"
            ? "unavailable"
            : "voiceFailed",
        );
    } finally {
      clearTimeout(timeout);
      release();
    }
  }
  return { phase, start, stop, active: phase !== "idle" };
}
