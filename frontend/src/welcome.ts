import type { Lang } from "./i18n";

// A greeting, an invitation and a way to decline. No command vocabulary to memorise.
const lines: Record<Lang, string[]> = {
  en: [
    "Namaste, I’m Punar. How can I help you today?",
    "Shall we start together?",
    "Of course. What would you prefer?",
    "What would you like to learn or make?",
    "Let’s try a rangoli card. You’ll need paper and a pencil.",
    "We can practise a simple stitch with a needle, thread and scrap cloth.",
    "We can grow mint in a small pot. You’ll need a pot and some soil.",
  ],
  hi: [
    "नमस्ते, मैं पुनर हूँ। आज मैं आपकी क्या मदद करूँ?",
    "साथ में शुरू करें?",
    "ठीक है। आपका क्या मन है?",
    "आप क्या सीखना या बनाना चाहेंगी?",
    "हम कागज़ और पेंसिल से रंगोली का कार्ड बना सकते हैं।",
    "हम कपड़े के टुकड़े पर एक आसान टाँका सीख सकते हैं।",
    "हम गमले में पुदीना उगा सकते हैं।",
  ],
  kn: [
    "ನಮಸ್ಕಾರ, ನಾನು ಪುನರ್. ಇಂದು ನಿಮಗೆ ಹೇಗೆ ಸಹಾಯ ಮಾಡಲಿ?",
    "ಒಟ್ಟಿಗೆ ಶುರು ಮಾಡೋಣವೇ?",
    "ಸರಿ, ನಿಮಗೆ ಏನು ಇಷ್ಟ?",
    "ಏನು ಕಲಿಯಲು ಬಯಸುತ್ತೀರಿ?",
  ],
  ta: [
    "வணக்கம், நான் புனர். இன்று உங்களுக்கு எப்படி உதவலாம்?",
    "சேர்ந்து தொடங்கலாமா?",
    "சரி, உங்களுக்கு என்ன விருப்பம்?",
    "என்ன கற்றுக்கொள்ள விரும்புகிறீர்கள்?",
  ],
  bn: [
    "নমস্কার, আমি পুনর। আজ কীভাবে সাহায্য করতে পারি?",
    "একসঙ্গে শুরু করব?",
    "ঠিক আছে। আপনার কী পছন্দ?",
    "কী শিখতে চান?",
  ],
  gu: [
    "નમસ્તે, હું પુનર છું. આજે શું મદદ કરું?",
    "સાથે શરૂ કરીએ?",
    "સારું, તમને શું ગમે છે?",
    "શું શીખવું છે?",
  ],
  ml: [
    "നമസ്കാരം, ഞാൻ പുനർ. ഇന്ന് എങ്ങനെ സഹായിക്കാം?",
    "ഒരുമിച്ച് തുടങ്ങാം?",
    "ശരി, എന്താണ് ഇഷ്ടം?",
    "എന്താണ് പഠിക്കാൻ ആഗ്രഹിക്കുന്നത്?",
  ],
  mr: [
    "नमस्कार, मी पुनर. आज मी कशी मदत करू?",
    "एकत्र सुरुवात करूया?",
    "ठीक आहे. तुम्हाला काय आवडेल?",
    "काय शिकायचं आहे?",
  ],
  or: [
    "ନମସ୍କାର, ମୁଁ ପୁନର୍। ଆଜି କିପରି ସାହାଯ୍ୟ କରିବି?",
    "ଏକାଠି ଆରମ୍ଭ କରିବା?",
    "ଠିକ୍ ଅଛି। ଆପଣ କ’ଣ ପସନ୍ଦ କରନ୍ତି?",
    "କ’ଣ ଶିଖିବାକୁ ଚାହାନ୍ତି?",
  ],
  pa: [
    "ਸਤ ਸ੍ਰੀ ਅਕਾਲ, ਮੈਂ ਪੁਨਰ ਹਾਂ। ਅੱਜ ਮੈਂ ਕੀ ਮਦਦ ਕਰਾਂ?",
    "ਮਿਲ ਕੇ ਸ਼ੁਰੂ ਕਰੀਏ?",
    "ਠੀਕ ਹੈ। ਤੁਹਾਨੂੰ ਕੀ ਪਸੰਦ ਹੈ?",
    "ਕੀ ਸਿੱਖਣਾ ਚਾਹੋਗੇ?",
  ],
  te: [
    "నమస్తే, నేను పునర్. ఈ రోజు మీకు ఎలా సహాయం చేయగలను?",
    "కలిసి మొదలుపెడదామా?",
    "సరే, మీకేమి ఇష్టం?",
    "ఏమి నేర్చుకోవాలనుకుంటున్నారు?",
  ],
};
export function welcome(lang: Lang) {
  const [hello, start, decline, clarify, rangoli, embroidery, garden] =
    lines[lang];
  return {
    hello,
    start,
    decline,
    clarify,
    preview: [embroidery, garden, rangoli],
  };
}
export const accepts =
  /^(?:yes[, ]*)?(?:yes|yes please|yes, please|please|please do|sure|ok|okay|go ahead|let.s (?:do it|start|begin|try it)|i.m ready|start(?: now)?|sounds good|हाँ|हां|जी|जी हाँ|जी हां|ठीक है|शुरू करो|ಹೌದು|ಸರಿ|ஆம்|சரி|হ্যাঁ|હા|അതെ|हो|ହଁ|ਹਾਂ|అవును)$/;
export const declines =
  /^(no|nope|not now|no thanks|no thank you|skip|no i don.t|नहीं|अभी नहीं|ಬೇಡ|ಇಲ್ಲ|வேண்டாம்|இல்லை|না|ના|ഇല്ല|नाही|ନା|ਨਹੀਂ|కాదు)$/;
