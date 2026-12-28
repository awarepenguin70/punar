import { converse } from "./realtime";
import { recorded } from "./practice";
import { useRef, useEffect, useState } from "react";
import { capture } from "./voice";
import { playAndListen } from "./duplex";
import { localCommand, type Lang } from "./i18n";

export type Phase =
  "connecting" | "reconnecting" | "idle" | "listening" | "thinking" | "talking";
export type Options = {
  realtime: boolean;
  speaker: string;
  live: boolean;
  speed: number;
  listenTime: () => number;
  lang: Lang;
  greeting: string;
  respond: (
    words: string,
    signal: AbortSignal,
    begin?: (sentence: string) => void,
  ) => Promise<string>;
  display: (text: string) => void;
  stopped: (reason: string) => void;
};
const exit =
  /^(?:please )?(?:stop(?: listening| talking| now| the conversation)?|turn off (?:the )?(?:mic|microphone)|mute(?: the)? mic|माइक बंद करो|ಮೈಕ್ ಆಫ್|மைக் நிறுத்து|goodbye|bye|end (?:the )?(?:conversation|session|chat)|that's all|बस|रुको|रुक जाओ|बातचीत बंद करो|बात करना बंद करो|अलविदा|ಸಾಕು|ನಿಲ್ಲಿಸಿ|ಮಾತು ನಿಲ್ಲಿಸಿ|போதும்|நிறுத்து|நிறுத்துங்கள்|வணக்கம் முடிக்கவும்)[.।!?\s]*$/i;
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
  const mic = useRef<MediaStream | null>(null);
  const active = useRef<AbortController | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [partial, caption] = useState("");
  const [muted, setMuted] = useState(false);
  const mutedRef = useRef(false);
  const toggle = () => {
    mutedRef.current = !mutedRef.current;
    setMuted(mutedRef.current);
    mic.current
      ?.getAudioTracks()
      .forEach((t) => (t.enabled = !mutedRef.current));
  };
  const stop = (reason = "") => {
    if (!active.current) return;
    const session = active.current;
    active.current = null;
    mutedRef.current = false;
    setMuted(false);
    caption("");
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
        !el.closest(
          "[data-session],[data-mute],[data-video-controls],.undoVoice",
        )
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
    const { live } = latest.current;
    let context: AudioContext | undefined;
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
        context = new AudioContext({ sampleRate: 16000 });
        await context.resume();
        signal.throwIfAborted();
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
        signal.throwIfAborted();
        if (latest.current.realtime) {
          mic.current = stream;
          const reason = await converse(
            context,
            stream,
            signal,
            () => latest.current,
            setPhase,
            caption,
            exit,
            () => mutedRef.current,
          );
          if (active.current === session) stop(reason);
          return;
        }
        stream.getAudioTracks().forEach((track) => (track.enabled = false));
      }
      let reply = latest.current.greeting;
      while (!signal.aborted) {
        const { lang, speed, listenTime } = latest.current;
        latest.current.display(reply);
        setPhase("thinking");
        let words = "";
        if (stream && context) {
          // Capture immediately, including while the network prepares the reply.
          const ctx = context,
            mic = stream;
          const synthesis = new AbortController();
          const decoded = api(
            "synthesize",
            { lang, text: reply.slice(0, 2300) },
            AbortSignal.any([signal, synthesis.signal]),
          )
            .then((r) => r.arrayBuffer())
            .then((bytes) => ctx.decodeAudioData(bytes));
          const clip = await operation<Blob>(
            signal,
            (done, fail) =>
              playAndListen(
                ctx,
                mic,
                decoded,
                () => synthesis.abort(),
                speed,
                listenTime(),
                setPhase,
                done,
                fail,
              ),
            150000 + listenTime(),
          );
          signal.throwIfAborted();
          if (clip.size > 44) {
            setPhase("thinking");
            const resp = await api("transcribe?lang=" + lang, clip, signal);
            words = (await resp.json()).text.trim();
          }
        } else {
          setPhase("talking");
          await operation<void>(
            signal,
            (done, fail) => {
              const src = recorded(lang, reply);
              if (src) {
                const audio = new Audio(src);
                audio.playbackRate = speed;
                audio.onended = () => done();
                audio.onerror = fail;
                audio.play().catch(fail);
                return () => {
                  audio.onended = null;
                  audio.onerror = null;
                  audio.pause();
                };
              }
              const speech = new SpeechSynthesisUtterance(reply);
              speech.lang = lang + "-IN";
              speech.rate = 0.92 * speed;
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
          await wait(330);
          signal.throwIfAborted();
          setPhase("listening");
          const until = Date.now() + listenTime();
          do {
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
            if (words || listenTime() <= 15000) break;
            await wait(250);
          } while (Date.now() < until && !signal.aborted);
        }
        signal.throwIfAborted();
        if (!words || exit.test(localCommand(words.trim(), lang))) {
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
      void context?.close();
      clearTimeout(timeout);
      if (mic.current === stream) mic.current = null;
      release();
    }
  }
  return {
    phase,
    start,
    stop,
    partial,
    muted,
    toggle,
    active: phase !== "idle",
  };
}
