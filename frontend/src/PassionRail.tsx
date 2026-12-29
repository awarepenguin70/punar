import { useRef, useState, useEffect } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Amphora,
  Spool,
  Shirt,
  Palette,
  Sprout,
  Shell,
} from "lucide-react";
import { Art } from "./Art";
import type { Lang } from "./i18n";
const more: Record<Lang, string[]> = {
  en: [
    "Balcony gardening",
    "Crochet",
    "Knitting",
    "Sewing",
    "Pottery",
    "Painting",
  ],
  hi: [
    "बालकनी में बागवानी",
    "क्रोशिया",
    "ऊन की बुनाई",
    "सिलाई",
    "मिट्टी के बर्तन",
    "पेंटिंग",
  ],
  kn: [
    "ಬಾಲ್ಕನಿಯಲ್ಲಿ ತೋಟಗಾರಿಕೆ",
    "ಕ್ರೋಶೆ",
    "ಉಣ್ಣೆ ಹೆಣೆಯುವುದು",
    "ಹೊಲಿಗೆ",
    "ಮಣ್ಣಿನ ಪಾತ್ರೆ ಮಾಡುವುದು",
    "ಚಿತ್ರಕಲೆ",
  ],
  ta: ["பால்கனி தோட்டம்", "குரோஷே", "கம்பளி பின்னல்", "தையல்", "மண்பாண்டம்", "ஓவியம்"],
  te: ["బాల్కనీ తోట", "క్రోషే", "అల్లిక", "కుట్టుపని", "కుండల తయారీ", "చిత్రలేఖనం"],
  bn: [
    "বারান্দায় বাগান",
    "কুরুশের কাজ",
    "উল বোনা",
    "সেলাই",
    "মাটির কাজ",
    "ছবি আঁকা",
  ],
  mr: [
    "बाल्कनीत बागकाम",
    "क्रोशे",
    "लोकरीचे विणकाम",
    "शिवणकाम",
    "मातीची भांडी",
    "चित्रकला",
  ],
  gu: ["બાલ્કનીમાં બાગકામ", "ક્રોશે", "ઊનનું ગૂંથણ", "સીવણ", "માટીકામ", "ચિત્રકામ"],
  ml: [
    "ബാൽക്കണി തോട്ടം",
    "ക്രോഷെ",
    "കമ്പിളി നെയ്ത്ത്",
    "തയ്യൽ",
    "മൺപാത്ര നിർമാണം",
    "ചിത്രരചന",
  ],
  pa: [
    "ਬਾਲਕੋਨੀ ਵਿੱਚ ਬਾਗਬਾਨੀ",
    "ਕਰੋਸ਼ੀਆ",
    "ਉੱਨ ਬੁਣਨਾ",
    "ਸਿਲਾਈ",
    "ਮਿੱਟੀ ਦੇ ਭਾਂਡੇ",
    "ਚਿੱਤਰਕਾਰੀ",
  ],
  or: ["ବାଲକୋନି ବଗିଚା", "କ୍ରୋଶେ", "ଉଲ ବୁଣା", "ସିଲେଇ", "ମାଟି ପାତ୍ର", "ଚିତ୍ରକଳା"],
};
const icons = [Sprout, Shell, Spool, Shirt, Amphora, Palette];
export function PassionRail({
  lang,
  names,
  label,
  onPick,
}: {
  lang: Lang;
  names: string[];
  label: string;
  onPick: (name: string) => void;
}) {
  const rail = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({
    first: true,
    last: false,
    index: 0,
    end: 1,
  });
  const topics = [...names, ...more[lang]];
  useEffect(() => {
    const el = rail.current!;
    function sync() {
      const width = el.children[0].getBoundingClientRect().width + 20;
      setPos({
        first: el.scrollLeft < 2,
        last: el.scrollWidth - el.clientWidth - el.scrollLeft < 2,
        index: Math.round(el.scrollLeft / width),
        end: Math.max(
          1,
          Math.floor((el.scrollLeft + el.clientWidth + 21) / width),
        ),
      });
    }
    const resize = new ResizeObserver(sync);
    resize.observe(el);
    el.addEventListener("scroll", sync);
    return () => {
      resize.disconnect();
      el.removeEventListener("scroll", sync);
    };
  }, []);
  function move(n: number) {
    const el = rail.current!;
    el.scrollBy({
      left: n * (el.children[0].getBoundingClientRect().width + 20),
      behavior: matchMedia("(prefers-reduced-motion:reduce)").matches
        ? "instant"
        : "smooth",
    });
  }
  return (
    <section aria-labelledby="craftList">
      <div className="railNav">
        <button
          disabled={pos.first}
          aria-label={"← " + (topics[pos.index - 1] || label)}
          onClick={() => move(-1)}
        >
          <ArrowLeft />
        </button>
        <span>
          {pos.index + 1}
          {pos.end > pos.index + 1 ? "–" + pos.end : ""} / {topics.length}
        </span>
        <button
          disabled={pos.last}
          aria-label={"→ " + (topics[pos.end] || label)}
          onClick={() => move(1)}
        >
          <ArrowRight />
        </button>
      </div>
      <div
        className="passionRail"
        ref={rail}
        tabIndex={0}
        onKeyDown={(e) => {
          if (
            e.target === e.currentTarget &&
            ["ArrowLeft", "ArrowRight"].includes(e.key)
          ) {
            e.preventDefault();
            move(e.key === "ArrowLeft" ? -1 : 1);
          }
        }}
      >
        {topics.map((name, i) => {
          const Icon = icons[i - 3];
          return (
            <article key={name}>
              <div className={"art a" + (i % 3)}>
                {i < 3 ? (
                  <Art i={i} />
                ) : (
                  <div className="motif">
                    <Icon aria-hidden strokeWidth={1.45} />
                  </div>
                )}
              </div>
              <div className="pad">
                <h3>{name}</h3>
                <button className="light" onClick={() => onPick(name)}>
                  {label}
                  <ArrowRight />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
