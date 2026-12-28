import { langs, type Lang } from "./i18n";
import type { Plan } from "./catalog";

export function preference(text: string) {
  if (
    /extra large|largest|much bigger|सबसे बड़ा|बहुत बड़ा|ಅತಿ ದೊಡ್ಡ|மிகப் பெரிய/.test(
      text,
    )
  )
    return { size: 2 };
  if (
    /bigger|larger|large (text|font)|बड़े अक्षर|बड़ा कर|अक्षर बड़े|ದೊಡ್ಡ|பெரி/.test(
      text,
    )
  )
    return { size: 1 };
  if (/smaller|regular (text|size)|normal (text|size)|छोट|ಸಣ್ಣ|சிறிய/.test(text))
    return { size: 0 };
  if (/slow|धीरे|धीमी|ನಿಧಾನ|மெதுவா/.test(text)) return { speed: 0.85 };
  if (/faster|speed up|तेज़|तेज बोल|ವೇಗ|வேகமா/.test(text)) return { speed: 1.12 };
  if (
    /normal speed|regular speed|सामान्य गति|ಸಾಮಾನ್ಯ ವೇಗ|வழக்கமான வேகம்/.test(text)
  )
    return { speed: 1 };
}
export const isWait =
  /^(please )?(pause|wait|hold on|give me (a|one|two|2|1) (minute|minutes)|let me try|रुकिए|थोड़ा रुको|दो मिनट|इंतज़ार|कृपया रुकें|ಕಾಯಿರಿ|ಸ್ವಲ್ಪ ತಾಳಿ|காத்திரு|கொஞ்சம் பொறு|இடைநிறுத்து)/i;
export const isResume =
  /^(please )?(resume|continue|start again|i.m ready|i am ready|ready|go on|carry on|where (was i|were we|did i leave off)|मैं कहाँ थी|ಎಲ್ಲಿದ್ದೆ|எங்கே விட்டேன்|जारी|आगे|फिर से शुरू|तैयार|ಮುಂದುವರಿ|ತಯಾರ|தொடர்|தயார்)/i;
export const isDiscover =
  /find (me )?a hobby|suggest|discover|not sure|don.t know what|what can i|सुझा|पसंद नहीं पता|ಹವ್ಯಾಸ|பொழுதுபோக்கு/;
export const isDone =
  /^(done|next|next step|finished|i.m done|i finished|i did it|हो गया|पूरा हुआ|अगला|ಆಯಿತು|ಮುಂದೆ|முடிந்தது|அடுத்து)$/;

export function tasks(step?: Plan["steps"][number]) {
  return (
    step?.instruction
      .match(/[^.!?।]+[.!?।]*/gu)
      ?.map((s) => s.trim())
      .filter(Boolean) ?? []
  );
}
export function preferences() {
  try {
    const { size, speed } = JSON.parse(
      localStorage.getItem("punar-access") || "{}",
    );
    return {
      size: [0, 1, 2].includes(size) ? Number(size) : 0,
      speed: [0.85, 1, 1.12].includes(speed) ? Number(speed) : 1,
    };
  } catch {
    return { size: 0, speed: 1 };
  }
}
export function languageRequest(q: string): Lang | undefined {
  const extra = [
    "bengali",
    "gujarati",
    "malayalam",
    "marathi",
    "odia",
    "punjabi",
    "telugu",
  ];
  const target = q.replace(
    /^(?:please )?(?:speak in |speak |switch to |change to |talk in )/,
    "",
  );
  const code = (Object.keys(langs) as Lang[]).find(
    (l, i) =>
      target === langs[l].normalize("NFC").toLowerCase() ||
      target === extra[i - 4],
  );
  if (code) return code;
  if (
    !/^(?:please |speak |change to |switch to |talk in |speak in )?(english|hindi|tamil|kannada|हिंदी|हिन्दी|अंग्रेजी|ಕನ್ನಡ|தமிழ்)( please| में बोलो| में|ದಲ್ಲಿ|ல்)?$/.test(
      q,
    )
  )
    return;
  if (/hindi|हिंदी|हिन्दी/.test(q)) return "hi";
  if (/kannada|ಕನ್ನಡ/.test(q)) return "kn";
  if (/tamil|தமிழ்/.test(q)) return "ta";
  return "en";
}
