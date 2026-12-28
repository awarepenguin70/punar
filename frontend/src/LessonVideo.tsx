import {
  useState,
  useEffect,
  useRef,
  useImperativeHandle,
  forwardRef,
} from "react";
import { labels, type Lang } from "./i18n";

// YouTube IDs in catalog order: project, lesson, instruction.
// A single demonstration can cover both instructions of the lesson.
export const demonstrations = [
  [
    ["5-T7jvqQ6Mw", "3_v4IWCfE7w"],
    ["9PpPsHLC9FQ", "9wKOt3BFC-0"],
    ["FdJ8rmuV3_Y"],
  ],
  [["lN_oJzkbCS4"], ["131NMv3O3mk"], ["GHeiQJrdSCQ"]],
  [["S4gOaxWf3MU", "6znUd5meTOk"], ["riTKhqABeXY"], ["5FLhvIxlv5o"]],
];
export type Command = "play" | "pause" | "replay" | "slow" | "normal" | "close";
export function videoCommand(q: string, opened: boolean): Command | undefined {
  const video =
    /\b(video|tutorial|demo|clip|demonstration)\b|वीडियो|विडियो|ವೀಡಿಯೊ|ವಿಡಿಯೋ|காணொளி|வீடியோ/.test(
      q,
    );
  if (/don't|do not|मत |ಬೇಡ|வேண்டாம்/.test(q)) return;
  if (
    !video &&
    /show me how|show me again|show me the step|करके दिखा|ಮಾಡಿ ತೋರಿಸಿ|செய்து காட்டு/.test(
      q,
    )
  )
    return opened ? "replay" : "play";
  if (!video && !opened) return;
  if (
    (video || /^(close|hide)$/.test(q)) &&
    /close|hide|stop|बंद|ಮುಚ್ಚ|மூடு/.test(q)
  )
    return "close";
  if (/pause|रोक|रोको|ತಡೆ|ನಿಲ್ಲಿಸ|இடைநிறுத்து|நிறுத்து/.test(q)) return "pause";
  if (/replay|again|restart|from the beginning|फिर से|दोबारा|ಮತ್ತೆ|மீண்டும்/.test(q))
    return "replay";
  if (/speak|voice|बोल|ಮಾತಾಡ|பேச/.test(q)) return;
  if (/slow|half speed|धीम|धीरे|ನಿಧಾನ|மெதுவ/.test(q)) return "slow";
  if (/normal speed|regular speed|सामान्य|ಸಾಮಾನ್ಯ|இயல்பு/.test(q)) return "normal";
  if (
    video ||
    /^(please )?(play|resume|continue|चलाओ|जारी रखें|ಮುಂದುವರಿಸಿ|தொடர்)$/.test(q)
  )
    return "play";
}
type Player = {
  mute(): void;
  playVideo(): void;
  pauseVideo(): void;
  seekTo(t: number, allow: boolean): void;
  getAvailablePlaybackRates(): number[];
  setPlaybackRate(rate: number): void;

  destroy(): void;
  getIframe(): HTMLIFrameElement;
};
type API = { Player: new (el: HTMLElement, options: object) => Player };
let loading: Promise<API> | undefined;
function youtube() {
  const w = window as Window & {
    YT?: API;
    onYouTubeIframeAPIReady?: () => void;
  };
  if (w.YT?.Player) return Promise.resolve(w.YT);
  if (!loading)
    loading = new Promise<API>((resolve, reject) => {
      const script = document.createElement("script");
      const fail = () => {
        clearTimeout(timer);
        loading = undefined;
        script.remove();
        reject(Error("youtube"));
      };
      const timer = setTimeout(fail, 12000);
      w.onYouTubeIframeAPIReady = () => {
        clearTimeout(timer);
        if (w.YT?.Player) resolve(w.YT);
        else fail();
      };
      script.src = "https://www.youtube.com/iframe_api";
      script.onerror = fail;
      document.head.append(script);
    });
  return loading;
}
export type VideoHandle = {
  execute: (cmd: Command) => string;
  opened: () => boolean;
};
export const LessonVideo = forwardRef<
  VideoHandle,
  {
    ids: string[];
    lang: Lang;
    active: boolean;
    title: string;
    visualOnly?: boolean;
    pending?: boolean;
  }
>(({ ids, lang, active, title, pending, visualOnly }, ref) => {
  const t = labels(lang);
  const [picked, select] = useState("");
  const id = picked === "pending" ? (pending ? "" : ids[0]) : picked;
  useEffect(() => {
    if (picked === "pending" && !pending) select(id || "");
  }, [picked, pending, id]);
  const [message, show] = useState("");
  const [rate, setRate] = useState(1);

  const host = useRef<HTMLDivElement>(null);
  const yt = useRef<Player | null>(null);
  const desired = useRef<Command>("play");
  const voice = useRef(active);
  voice.current = active;

  const isOpen = !!picked;
  const apply = (cmd: Command, p: Player) => {
    if (cmd === "pause") {
      p.pauseVideo();
      return t.videoPaused;
    }
    if (cmd === "replay") p.seekTo(0, true);
    if (cmd === "slow" || cmd === "normal") {
      const n = cmd === "slow" ? 0.5 : 1;
      if (!p.getAvailablePlaybackRates().includes(n)) return t.noSpeed;
      p.setPlaybackRate(n);
    }
    if (voice.current) p.mute();
    p.playVideo();
    return cmd === "slow"
      ? t.halfSpeed
      : cmd === "normal"
        ? t.regular
        : cmd === "replay"
          ? t.replay
          : t.videoHint;
  };
  function reveal() {
    const bar = document.querySelector(".navVoice");
    const top =
      bar && getComputedStyle(bar).position === "sticky"
        ? bar.getBoundingClientRect().height
        : 0;
    if (host.current)
      window.scrollBy({
        top: host.current.getBoundingClientRect().top - top - 10,
        behavior: "instant",
      });
  }
  function execute(cmd: Command) {
    if (cmd === "close") {
      yt.current?.pauseVideo();
      select("");
      show("");
      return t.videoClosed;
    }
    if (!ids.length) return t.videoError;
    desired.current = cmd;
    if (!isOpen && cmd === "pause") return t.videoPaused;
    if (!isOpen) select(pending ? "pending" : ids[0]);
    if (cmd !== "pause" && isOpen && active) reveal();
    const reply = yt.current ? apply(cmd, yt.current) : t.videoHint;
    show(reply);
    return reply;
  }
  useImperativeHandle(ref, () => ({ execute, opened: () => isOpen }));
  useEffect(() => {
    if (active) yt.current?.mute();
  }, [active]);
  useEffect(() => {
    if (!id || !host.current) return;
    reveal();
    const el = document.createElement("div");
    host.current.replaceChildren(el);
    let disposed = false,
      player: Player | undefined;
    setRate(1);
    const failed = () => {
      if (disposed) return;
      clearTimeout(timer);
      show(t.videoError);
      select("");
    };
    const timer = setTimeout(failed, 20000);
    youtube()
      .then((api) => {
        if (disposed) return;
        player = new api.Player(el, {
          videoId: id,
          width: "100%",
          height: "100%",
          host: "https://www.youtube-nocookie.com",
          playerVars: {
            origin: location.origin,
            playsinline: 1,
            controls: 1,
            hl: lang,
            cc_load_policy: 1,
            cc_lang_pref: lang,
            rel: 0,
          },
          events: {
            onReady: ({ target: p }: { target: Player }) => {
              if (disposed) return;
              clearTimeout(timer);
              yt.current = p;
              p.getIframe().title = title;
              if (voice.current) reveal();
              p.mute();
              show(apply(desired.current, p));
            },
            onError: failed,
            onAutoplayBlocked: () => {
              if (!disposed) show(t.tapVideo);
            },
            onPlaybackRateChange: ({ data }: { data: number }) => {
              if (!disposed) setRate(data);
            },
            onStateChange: ({ data }: { data: number }) => {
              if (!disposed && data === 0) show(t.practice);
            },
          },
        });
      })
      .catch(failed);
    return () => {
      disposed = true;
      clearTimeout(timer);
      yt.current = null;
      player?.destroy();
    };
  }, [id, lang]);
  if (!ids.length) return null;
  return (
    <div className="demoVideo" data-video-controls="">
      {visualOnly && <small>{t.visualOnly}</small>}
      {!isOpen ? (
        <button onClick={() => execute("play")}>
          <span aria-hidden="true">▶</span>
          {t.watch}
        </button>
      ) : (
        <>
          <div ref={host} className="movie" />
          <div className="row">
            {(
              [
                "pause",
                "play",
                "replay",
                rate === 1 ? "slow" : "normal",
                "close",
              ] as Command[]
            ).map((cmd) => (
              <button
                key={cmd}
                aria-label={
                  cmd === "slow"
                    ? t.halfSpeed
                    : cmd === "normal"
                      ? t.regular
                      : undefined
                }
                onClick={() => execute(cmd)}
              >
                {
                  {
                    pause: t.pause,
                    play: t.resume,
                    replay: t.replay,
                    slow: "0.5×",
                    normal: "1×",
                    close: t.close,
                  }[cmd]
                }
              </button>
            ))}
          </div>
        </>
      )}
      {message && <small role="status">{message}</small>}
      {ids.length > 1 && (
        <button
          className="light"
          onClick={() => {
            desired.current = "play";
            select(ids[(ids.indexOf(id || ids[0]) + 1) % ids.length]);
            show(t.videoHint);
          }}
        >
          {t.anotherVideo}
        </button>
      )}
    </div>
  );
});
