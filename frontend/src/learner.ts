import type { Lang } from "./i18n";
export type Learner = {
  passion: string;
  kind: string;
  experience: string;
  constraints: string;
};
export type Answer = Learner & {
  intent: "switch" | "learn" | "question" | "suggest";
  reply: string;
};
export const empty: Learner = {
  passion: "",
  kind: "",
  experience: "",
  constraints: "",
};
const questions: Record<Lang, [string, string, string, string]> = {
  en: [
    "What kind of {p} would you like to learn?",
    "What have you tried so far? It’s fine if this is your first time.",
    "I’ll build your lesson around that.",
    "I’m putting your lesson together.",
  ],
  hi: [
    "आप किस तरह की {p} सीखना चाहेंगी?",
    "आपने अब तक क्या सीखा है? पहली बार कर रही हैं तो भी ठीक है।",
    "हम उसी हिसाब से सीखेंगे।",
    "आपका पाठ तैयार कर रही हूँ।",
  ],
  kn: [
    "ಯಾವ ರೀತಿಯ {p} ಕಲಿಯಲು ಇಷ್ಟ?",
    "ಈಗಾಗಲೇ ಏನು ಪ್ರಯತ್ನಿಸಿದ್ದೀರಿ? ಮೊದಲ ಬಾರಿಯಾದರೂ ಪರವಾಗಿಲ್ಲ.",
    "ಅದಕ್ಕೆ ತಕ್ಕಂತೆ ಕಲಿಯೋಣ.",
    "ಪಾಠ ಸಿದ್ಧಪಡಿಸುತ್ತಿದ್ದೇನೆ.",
  ],
  ta: [
    "எந்த வகையான {p} கற்றுக்கொள்ள விரும்புகிறீர்கள்?",
    "இதுவரை என்ன முயன்றீர்கள்? முதல் முறையாக இருந்தாலும் பரவாயில்லை.",
    "அதற்கேற்ப கற்போம்.",
    "பாடத்தைத் தயாரிக்கிறேன்.",
  ],
  bn: [
    "কোন ধরনের {p} শিখতে চান?",
    "আগে কী চেষ্টা করেছেন? প্রথমবার হলেও অসুবিধা নেই।",
    "সেই অনুযায়ী শিখব।",
    "পাঠ তৈরি করছি।",
  ],
  gu: [
    "કેવા પ્રકારનું {p} શીખવું છે?",
    "પહેલાં શું કર્યું છે? પહેલી વાર હોય તો પણ ચાલે.",
    "એ પ્રમાણે શીખીશું.",
    "પાઠ તૈયાર કરું છું.",
  ],
  ml: [
    "ഏതു തരം {p} പഠിക്കാൻ ആഗ്രഹിക്കുന്നു?",
    "ഇതുവരെ എന്താണ് ചെയ്തുനോക്കിയത്? ആദ്യമായാലും സാരമില്ല.",
    "അതിനനുസരിച്ച് പഠിക്കാം.",
    "പാഠം തയ്യാറാക്കുന്നു.",
  ],
  mr: [
    "कोणत्या प्रकारची {p} शिकायची आहे?",
    "आधी काय करून पाहिलं आहे? पहिलीच वेळ असली तरी चालेल.",
    "त्यानुसार शिकूया.",
    "धडा तयार करत आहे.",
  ],
  or: [
    "କେଉଁ ପ୍ରକାରର {p} ଶିଖିବାକୁ ଚାହାନ୍ତି?",
    "ଆଗରୁ କ’ଣ କରିଛନ୍ତି? ପ୍ରଥମ ଥର ହେଲେ ବି ଚଳିବ।",
    "ସେହି ଅନୁସାରେ ଶିଖିବା।",
    "ପାଠ ପ୍ରସ୍ତୁତ କରୁଛି।",
  ],
  pa: [
    "ਤੁਸੀਂ ਕਿਸ ਤਰ੍ਹਾਂ ਦੀ {p} ਸਿੱਖਣਾ ਚਾਹੁੰਦੇ ਹੋ?",
    "ਪਹਿਲਾਂ ਕੀ ਅਜ਼ਮਾਇਆ ਹੈ? ਪਹਿਲੀ ਵਾਰ ਹੈ ਤਾਂ ਵੀ ਠੀਕ ਹੈ।",
    "ਉਸ ਮੁਤਾਬਕ ਸਿੱਖਾਂਗੇ।",
    "ਸਬਕ ਤਿਆਰ ਕਰ ਰਹੀ ਹਾਂ।",
  ],
  te: [
    "ఎలాంటి {p} నేర్చుకోవాలని ఉంది?",
    "ఇప్పటివరకు ఏమి ప్రయత్నించారు? మొదటిసారి అయినా పరవాలేదు.",
    "దానికి తగ్గట్టు నేర్చుకుందాం.",
    "పాఠం సిద్ధం చేస్తున్నాను.",
  ],
};
export function stage(p: Learner) {
  return !p.passion
    ? "passion"
    : !p.kind
      ? "kind"
      : !p.experience
        ? "experience"
        : "ready";
}
export function question(p: Learner, lang: Lang) {
  const [kind, experience] = questions[lang];
  if (!p.kind) return kind.replace("{p}", p.passion);
  return experience;
}
export function summary(p: Learner, lang: Lang) {
  if (lang === "en") {
    const topic = p.kind;
    return (
      "Let’s focus on " +
      topic +
      ". " +
      (/never|first time|beginner|^no$|^nope$|nothing|no experience|not yet|new to/i.test(
        p.experience,
      )
        ? "We’ll start from the basics."
        : "We’ll build on what you know.")
    );
  }
  return p.kind + ". " + questions[lang][2];
}
export const preparing = (lang: Lang) => questions[lang][3];
export const clean = (s: string) =>
  s
    .trim()
    .replace(/[।.!?,]+$/g, "")
    .trim();
const named =
  /^(?:(?:i want to|i.d like to|i would like to|please) )?(?:learn |try |teach me |start )?(rangoli|hand embroidery|embroidery|balcony gardening|gardening|knitting|crochet|pottery|painting|sewing|रंगोली|कढ़ाई|बागवानी)$/i;
export function justPassion(words: string) {
  // Keep a named hobby even if the welcome model misses a short utterance.
  // Compound requests with experience or constraints still go to the model.
  const text = clean(words).normalize("NFC");
  return (
    text.match(named)?.[1] ??
    text.match(
      /^(?:मुझे |मैं )?(रंगोली|कढ़ाई|बागवानी|बालकनी में बागवानी|क्रोशिया|क्रोशे|सिलाई|बुनाई|ऊन की बुनाई|मिट्टी के बर्तन(?: बनाना)?|पेंटिंग)(?: सीख(?:ना|नी)(?: है| चाहती हूँ| चाहता हूँ)?)?$/,
    )?.[1] ??
    text.match(
      /^(?:ನನಗೆ |ನಾನು )?(ರಂಗೋಲಿ|ಕಸೂತಿ|ತೋಟಗಾರಿಕೆ|ಬಾಲ್ಕನಿಯಲ್ಲಿ ತೋಟಗಾರಿಕೆ|ಕ್ರೋಶೆ|ಕ್ರೋಶಾ|ಉಣ್ಣೆ ಹೆಣೆಯುವುದು|ಹೆಣಿಗೆ|ಹೊಲಿಗೆ|ಮಣ್ಣಿನ ಪಾತ್ರೆ ಮಾಡುವುದು|ಚಿತ್ರಕಲೆ)(?: ಕಲಿಯ(?:ಬೇಕು| ಬೇಕು|ಲು ಇಷ್ಟ|ಬೇಕಿದೆ))?$/,
    )?.[1]
  );
}
export function merge(
  previous: Learner,
  answer: Answer,
  words: string,
): Learner {
  const text = clean(words);
  const switchTo =
    answer.intent === "switch" ||
    !!(
      answer.passion &&
      previous.passion &&
      answer.passion.toLowerCase() !== previous.passion.toLowerCase() &&
      /instead|switch|rather|actually|want to learn|सीखना/i.test(words)
    );
  const old =
    switchTo &&
    answer.passion &&
    answer.passion.toLowerCase() !== previous.passion.toLowerCase()
      ? empty
      : previous;
  const passion =
    clean(answer.passion) ||
    old.passion ||
    text.match(/(?:learn|teach me|try) ([^.,!?]+)/i)?.[1] ||
    "";
  let kind = clean(answer.kind),
    experience = clean(answer.experience);
  if (
    kind.toLowerCase() === passion.toLowerCase() ||
    experience.toLowerCase().includes(kind.toLowerCase())
  )
    kind = "";
  if (
    !experience &&
    old.kind &&
    /^(?:nothing|none|not yet|never|no|nothing yet|first time)$/i.test(text)
  )
    experience = text;
  if (
    old.passion &&
    answer.passion &&
    !switchTo &&
    old.passion.toLowerCase() !== answer.passion.toLowerCase() &&
    !kind
  )
    kind = answer.passion;
  if (
    !!experience &&
    old.kind &&
    kind &&
    /^(i know|i can|i have|i already|i.ve|i used to)/i.test(text) &&
    !/(want|learn|try|instead)/i.test(text)
  )
    kind = "";
  if (
    !experience &&
    /\b(beginner|first time|no experience|never (tried|done)|new to|i know|i already know)\b|पहली बार/i.test(
      text,
    )
  )
    experience = text;
  if (
    !switchTo &&
    old.passion &&
    !kind &&
    !experience &&
    !answer.constraints &&
    !/^(yes|ok|okay|sure|हाँ|हां)$/i.test(text)
  ) {
    if (!old.kind) kind = text;
    else if (!old.experience) experience = text;
  }
  // Keep secondary goals even when extraction only captured the first clause.
  const focus = text.match(
    /(?:improve|work on|focus on|practise|practice|master) (?:my )?([^.!?,]+)/i,
  )?.[1];
  if (
    focus &&
    ![kind, old.kind].join(" ").toLowerCase().includes(focus.toLowerCase())
  )
    kind = [old.kind || kind, focus].filter(Boolean).join(", ");
  const extra = text.match(
    /\b\d+\s*(?:minutes?|mins?|hours?)\b(?: a day| per day)?/i,
  )?.[0];
  return {
    passion: (old.passion || passion).slice(0, 80),
    kind: (kind || old.kind).slice(0, 110),
    experience: (experience || old.experience).slice(0, 150),
    constraints: [
      ...new Set(
        [old.constraints, clean(answer.constraints) || extra || ""].filter(
          Boolean,
        ),
      ),
    ]
      .join(", ")
      .slice(-85),
  };
}

// Match a whole answer so "anything except flowers" still goes to the interview.
export function delegatesChoice(words: string) {
  const text = clean(words)
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/[.,!]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (
    /^(?:(?:मुझे )?(?:नहीं पता|पता नहीं)[, ]*|(?:ನನಗೆ )?ಗೊತ್ತಿಲ್ಲ[, ]*)?(?:आप (?:ही )?(?:बताइए|बताइये|चुनिए|चुनें|चुन लो)|ನೀವೇ (?:ಆಯ್ಕೆ ಮಾಡಿ|ಹೇಳಿ|ಆರಿಸಿ|ಆಯ್ಕೆಮಾಡಿ))$/.test(
      text,
    )
  )
    return true;
  const choice = text
    .replace(/^punar +| +punar$/g, "")
    .replace(/^(?:please |can you |could you |will you )/, "");
  if (
    /^(?:i (?:don't|dont|do not) know(?: what (?:to (?:learn|choose|try)|kind|i want(?: to (?:learn|try))?))?|(?:i'm |i am )?(?:not sure|unsure)|no idea|(?:you )?(?:choose|pick|decide|suggest)(?: something| one| it)?(?: for me)?(?: please)?|surprise me|whatever you like|मुझे नहीं पता|पता नहीं|आप चुनें|आप ही बताइए|आप बताइए|आप चुन लो|ನನಗೆ ಗೊತ್ತಿಲ್ಲ|ಗೊತ್ತಿಲ್ಲ|ನೀವೇ ಆಯ್ಕೆ ಮಾಡಿ|தெரியாது|எனக்கு தெரியாது|நீங்களே தேர்வு செய்யுங்கள்|আমি জানি না|আপনি বেছে নিন|મને ખબર નથી|તમે પસંદ કરો|എനിക്കറിയില്ല|നിങ്ങൾ തിരഞ്ഞെടുക്കൂ|मला माहित नाही|मला माहीत नाही|तुम्ही निवडा|ମୁଁ ଜାଣିନି|ଆପଣ ବାଛନ୍ତୁ|ਮੈਨੂੰ ਨਹੀਂ ਪਤਾ|ਤੁਸੀਂ ਚੁਣੋ|నాకు తెలియదు|మీరు ఎంచుకోండి)$/.test(
      choice,
    )
  )
    return true;
  if (
    /^i (?:don't|dont|do not) know (?:please )?(?:you )?(?:choose|pick|decide)(?: for me)?$/.test(
      choice,
    )
  )
    return true;
  return /^(?:(?:i'm|i am) (?:fine|okay|ok|happy) with )?(?:anything(?: is fine| works| will do)?(?: (?:just )?whatever works)?|whatever(?: works| you suggest| you think is best)?|(?:please )?you (?:choose|decide|pick)|(?:choose|pick) for me|no preference|i (?:don't|do not) mind|कुछ भी(?: चलेगा)?|आप चुनिए|कुछ भी ठीक है)$/.test(
    text,
  );
}

export function suggestedGoal(passion: string, lang: Lang) {
  if (lang === "en") {
    if (/embroidery/i.test(passion)) return "a running stitch on scrap cloth";
    if (/rangoli/i.test(passion)) return "a small flower rangoli on the floor";
    if (/garden/i.test(passion)) return "growing mint in a pot";
    if (/knitting/i.test(passion)) return "a small knitted square";
    if (/crochet/i.test(passion)) return "a short crochet chain";
    if (/pottery/i.test(passion)) return "a small clay pinch pot";
    if (/painting/i.test(passion)) return "painting a leaf";
    if (/sewing/i.test(passion)) return "sewing on a button";
    return "a simple first project in " + passion;
  }
  return (
    passion +
    " · " +
    {
      hi: "एक आसान अभ्यास",
      kn: "ಸರಳ ಅಭ್ಯಾಸ",
      ta: "எளிய பயிற்சி",
      bn: "সহজ অনুশীলন",
      gu: "સરળ અભ્યાસ",
      ml: "ലളിതമായ പരിശീലനം",
      mr: "सोपा सराव",
      or: "ସରଳ ଅଭ୍ୟାସ",
      pa: "ਸੌਖਾ ਅਭਿਆਸ",
      te: "సులభమైన అభ్యాసం",
    }[lang]
  );
}

export const isRepeat = (plain: string) =>
  /^(repeat|again|say that again|दोबारा|फिर से|ಮತ್ತೆ|மீண்டும்)$/.test(plain);
