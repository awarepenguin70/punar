import type { Lang } from "./i18n";
interface Recognition {
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  onresult: (e: { results: { transcript: string }[][] }) => void;
  onerror: (e: { error: string }) => void;
  onend: () => void;
}
type Engine = new () => Recognition;
const browser = window as Window & {
  SpeechRecognition?: Engine;
  webkitSpeechRecognition?: Engine;
};
export const EngineClass =
  browser.SpeechRecognition || browser.webkitSpeechRecognition;
export function capture(
  lang: Lang,
  result: (x: string) => void,
  finish: () => void,
  error: () => void,
  interim = false,
) {
  if (!EngineClass) throw Error();
  const engine = new EngineClass();
  engine.interimResults = interim;
  engine.lang = lang + "-IN";
  engine.onresult = (e) => result(e.results[0][0].transcript.slice(0, 240));
  engine.onerror = (e) => {
    if (e.error !== "no-speech") error();
  };
  engine.onend = () => {
    clearTimeout(timer);
    finish();
  };
  engine.start();
  const timer = setTimeout(() => engine.stop(), 30000);
  return () => engine.stop();
}
export function intent(x: string) {
  if (
    !/learn|सीख|ಕಲಿ|கற்க/i.test(x) &&
    /sell|\bearn|my shop|कमाई|बेच|दुकान|ಗಳಿಕೆ|ಮಾರಾಟ|ಅಂಗಡಿ|கடை|விற்|வருமான/i.test(x)
  )
    return "sell";
  if (
    /suppl|material|buy|needle|सामान|सामग्री|खरीद|ಸಾಮಗ್ರಿ|ಖರೀದಿ|பொரு|வாங்க/i.test(x)
  )
    return "supplies";
  if (
    /help|where.*click|what.*next|how.*start|क्या कर|कैसे शुरू|ಏನು ಮಾಡ|என்ன செய்|continue|resume|next step|जारी|अगला|ಮುಂದುವ|ಮುಂದಿನ|தொடர|அடுத்த/i.test(
      x,
    )
  )
    return "resume";
  if (/embro|कढ़|कढ|कड़|कड़|ಕಸೂ|தைய/i.test(x)) return 0;
  if (/garden|mint|बाग|पौध|ತೋಟ|ಸಸಿ|தோட்ட|செடி/i.test(x)) return 1;
  if (/rangoli|रंग|ರಂಗ|கோல/i.test(x)) return 2;
  return null;
}
