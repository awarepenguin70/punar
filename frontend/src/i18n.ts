import bn from "./locales/bn.json";
import gu from "./locales/gu.json";
import ml from "./locales/ml.json";
import mr from "./locales/mr.json";
import or from "./locales/or.json";
import pa from "./locales/pa.json";
import te from "./locales/te.json";
export const langs = {
  en: "English",
  hi: "हिन्दी",
  kn: "ಕನ್ನಡ",
  ta: "தமிழ்",
  bn: "বাংলা",
  gu: "ગુજરાતી",
  ml: "മലയാളം",
  mr: "मराठी",
  or: "ଓଡ଼ିଆ",
  pa: "ਪੰਜਾਬੀ",
  te: "తెలుగు",
};
export type Lang = keyof typeof langs;
type Pack = {
  labels: Record<string, string>;
  catalog: string[][];
  phrases: Record<string, string>;
};
export const locales: Partial<Record<Lang, Pack>> = {
  bn,
  gu,
  ml,
  mr,
  or,
  pa,
  te,
};
const normalizeWord = (text: string) =>
  text
    .normalize("NFC")
    .toLowerCase()
    .replace(/[\u200c\u200d]/gu, "")
    .replace(/[।.!?,]+$/gu, "")
    .trim();
const commands = new Map(
  Object.entries(locales).map(([lang, pack]) => [
    lang,
    new Map(
      Object.entries(pack.phrases).map(([text, cmd]) => [
        normalizeWord(text),
        cmd,
      ]),
    ),
  ]),
);
// Only exact command equivalents can trigger actions. Keep free speech intact for Sarvam.
export function localCommand(text: string, lang: Lang) {
  return commands.get(lang)?.get(normalizeWord(text)) ?? text;
}
const rows = `practicePrivacy|Practice only. Progress stays in this tab. Browser voice may use its provider. Avoid personal details.|सिर्फ अभ्यास। प्रगति इसी टैब में रहेगी। ब्राउज़र आवाज़ अपने सेवा प्रदाता को भेज सकता है। निजी जानकारी न दें।|ಅಭ್ಯಾಸ ಮಾತ್ರ. ಪ್ರಗತಿ ಈ ಟ್ಯಾಬ್‌ನಲ್ಲಿ ಉಳಿಯುತ್ತದೆ. ಬ್ರೌಸರ್ ಧ್ವನಿಯನ್ನು ಸೇವಾ ಪೂರೈಕೆದಾರರಿಗೆ ಕಳುಹಿಸಬಹುದು. ವೈಯಕ್ತಿಕ ಮಾಹಿತಿ ನೀಡಬೇಡಿ.|பயிற்சி மட்டும். முன்னேற்றம் இந்தத் தாவலில் இருக்கும். உலாவி குரலை அதன் சேவை வழங்குநருக்கு அனுப்பலாம். தனிப்பட்ட தகவலைத் தவிர்க்கவும்.
language|Language|भाषा|ಭಾಷೆ|மொழி
translateListing|Translate for me|अनुवाद करें|ಅನುವಾದಿಸಿ|மொழிபெயர்
machineTranslation|Translated by Sarvam|Sarvam का अनुवाद|Sarvam ಅನುವಾದ|Sarvam மொழிபெயர்ப்பு
translationFailed|Couldn’t translate. Try again or read the original above.|अनुवाद नहीं हुआ। फिर कोशिश करें या ऊपर मूल विवरण पढ़ें।|ಅನುವಾದ ಆಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ ಅಥವಾ ಮೇಲಿನ ಮೂಲವನ್ನು ಓದಿ.|மொழிபெயர்க்க முடியவில்லை. மீண்டும் முயலுங்கள் அல்லது மேலே உள்ள மூலத்தைப் படியுங்கள்.
coachStart|Needle, thread and a scrap of cotton are enough to start.|शुरू करने के लिए सुई, धागा और थोड़ा सूती कपड़ा काफ़ी है।|ಆರಂಭಕ್ಕೆ ಸೂಜಿ, ದಾರ ಮತ್ತು ಸ್ವಲ್ಪ ಹತ್ತಿ ಬಟ್ಟೆ ಸಾಕು.|தொடங்க ஊசி, நூல், ஒரு சிறு பருத்தித் துணி போதும்.
coachOwn|If you have it, say “I already have it”.|अगर आपके पास है तो कहें “मेरे पास है”।|ನಿಮ್ಮ ಬಳಿ ಇದ್ದರೆ “ನನ್ನ ಬಳಿ ಇದೆ” ಎನ್ನಿ.|உங்களிடம் இருந்தால் “என்னிடம் உள்ளது” என்று சொல்லுங்கள்.
coachHome|What would you like to try? Say “embroidery”, “gardening” or “rangoli”.|क्या सीखना चाहेंगी? “कढ़ाई”, “बागवानी” या “रंगोली” कहें।|ಏನು ಕಲಿಯಲು ಇಷ್ಟ? “ಕಸೂತಿ”, “ತೋಟಗಾರಿಕೆ” ಅಥವಾ “ರಂಗೋಲಿ” ಎನ್ನಿ.|என்ன கற்றுக்கொள்ள விரும்புகிறீர்கள்? “பூத்தையல்”, “தோட்டம்” அல்லது “கோலம்” என்று சொல்லுங்கள்.
coachDone|Take your time. Say “done” when you’re ready.|आराम से करें। पूरा होने पर “हो गया” कहें।|ನಿಧಾನವಾಗಿ ಮಾಡಿ. ಮುಗಿದಾಗ “ಆಯಿತು” ಎನ್ನಿ.|நிதானமாகச் செய்யுங்கள். முடித்ததும் “முடிந்தது” என்று சொல்லுங்கள்.
coachKit|Tell me what you already have, like “I have a needle”.|जो आपके पास है वह बताएं, जैसे “मेरे पास सुई है”।|ನಿಮ್ಮ ಬಳಿ ಏನಿದೆ ಹೇಳಿ. ಉದಾಹರಣೆಗೆ “ನನ್ನ ಬಳಿ ಸೂಜಿ ಇದೆ”.|உங்களிடம் என்ன இருக்கிறது என்று சொல்லுங்கள். உதாரணமாக “என்னிடம் ஊசி உள்ளது”.
coachReview|Check the items and total here. Nothing has been paid.|यहाँ सामान और कुल कीमत देखें। अभी भुगतान नहीं हुआ है।|ಇಲ್ಲಿ ವಸ್ತುಗಳು ಮತ್ತು ಒಟ್ಟು ಮೊತ್ತ ನೋಡಿ. ಹಣ ಪಾವತಿಯಾಗಿಲ್ಲ.|பொருட்களையும் மொத்தத்தையும் இங்கே பாருங்கள். இன்னும் பணம் செலுத்தவில்லை.
coachMarket|Here you can browse what others have made.|यहाँ दूसरों की बनाई चीज़ें देखें।|ಇಲ್ಲಿ ಇತರರು ಮಾಡಿದ ವಸ್ತುಗಳನ್ನು ನೋಡಿ.|மற்றவர்கள் செய்தவற்றை இங்கே பாருங்கள்.
coachPrice|To estimate a price, enter your material cost here.|कीमत तय करने के लिए यहाँ सामान का खर्च लिखें।|ಬೆಲೆ ಅಂದಾಜಿಸಲು ಇಲ್ಲಿ ಸಾಮಗ್ರಿಯ ವೆಚ್ಚ ಹಾಕಿ.|விலையைக் கணக்கிட இங்கே பொருட்களின் செலவை உள்ளிடுங்கள்.
coachPoint|Look for the arrow. You can also just tell me.|तीर देखें। आप बोल भी सकती हैं।|ಬಾಣ ನೋಡಿ. ನೀವು ಹೇಳಿದರೂ ಸಾಕು.|அம்புக்குறியைப் பாருங்கள். என்னிடம் சொல்லவும் முடியும்.
visualOnly|Watch the example muted. Use Listen for instructions in your language.|बिना आवाज़ के उदाहरण देखें। हिंदी निर्देश के लिए सुनें दबाएँ।|ಮೌನವಾಗಿ ಉದಾಹರಣೆ ನೋಡಿ. ಕನ್ನಡ ಸೂಚನೆಗೆ ಕೇಳಿ ಒತ್ತಿ.|ஒலி இல்லாமல் பாருங்கள். தமிழில் வழிமுறைகளைக் கேட்க கேளுங்கள் அழுத்தவும்.
watch|Watch video|वीडियो देखें|ವಿಡಿಯೋ ನೋಡಿ|வீடியோ பார்
videoHint|Video starts muted. Say “pause”, “replay” or “slow it down”.|वीडियो बिना आवाज़ शुरू होगा। “वीडियो रोकें”, “दोबारा” या “धीमा करें” कहें।|ವಿಡಿಯೋ ಮೌನವಾಗಿ ಆರಂಭವಾಗುತ್ತದೆ. “ವಿಡಿಯೋ ನಿಲ್ಲಿಸಿ”, “ಮತ್ತೆ” ಅಥವಾ “ನಿಧಾನ” ಎನ್ನಿ.|வீடியோ ஒலி இல்லாமல் தொடங்கும். “வீடியோ நிறுத்து”, “மீண்டும்” அல்லது “மெதுவாக” சொல்லுங்கள்.
videoAsk|Say “play video” to watch.|देखने के लिए “वीडियो चलाओ” कहें।|“ವಿಡಿಯೋ ತೋರಿಸಿ” ಎನ್ನಿ.|“வீடியோ காட்டு” சொல்லுங்கள்.
videoError|Video unavailable. Follow the instructions here.|वीडियो नहीं चला। यहाँ दिए निर्देश देखें।|ವಿಡಿಯೋ ಲಭ್ಯವಿಲ್ಲ. ಇಲ್ಲಿನ ಸೂಚನೆ ನೋಡಿ.|வீடியோ கிடைக்கவில்லை. இங்குள்ள வழிமுறைகளைப் பாருங்கள்.
tapVideo|Press play on the video to start.|वीडियो पर प्ले दबाएं।|ವಿಡಿಯೋ ಮೇಲೆ ಪ್ಲೇ ಒತ್ತಿ.|வீடியோவில் பிளே அழுத்தவும்.
videoPaused|Paused. Say “play video” to continue.|रुका है। आगे के लिए “वीडियो चलाओ” कहें।|ವಿರಾಮ. “ವಿಡಿಯೋ ತೋರಿಸಿ” ಎನ್ನಿ.|இடைநிறுத்தம். “வீடியோ காட்டு” சொல்லுங்கள்.
replay|Replay|दोबारा|ಮತ್ತೆ|மீண்டும்
halfSpeed|Half speed|आधी गति|ಅರ್ಧ ವೇಗ|பாதி வேகம்
videoClosed|Video closed|वीडियो बंद|ವಿಡಿಯೋ ಮುಚ್ಚಿದೆ|வீடியோ மூடியது
noSpeed|This video has one speed.|इस वीडियो की गति नहीं बदल सकती।|ವೇಗ ಬದಲಿಸಲಾಗದು.|வேகத்தை மாற்ற முடியாது.
anotherVideo|Another video|दूसरा वीडियो|ಬೇರೆ ವಿಡಿಯೋ|வேறு வீடியோ
backPart|Previous part|पिछला भाग|ಹಿಂದಿನ ಭಾಗ|முந்தைய பகுதி
access|Text & voice|अक्षर और आवाज़|ಅಕ್ಷರ ಮತ್ತು ಧ್ವನಿ|எழுத்தும் குரலும்
textSize|Text size|अक्षर का आकार|ಅಕ್ಷರದ ಗಾತ್ರ|எழுத்தளவு
regular|Regular|सामान्य|ಸಾಮಾನ್ಯ|இயல்பு
large|Large|बड़े|ದೊಡ್ಡ|பெரிய
largest|Extra large|बहुत बड़े|ಅತಿ ದೊಡ್ಡ|மிகப் பெரிய
speed|Speaking speed|बोलने की गति|ಮಾತಿನ ವೇಗ|பேச்சு வேகம்
slow|Slow|धीरे|ನಿಧಾನ|மெதுவாக
fast|Faster|तेज़|ವೇಗ|வேகமாக
ease|Say “larger text” or “speak slowly”.|“अक्षर बड़े करें” या “धीरे बोलें” कहें।|“ದೊಡ್ಡ ಅಕ್ಷರ” ಅಥವಾ “ನಿಧಾನವಾಗಿ ಹೇಳಿ” ಎನ್ನಿ.|“பெரிய எழுத்து” அல்லது “மெதுவாகப் பேசு” சொல்லுங்கள்.
waiting|Paused. Mic on for up to two minutes. Say “resume” to continue or “stop” to turn it off.|रुकी हूँ। दो मिनट तक माइक चालू है। आगे बढ़ने के लिए “जारी रखें”, बंद करने के लिए “बस” कहें।|ಎರಡು ನಿಮಿಷ ಮೈಕ್ ಆನ್ ಇರುತ್ತದೆ. “ಮುಂದುವರಿಸಿ” ಅಥವಾ ನಿಲ್ಲಿಸಲು “ಸಾಕು” ಎನ್ನಿ.|இரண்டு நிமிடம் மைக் இயங்கும். “தொடர்” அல்லது நிறுத்த “போதும்” சொல்லுங்கள்.
practice|Say “done” for the next part, “repeat” to hear it again or “wait” for two minutes.|आगे बढ़ने के लिए “हो गया”, फिर सुनने के लिए “दोबारा” या दो मिनट के लिए “रुकिए” कहें।|ಮುಂದಕ್ಕೆ “ಆಯಿತು”, ಮತ್ತೆ ಕೇಳಲು “ಮತ್ತೆ”, ಎರಡು ನಿಮಿಷಕ್ಕೆ “ಕಾಯಿರಿ” ಎನ್ನಿ.|அடுத்ததற்கு “முடிந்தது”, திரும்பக் கேட்க “மீண்டும்”, இரண்டு நிமிடத்திற்கு “காத்திரு” சொல்லுங்கள்.
part|Part|भाग|ಭಾಗ|பகுதி
finishedPart|I've done it|हो गया|ಆಯಿತು|முடித்தேன்
lastTime|Last completed|पिछली बार पूरा किया|ಕೊನೆಯದಾಗಿ ಮುಗಿಸಿದ್ದು|கடைசியாக முடித்தது
recap|Where was I?|मैं कहाँ थी?|ಎಲ್ಲಿದ್ದೆ?|எங்கே விட்டேன்?
discover|Find a hobby|रुचि खोजें|ಹವ್ಯಾಸ ಹುಡುಕಿ|ஆர்வம் தேடு
pickTime|How much time do you have today? Say ten or twenty minutes, or name a hobby.|आज कितना समय है? दस या बीस मिनट कहें या अपनी पसंद बताएं।|ಇಂದು ಎಷ್ಟು ಸಮಯವಿದೆ? ಹತ್ತು ಅಥವಾ ಇಪ್ಪತ್ತು ನಿಮಿಷ ಅಥವಾ ಹವ್ಯಾಸ ಹೇಳಿ.|இன்று எவ்வளவு நேரம் உள்ளது? பத்து அல்லது இருபது நிமிடம் அல்லது விருப்பம் சொல்லுங்கள்.
tryThis|Would you like to try this? Say yes, or say “another”.|इसे आज़माएँ? “हाँ” या “दूसरा” कहें।|ಪ್ರಯತ್ನಿಸೋಣವೇ? “ಹೌದು” ಅಥವಾ “ಬೇರೆ” ಎನ್ನಿ.|முயற்சிக்கலாமா? “ஆம்” அல்லது “வேறு” சொல்லுங்கள்.
quoted|Extra cost|अतिरिक्त कीमत|ಹೆಚ್ಚುವರಿ ವೆಚ್ಚ|கூடுதல் செலவு
afterAdd|Cart total after adding|जोड़ने के बाद कार्ट का कुल|ಸೇರಿಸಿದ ನಂತರ ಒಟ್ಟು|சேர்த்த பிறகு மொத்தம்
confirmAdd|Shall I add these? Say yes or no.|क्या इन्हें जोड़ूँ? हाँ या नहीं कहें।|ಸೇರಿಸಲೇ? ಹೌದು ಅಥವಾ ಇಲ್ಲ ಎನ್ನಿ.|சேர்க்கலாமா? ஆம் அல்லது இல்லை சொல்லுங்கள்.
inBasket|These are already in your cart. Nothing has been ordered.|ये कार्ट में हैं। ऑर्डर नहीं किया है।|ಇವು ಬುಟ್ಟಿಯಲ್ಲಿವೆ. ಆರ್ಡರ್ ಆಗಿಲ್ಲ.|இவை கூடையில் உள்ளன. ஆர்டர் செய்யவில்லை.
scrap|An old piece of cotton works for practice. Tell me what you already have.|अभ्यास के लिए पुराना सूती कपड़ा चलेगा। बताएं क्या पहले से है।|ಅಭ್ಯಾಸಕ್ಕೆ ಹಳೆಯ ಹತ್ತಿ ಬಟ್ಟೆ ಸಾಕು. ನಿಮ್ಮ ಬಳಿ ಏನಿದೆ ಹೇಳಿ.|பயிற்சிக்குப் பழைய பருத்தித் துணி போதும். இருப்பதைச் சொல்லுங்கள்.
startVoice|Say “find a hobby”, “teach me embroidery” or “open my shop”.|“रुचि सुझाएं”, “कढ़ाई सीखनी है” या “मेरी दुकान खोलें” कहें।|“ಹವ್ಯಾಸ ಹುಡುಕಿ”, “ಕಸೂತಿ ಕಲಿಸಿ” ಅಥವಾ “ನನ್ನ ಅಂಗಡಿ” ಎನ್ನಿ.|“பொழுதுபோக்கு”, “பூத்தையல் கற்க” அல்லது “என் கடை” சொல்லுங்கள்.
endChat|End conversation|बातचीत बंद करें|ಮಾತು ಮುಗಿಸಿ|உரையாடலை முடி
interrupt|You can speak while I’m talking.|आप बीच में भी बोल सकती हैं।|ನಾನು ಮಾತನಾಡುವಾಗಲೂ ನೀವು ಮಾತನಾಡಬಹುದು.|நான் பேசும்போதும் நீங்கள் பேசலாம்.
talking|Punar is speaking…|पुनर् बोल रही है…|ಪುನರ್ ಮಾತನಾಡುತ್ತಿದೆ…|புனர் பேசுகிறது…
thinking|One moment…|एक क्षण…|ಒಂದು ಕ್ಷಣ…|ஒரு நிமிடம்…
listening|Listening… Say “stop” to finish.|सुन रही हूँ। खत्म करने के लिए “बस” कहें।|ಕೇಳುತ್ತಿದ್ದೇನೆ. ಮುಗಿಸಲು “ಸಾಕು” ಎನ್ನಿ.|கேட்கிறேன். முடிக்க “போதும்” சொல்லுங்கள்.
ended|Conversation ended. The microphone is off.|बातचीत खत्म। माइक बंद है।|ಮಾತು ಮುಗಿಯಿತು. ಮೈಕ್ ಆಫ್ ಆಗಿದೆ.|உரையாடல் முடிந்தது. மைக் அணைக்கப்பட்டது.
quietEnd|I didn’t hear anything, so I turned off the mic. Tap to resume.|आवाज़ नहीं आई, इसलिए माइक बंद किया। फिर से दबाएं।|ಧ್ವನಿ ಕೇಳಲಿಲ್ಲ. ಮೈಕ್ ಆಫ್ ಆಯಿತು. ಮತ್ತೆ ಒತ್ತಿ.|குரல் கேட்கவில்லை. மைக் அணைக்கப்பட்டது. மீண்டும் அழுத்தவும்.
voiceFailed|Conversation stopped. Try again or type a command.|बातचीत रुक गई। फिर कोशिश करें या लिखें।|ಮಾತು ನಿಂತಿದೆ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ ಅಥವಾ ಬರೆಯಿರಿ.|உரையாடல் நின்றது. மீண்டும் முயலவும் அல்லது எழுதவும்.
beginChat|Namaste! What would you like to learn? We could try embroidery, gardening or rangoli. Say stop anytime.|नमस्ते! क्या सीखना चाहेंगी? कढ़ाई, बागवानी या रंगोली? रोकने के लिए कभी भी बस कहें।|ನಮಸ್ಕಾರ! ಏನು ಕಲಿಯಲು ಇಷ್ಟ? ಕಸೂತಿ, ತೋಟಗಾರಿಕೆ ಅಥವಾ ರಂಗೋಲಿ? ನಿಲ್ಲಿಸಲು ಸಾಕು ಎನ್ನಿ.|வணக்கம்! பூத்தையல், தோட்டம் அல்லது கோலம், எதைக் கற்க விரும்புகிறீர்கள்? நிறுத்த போதும் சொல்லுங்கள்.
resumeChat|Shall we continue your lesson? Say stop anytime.|पाठ जारी रखें? रोकने के लिए कभी भी बस कहें।|ಪಾಠ ಮುಂದುವರಿಸೋಣವೇ? ನಿಲ್ಲಿಸಲು ಸಾಕು ಎನ್ನಿ.|பாடத்தைத் தொடரலாமா? நிறுத்த போதும் சொல்லுங்கள்.
askKit|Shall I show you the supplies for this step?|इस कदम का सामान दिखाऊँ?|ಈ ಹಂತದ ಸಾಮಗ್ರಿ ತೋರಿಸಲೇ?|இந்தப் படிக்கான பொருட்களைக் காட்டவா?
askAdd|Shall I add the missing essentials for this step to your cart?|इस कदम का बाकी ज़रूरी सामान कार्ट में जोड़ूँ?|ಈ ಹಂತಕ್ಕೆ ಬೇಕಾದ ಉಳಿದ ಸಾಮಗ್ರಿ ಕಾರ್ಟ್‌ಗೆ ಸೇರಿಸಲೇ?|இந்தப் படிக்கான மீதமுள்ள தேவைகளை கூடையில் சேர்க்கவா?
askCart|Shall I open your cart?|कार्ट खोलूँ?|ಕಾರ್ಟ್ ತೆರೆಯಲೇ?|கூடையைத் திறக்கவா?
askLesson|Shall I read the current lesson?|अभी का पाठ पढ़ूँ?|ಈ ಪಾಠ ಓದಲೇ?|இப்பாடத்தைப் படிக்கவா?
askNext|Say “done” when you finish, or ask me to repeat the step.|पूरा होने पर “हो गया” कहें या दोबारा सुनने को कहें।|ಮುಗಿದಾಗ “ಆಯಿತು” ಎನ್ನಿ ಅಥವಾ ಮತ್ತೆ ಕೇಳಿ.|முடித்ததும் “முடிந்தது” சொல்லுங்கள் அல்லது மீண்டும் கேளுங்கள்.
askEarn|Would you like to explore selling your work?|क्या अपना काम बेचने के बारे में जानना चाहेंगी?|ನಿಮ್ಮ ಕೆಲಸ ಮಾರುವ ಬಗ್ಗೆ ತಿಳಿಯಬೇಕೇ?|உங்கள் படைப்பை விற்பது பற்றி அறிய விரும்புகிறீர்களா?
askOther|What would you like to do next?|अब क्या करना चाहेंगी?|ಮುಂದೆ ಏನು ಮಾಡಬೇಕು?|அடுத்து என்ன செய்ய விரும்புகிறீர்கள்?
autoChat|Tap once and speak naturally. I’ll listen again after each reply.|एक बार दबाएं। हर जवाब के बाद मैं फिर सुनूँगी। रोकने के लिए “बस” कहें।|ಒಮ್ಮೆ ಒತ್ತಿ. ಉತ್ತರದ ಬಳಿಕ ಮತ್ತೆ ಕೇಳುತ್ತೇನೆ. ನಿಲ್ಲಿಸಲು “ಸಾಕು” ಎನ್ನಿ.|ஒருமுறை அழுத்துங்கள். பதிலுக்குப் பிறகு மீண்டும் கேட்பேன். நிறுத்த “போதும்” சொல்லுங்கள்.
voiceNav|Voice navigation|बोलकर चलाएं|ಮಾತಿನಿಂದ ಬಳಸಿ|குரல் வழிசெலுத்தல்
voiceExample|Tap the mic and say “Teach me embroidery” or “Open my cart”.|माइक दबाकर बोलें “कढ़ाई सिखाओ” या “कार्ट खोलो”।|ಮೈಕ್ ಒತ್ತಿ “ಕಸೂತಿ ಕಲಿಸಿ” ಅಥವಾ “ಕಾರ್ಟ್ ತೆರೆಯಿರಿ” ಎನ್ನಿ.|மைக் அழுத்தி “பூத்தையல் கற்றுக்கொடு” அல்லது “கூடை திற” என்று சொல்லுங்கள்.
voiceActive|Say “Show supplies”, “Add thread” or “Go back”.|बोलें “सामान दिखाओ”, “धागा जोड़ो” या “वापस जाओ”।|“ಸಾಮಗ್ರಿ ತೋರಿಸಿ”, “ದಾರ ಸೇರಿಸಿ” ಅಥವಾ “ಹಿಂದೆ ಹೋಗಿ” ಎನ್ನಿ.|“பொருட்கள் காட்டு”, “நூல் சேர்” அல்லது “பின்னால் செல்” எனச் சொல்லுங்கள்.
voiceListen|Listening… Tap to stop|सुन रही हूँ… रोकने के लिए दबाएं|ಕೇಳುತ್ತಿದ್ದೇನೆ… ನಿಲ್ಲಿಸಲು ಒತ್ತಿ|கேட்கிறேன்… நிறுத்த அழுத்தவும்
undo|Undo|पूर्ववत करें|ರದ್ದು ಮಾಡಿ|செயல்தவிர்
tryAgain|I couldn’t do that. Nothing changed.|यह नहीं हो पाया। कोई बदलाव नहीं हुआ।|ಮಾಡಲು ಆಗಲಿಲ್ಲ. ಬದಲಾವಣೆ ಆಗಿಲ್ಲ.|முடியவில்லை. மாற்றம் ஏதுமில்லை.
typeCommand|Type a command|निर्देश लिखें|ಸೂಚನೆ ಬರೆಯಿರಿ|கட்டளை எழுதுக
voiceDone|Done|हो गया|ಆಯಿತು|முடிந்தது
cart|Cart|कार्ट|ಕಾರ್ಟ್|கூடை
demo|Demo products · Sample prices|डेमो सामान · उदाहरण के दाम|ಮಾದರಿ ವಸ್ತುಗಳು ಮತ್ತು ಬೆಲೆಗಳು|மாதிரி பொருட்கள் மற்றும் விலைகள்
addAll|Add missing essentials|बाकी ज़रूरी चीज़ें जोड़ें|ಬೇಕಾದ ವಸ್ತುಗಳನ್ನು ಸೇರಿಸಿ|தேவையானவற்றைச் சேர்
add|Add to cart|कार्ट में जोड़ें|ಕಾರ್ಟ್‌ಗೆ ಸೇರಿಸಿ|கூடையில் சேர்
inCart|In cart|कार्ट में है|ಕಾರ್ಟ್‌ನಲ್ಲಿದೆ|கூடையில் உள்ளது
noStock|Not in the demo catalogue|डेमो सूची में नहीं है|ಮಾದರಿ ಪಟ್ಟಿಯಲ್ಲಿಲ್ಲ|மாதிரிப் பட்டியலில் இல்லை
less|One less|एक घटाएं|ಒಂದು ಕಡಿಮೆ|ஒன்று குறை
moreQty|One more|एक बढ़ाएं|ಒಂದು ಹೆಚ್ಚಿಸಿ|ஒன்று கூட்டு
total|Total|कुल|ಒಟ್ಟು|மொத்தம்
review|Review order|ऑर्डर देखें|ಆರ್ಡರ್ ಪರಿಶೀಲಿಸಿ|ஆர்டரைச் சரிபார்
orders|Test orders|टेस्ट ऑर्डर|ಪರೀಕ್ಷಾ ಆರ್ಡರ್‌ಗಳು|சோதனை ஆர்டர்கள்
localCheckout|Practice only.|सिर्फ़ अभ्यास।|ಅಭ್ಯಾಸ ಮಾತ್ರ.|பயிற்சி மட்டும்.
invalid|Checkout unavailable. Check test credentials.|टेस्ट कुंजियाँ जाँचें।|ಪರೀಕ್ಷಾ ಕೀ ಪರಿಶೀಲಿಸಿ.|சோதனை விசைகளைச் சரிபார்க்கவும்.
testMode|Razorpay test mode|Razorpay टेस्ट मोड|Razorpay ಪರೀಕ್ಷೆ|Razorpay சோதனை
noMoney|No money will be taken. Nothing will be shipped.|पैसे नहीं कटेंगे। सामान नहीं भेजा जाएगा।|ಹಣ ಕಡಿತವಿಲ್ಲ. ವಸ್ತು ಕಳಿಸುವುದಿಲ್ಲ.|பணம் பிடிக்கப்படாது. பொருட்கள் அனுப்பப்படாது.
simulate|Practise checkout|अभ्यास पूरा करें|ಅಭ್ಯಾಸ ಮಾಡಿ|பயிற்சி செய்
simulated|Practice complete|अभ्यास पूरा हुआ|ಅಭ್ಯಾಸ ಮುಗಿದಿದೆ|பயிற்சி முடிந்தது
pay|Pay with Razorpay · Test|Razorpay टेस्ट भुगतान|Razorpay ಪರೀಕ್ಷಾ ಪಾವತಿ|Razorpay சோதனை செலுத்து
verified|Test payment verified|टेस्ट भुगतान की पुष्टि हुई|ಪರೀಕ್ಷಾ ಪಾವತಿ ದೃಢಪಟ್ಟಿದೆ|சோதனைக் கட்டணம் சரிபார்க்கப்பட்டது
cancelled|Checkout closed. Your cart is saved.|कार्ट सुरक्षित है। भुगतान बंद हुआ।|ಕಾರ್ಟ್ ಉಳಿಸಲಾಗಿದೆ.|கூடை சேமிக்கப்பட்டது.
failed|Checkout couldn’t start. Try again.|शुरू नहीं हुआ। फिर कोशिश करें।|ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.|மீண்டும் முயலுங்கள்.
pending|Payment not yet verified. Check again before retrying.|पुष्टि बाकी है। फिर जाँचें।|ದೃಢಪಟ್ಟಿಲ್ಲ. ಮತ್ತೆ ಪರಿಶೀಲಿಸಿ.|இன்னும் உறுதியாகவில்லை. மீண்டும் சரிபார்க்கவும்.
retryVerify|Check payment|भुगतान जाँचें|ಪಾವತಿ ಪರಿಶೀಲಿಸಿ|கட்டணத்தைச் சரிபார்
emptyCart|Your cart is empty. Choose supplies in a lesson.|कार्ट खाली है। पाठ से सामान चुनें।|ಕಾರ್ಟ್ ಖಾಲಿ. ಪಾಠದಲ್ಲಿ ವಸ್ತು ಆರಿಸಿ.|கூடை காலி. பாடத்தில் பொருட்களைத் தேர்வு செய்யவும்.
voiceCart|Try saying “add everything I need”, “remove needles” or “show my cart”.|बोलें “सब जोड़ें”, “सुई हटाएं” या “कार्ट दिखाएं”।|“ಎಲ್ಲ ಸೇರಿಸಿ”, “ಸೂಜಿ ತೆಗೆದುಹಾಕಿ” ಅಥವಾ “ಕಾರ್ಟ್ ತೋರಿಸಿ” ಎನ್ನಿ.|“எல்லாம் சேர்”, “ஊசி நீக்கு” அல்லது “கூடை காட்டு” எனச் சொல்லுங்கள்.
course|Find classes on Udemy|Udemy पर कोर्स खोजें|Udemy ತರಗತಿ ಹುಡುಕಿ|Udemy வகுப்பு தேடவும்
courseHint|Check language and fees before enrolling on Udemy.|Udemy पर नाम लिखाने से पहले भाषा और शुल्क देखें।|Udemy ನಲ್ಲಿ ಸೇರುವ ಮೊದಲು ಭಾಷೆ ಮತ್ತು ಶುಲ್ಕ ನೋಡಿ.|Udemy இல் சேரும் முன் மொழி மற்றும் கட்டணத்தைப் பாருங்கள்.
pause|Pause|रोकें|ವಿರಾಮ|இடைநிறுத்து
resume|Resume|फिर सुनें|ಮುಂದುವರಿಸಿ|தொடர்
store|My shop|मेरी दुकान|ನನ್ನ ಅಂಗಡಿ|என் கடை
market|Punar market|पुनर् बाज़ार|ಪುನರ್ ಮಾರುಕಟ್ಟೆ|புனர் சந்தை
local|Local demo. Only people on this Punar server can see listings. Payment and delivery are arranged separately.|स्थानीय डेमो। सिर्फ़ इस सर्वर के लोग देख सकते हैं। भुगतान और डिलीवरी अलग से तय करें।|ಸ್ಥಳೀಯ ಡೆಮೊ. ಈ ಸರ್ವರ್ ಬಳಕೆದಾರರಿಗೆ ಮಾತ್ರ ಕಾಣುತ್ತದೆ. ಪಾವತಿ ಮತ್ತು ವಿತರಣೆ ಪ್ರತ್ಯೇಕ.|உள்ளூர் மாதிரி. இந்த சேவையக பயனர்களுக்கு மட்டும் தெரியும். கட்டணமும் விநியோகமும் தனியே.
newPost|List an item|सामान बेचें|ವಸ್ತು ಮಾರಾಟಕ್ಕೆ ಇಡಿ|பொருளை விற்க
photo|Product photo (optional)|फ़ोटो (वैकल्पिक)|ಚಿತ್ರ (ಐಚ್ಛಿಕ)|படம் (விருப்பம்)
product|Item name|वस्तु का नाम|ಹೆಸರು|பொருள் பெயர்
description|Description|विवरण|ವಿವರ|விவரம்
preview|Preview listing|पोस्ट देखें|ಮುನ್ನೋಟ|முன்னோட்டம்
visible|Your photo and text will be visible to everyone here. Remove personal details first.|फ़ोटो और विवरण यहाँ सबको दिखेंगे। निजी जानकारी हटाएं।|ಚಿತ್ರ ಮತ್ತು ವಿವರ ಎಲ್ಲರಿಗೂ ಕಾಣುತ್ತದೆ. ಖಾಸಗಿ ಮಾಹಿತಿ ತೆಗೆದುಹಾಕಿ.|படமும் விவரமும் அனைவருக்கும் தெரியும். தனிப்பட்ட தகவலை நீக்கவும்.
publish|Publish on Punar|पुनर् पर डालें|ಪುನರ್‌ನಲ್ಲಿ ಪ್ರಕಟಿಸಿ|புனரில் வெளியிடு
published|Listed in Community|समुदाय में दिख रहा है|ಸಮುದಾಯದಲ್ಲಿ ಪ್ರಕಟವಾಗಿದೆ|சமூகத்தில் வெளியானது
editPost|Edit|बदलें|ತಿದ್ದು|திருத்து
copy|Copy listing|कॉपी करें|ನಕಲಿಸಿ|நகலெடு
copied|Copied|कॉपी हो गया|ನಕಲಾಗಿದೆ|நகலெடுத்தது
manual|Paste the details, add your photo and publish on Facebook yourself.|Facebook पर विवरण पेस्ट करें, फ़ोटो लगाएं और खुद पोस्ट करें।|Facebook ನಲ್ಲಿ ವಿವರ ಅಂಟಿಸಿ, ಚಿತ್ರ ಹಾಕಿ ಪ್ರಕಟಿಸಿ.|Facebook இல் விவரம் ஒட்டி படம் சேர்த்து நீங்களே வெளியிடுங்கள்.
refresh|Refresh|फिर देखें|ಮತ್ತೆ ನೋಡಿ|புதுப்பி
empty|No listings yet.|अभी कोई सामान नहीं है।|ಇನ್ನೂ ವಸ್ತುಗಳಿಲ್ಲ.|இன்னும் பொருட்கள் இல்லை.
inquire|Buyer question|खरीदार का सवाल|ಖರೀದಿದಾರರ ಪ್ರಶ್ನೆ|வாங்குபவர் கேள்வி
respond|Seller reply|विक्रेता का जवाब|ಮಾರಾಟಗಾರರ ಉತ್ತರ|விற்பனையாளர் பதில்
send|Send privately|निजी संदेश भेजें|ಖಾಸಗಿ ಸಂದೇಶ ಕಳುಹಿಸಿ|தனியாக அனுப்பு
private|Only buyer and seller can see this. Never send a PIN or OTP.|केवल खरीदार और विक्रेता देखेंगे। PIN या OTP न भेजें।|ಖರೀದಿದಾರ ಮತ್ತು ಮಾರಾಟಗಾರರಿಗೆ ಮಾತ್ರ. PIN ಅಥವಾ OTP ಕಳಿಸಬೇಡಿ.|இருவருக்கு மட்டும். PIN அல்லது OTP அனுப்ப வேண்டாம்.
sent|Sent. Refresh to check for replies.|भेज दिया। जवाब के लिए फिर देखें।|ಕಳುಹಿಸಲಾಗಿದೆ. ಉತ್ತರಕ್ಕೆ ಮತ್ತೆ ನೋಡಿ.|அனுப்பியது. பதிலுக்குப் புதுப்பிக்கவும்.
sold|Sold|बिक गया|ಮಾರಾಟವಾಗಿದೆ|விற்றது
mark|Record a completed sale|बिक्री दर्ज करें|ಮಾರಾಟ ದಾಖಲಿಸಿ|விற்பனையைப் பதிவு செய்
confirmSale|Payment received? Close listing and record|भुगतान मिल गया? पोस्ट बंद करके बिक्री दर्ज करें|ಹಣ ಬಂದಿದೆಯೇ? ಮಾರಾಟ ದಾಖಲಿಸಿ|பணம் வந்ததா? விற்பனையைப் பதிவு செய்
kit|For this lesson|इस पाठ के लिए|ಈ ಪಾಠಕ್ಕೆ|இந்தப் பாடத்திற்கு
checkout|Compare prices and pay on the store’s site. Return here to mark what you bought.|दुकान की साइट पर दाम देखें और भुगतान करें। लौटकर खरीदी चीज़ें चुनें।|ಅಂಗಡಿ ಸೈಟ್‌ನಲ್ಲಿ ಬೆಲೆ ನೋಡಿ ಪಾವತಿಸಿ. ಹಿಂದಿರುಗಿ ಖರೀದಿಸಿದ ವಸ್ತು ಗುರುತಿಸಿ.|கடையில் விலை பார்த்துப் பணம் செலுத்துங்கள். திரும்பி வாங்கியதைக் குறிக்கவும்.
ready|You have the essentials. Let’s begin!|ज़रूरी चीज़ें तैयार हैं। शुरू करें!|ಎಲ್ಲ ಸಿದ್ಧ. ಆರಂಭಿಸೋಣ!|தேவையானவை தயார். தொடங்கலாம்!
buy|Find supplies|सामान खोजें|ಸಾಮಗ್ರಿ ಹುಡುಕಿ|பொருட்கள் தேடு
thanks|Thank you for starting! Check what you already have first.|शुरू करने के लिए धन्यवाद! पहले देखें घर में क्या है।|ಆರಂಭಿಸಿದ್ದಕ್ಕೆ ಧನ್ಯವಾದಗಳು! ಮೊದಲು ಮನೆಯಲ್ಲಿರುವುದನ್ನು ನೋಡಿ.|தொடங்கியதற்கு நன்றி! முதலில் வீட்டில் இருப்பதைப் பாருங்கள்.
guide|Say “I want to learn hand embroidery”, “show supplies” or “open my shop”. Pause after speaking and I’ll do it.|बोलें “कढ़ाई सीखनी है”, “सामान दिखाएं” या “मेरी दुकान खोलें”। बोलकर थोड़ा रुकें।|“ಕಸೂತಿ ಕಲಿಯಬೇಕು”, “ಸಾಮಗ್ರಿ ತೋರಿಸಿ” ಅಥವಾ “ನನ್ನ ಅಂಗಡಿ ತೆರೆಯಿರಿ” ಎನ್ನಿ. ಮಾತಿನ ನಂತರ ಸ್ವಲ್ಪ ನಿಲ್ಲಿ.|“பூத்தையல் கற்க வேண்டும்”, “பொருட்கள் காட்டு” அல்லது “என் கடை திற” என்று சொல்லி சற்று நிறுத்துங்கள்.
browser|Starter guide · Speech uses your browser and may go to its provider. You can also type.|शुरुआती गाइड · आवाज़ ब्राउज़र की सेवा को भेजी जा सकती है। आप लिख भी सकती हैं।|ಆರಂಭಿಕ ಮಾರ್ಗದರ್ಶಿ · ಧ್ವನಿ ಬ್ರೌಸರ್ ಸೇವೆಗೆ ಹೋಗಬಹುದು. ಬರೆಯಲೂಬಹುದು.|தொடக்க வழிகாட்டி · குரல் உலாவி சேவைக்கு அனுப்பப்படலாம். எழுதலாம்.
unavailable|Voice input isn’t available here. Type below or choose a project.|यहाँ बोलने की सुविधा नहीं है। लिखें या प्रोजेक्ट चुनें।|ಧ್ವನಿ ಲಭ್ಯವಿಲ್ಲ. ಬರೆಯಿರಿ ಅಥವಾ ಯೋಜನೆ ಆರಿಸಿ.|குரல் உள்ளீடு இல்லை. எழுதவும் அல்லது திட்டம் தேர்ந்தெடுக்கவும்.
helpMe|How do I start?|कैसे शुरू करूँ?|ಹೇಗೆ ಆರಂಭಿಸಲಿ?|எப்படி தொடங்குவது?
stop|Stop audio|आवाज़ रोकें|ಧ್ವನಿ ನಿಲ್ಲಿಸಿ|ஒலியை நிறுத்து
continue|Continue my lesson|पाठ जारी रखें|ಪಾಠ ಮುಂದುವರಿಸಿ|பாடத்தைத் தொடரவும்
home|Home|होम|ಮುಖಪುಟ|முகப்பு
journey|My journey|मेरी यात्रा|ನನ್ನ ಪಯಣ|என் பயணம்
community|Community|समुदाय|ಸಮುದಾಯ|சமூகம்
earn|My earnings|मेरी कमाई|ನನ್ನ ಗಳಿಕೆ|என் வருமானம்
tag|it's never too late to begin again.|नई शुरुआत के लिए कभी देर नहीं होती।|ಮತ್ತೆ ಆರಂಭಿಸಲು ಎಂದೂ ತಡವಿಲ್ಲ.|மீண்டும் தொடங்கத் தாமதமில்லை.
pathShort|Journey|यात्रा|ಪಯಣ|பயணம்
kitShort|Add essentials|सामान जोड़ें|ಸೇರಿಸಿ|சேர்
payShort|Test payment|टेस्ट भुगतान|ಪರೀಕ್ಷಾ ಪಾವತಿ|சோதனை
retrySave|Save again|फिर सहेजें|ಮತ್ತೆ ಉಳಿಸಿ|மீண்டும் சேமி
hello|Namaste!|नमस्ते!|ನಮಸ್ಕಾರ!|வணக்கம்!
welcome|Welcome back!|फिर से स्वागत है!|ಮತ್ತೆ ಸ್ವಾಗತ!|மீண்டும் வரவேற்கிறோம்!
ask|What would you love to try?|आप क्या आज़माना चाहेंगी?|ಏನು ಪ್ರಯತ್ನಿಸಲು ಇಷ್ಟ?|எதை முயன்று பார்க்க விரும்புகிறீர்கள்?
intro|Tell me what you enjoy, what you already know or what you’d like to learn.|बताइए, आपको क्या पसंद है, क्या आता है या क्या सीखना चाहेंगी?|ನಿಮಗೆ ಏನು ಇಷ್ಟ, ಏನು ಗೊತ್ತು ಅಥವಾ ಏನು ಕಲಿಯಲು ಬಯಸುತ್ತೀರಿ?|உங்களுக்கு எது பிடிக்கும், என்ன தெரியும் அல்லது என்ன கற்க விரும்புகிறீர்கள்?
speak|Talk to punar|पुनर् से बोलें|ಪುನರ್ ಜೊತೆ ಮಾತಾಡಿ|புனருடன் பேசுங்கள்
type|Type instead|लिखकर बताएं|ಬರೆದು ತಿಳಿಸಿ|தட்டச்சு செய்க
explore|Explore a passion|अपनी रुचि खोजें|ಆಸಕ್ತಿ ಹುಡುಕಿ|ஆர்வத்தைக் கண்டறியுங்கள்
start|Start this journey|शुरू करें|ಆರಂಭಿಸಿ|தொடங்குங்கள்
begin|Beginner|शुरुआती|ಆರಂಭಿಕ|தொடக்க நிலை
min|min|मिनट|ನಿಮಿಷ|நிமிடம்
more|Next|आगे|ಮುಂದೆ|அடுத்து
details|How much time each day, what budget, and what’s your goal?|रोज़ कितना समय, कितना बजट और क्या लक्ष्य है?|ದಿನಕ್ಕೆ ಎಷ್ಟು ಸಮಯ, ಬಜೆಟ್ ಮತ್ತು ಗುರಿ ಏನು?|தினமும் எவ்வளவு நேரம், செலவுத் திட்டம், இலக்கு என்ன?
example|20 min, ₹300, for fun or to earn|20 मिनट, ₹300, शौक या कमाई|20 ನಿಮಿಷ, ₹300, ಖುಷಿ ಅಥವಾ ಗಳಿಕೆ|20 நிமிடம், ₹300, மகிழ்ச்சி அல்லது வருமானம்
find|Show my options|सुझाव देखें|ಆಯ್ಕೆಗಳನ್ನು ನೋಡಿ|விருப்பங்கள்
edit|Change answers|जवाब बदलें|ಉತ್ತರ ಬದಲಿಸಿ|பதிலை மாற்று
offline|Starter guide · Voice and AI are unavailable. Type to match three starter projects by interest.|शुरुआती गाइड · आवाज़ और AI उपलब्ध नहीं हैं। तीन विकल्पों में रुचि मिलाने के लिए लिखें।|ಆರಂಭಿಕ ಮಾರ್ಗದರ್ಶಿ · ಧ್ವನಿ ಮತ್ತು AI ಲಭ್ಯವಿಲ್ಲ. ಮೂರು ಯೋಜನೆಗಳಲ್ಲಿ ಆಸಕ್ತಿ ಹುಡುಕಲು ಬರೆಯಿರಿ.|தொடக்க வழிகாட்டி · குரல் மற்றும் AI கிடைக்கவில்லை. மூன்று திட்டங்களில் ஆர்வத்தைப் பொருத்த எழுதுங்கள்.
record|Recording · Stop|रिकॉर्ड हो रहा है · रोकें|ರೆಕಾರ್ಡಿಂಗ್ · ನಿಲ್ಲಿಸಿ|பதிவாகிறது · நிறுத்து
wait|One moment…|एक क्षण…|ಒಂದು ಕ್ಷಣ…|ஒரு நிமிடம்…
error|Couldn’t connect. Please type or try again.|कनेक्शन नहीं हुआ। लिखें या फिर कोशिश करें।|ಸಂಪರ್ಕ ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ಬರೆಯಿರಿ ಅಥವಾ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.|இணைக்க முடியவில்லை. எழுதுங்கள் அல்லது மீண்டும் முயலுங்கள்.
saveErr|Changes not saved. Try again.|बदलाव सहेजे नहीं गए। फिर कोशिश करें।|ಉಳಿಸಲಾಗಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.|சேமிக்கவில்லை. மீண்டும் முயலுங்கள்.
listen|Listen|सुनें|ಕೇಳಿ|கேளுங்கள்
close|Close|बंद करें|ಮುಚ್ಚಿ|மூடு
learn|Learn|सीखें|ಕಲಿಯಿರಿ|கற்க
shop|Shop|सामग्री|ಸಾಮಗ್ರಿ|பொருட்கள்
create|Create|बनाएं|ರಚಿಸಿ|உருவாக்கு
sell|Earn|कमाएं|ಗಳಿಸಿ|சம்பாதிக்க
next|Up next|अगला कदम|ಮುಂದಿನ ಹೆಜ್ಜೆ|அடுத்த படி
done|Completed|पूरा हुआ|ಪೂರ್ಣಗೊಂಡಿದೆ|முடிந்தது
search|Search YouTube|YouTube पर खोजें|YouTube ಹುಡುಕಿ|YouTube தேடல்
save|Save|सहेजें|ಉಳಿಸಿ|சேமி
saved|Saved lessons|सहेजे पाठ|ಉಳಿಸಿದ ಪಾಠಗಳು|சேமித்த பாடங்கள்
remove|Remove|हटाएं|ತೆಗೆದುಹಾಕಿ|நீக்கு
need|Needed|चाहिए|ಬೇಕು|தேவை
own|Already own|पास है|ಈಗಾಗಲೇ ಇದೆ|உள்ளது
bought|Purchased|खरीदा|ಖರೀದಿಸಿದೆ|வாங்கியது
optional|Optional|वैकल्पिक|ಐಚ್ಛಿಕ|விருப்பம்
essential|Essential|ज़रूरी|ಅಗತ್ಯ|அவசியம்
help|Ask about this step|इस कदम पर सवाल पूछें|ಈ ಹಂತದ ಕುರಿತು ಕೇಳಿ|இந்தப் படியைப் பற்றி கேளுங்கள்
replace|Replace your current project and checklist?|मौजूदा प्रोजेक्ट और सूची बदलें?|ಈಗಿನ ಯೋಜನೆ ಮತ್ತು ಪಟ್ಟಿ ಬದಲಿಸುವುದೇ?|திட்டத்தையும் பட்டியலையும் மாற்றவா?
reset|Delete all my data|मेरा सारा डेटा मिटाएं|ನನ್ನ ಎಲ್ಲಾ ಮಾಹಿತಿ ಅಳಿಸಿ|எல்லா தரவையும் நீக்கு
group|Look for a local workshop. Check the organiser before sharing details.|स्थानीय कार्यशाला खोजें। जानकारी देने से पहले आयोजक की जाँच करें।|ಸ್ಥಳೀಯ ಕಾರ್ಯಾಗಾರ ಹುಡುಕಿ. ವಿವರ ಹಂಚುವ ಮೊದಲು ಆಯೋಜಕರನ್ನು ಪರಿಶೀಲಿಸಿ.|உள்ளூர் பயிற்சி தேடுங்கள். விவரங்களைப் பகிரும் முன் நடத்துபவரைச் சரிபாருங்கள்.
price|Price one piece · example ₹|एक वस्तु का दाम · उदाहरण ₹|ಒಂದರ ಬೆಲೆ · ಉದಾಹರಣೆ ₹|ஒரு பொருளின் விலை · உதாரணம் ₹
material|Materials|सामग्री|ಸಾಮಗ್ರಿ|பொருட்கள்
pack|Packaging|पैकिंग|ಪ್ಯಾಕಿಂಗ್|பொதி
labour|Your time|मेहनत|ಶ್ರಮ|உழைப்பு
amount|Selling price|बिक्री मूल्य|ಮಾರಾಟ ಬೆಲೆ|விற்பனை விலை
cost|Total cost|कुल लागत|ಒಟ್ಟು ವೆಚ್ಚ|மொத்த செலவு
margin|Price − cost, before other expenses|दाम − लागत, अन्य खर्चों से पहले|ಬೆಲೆ − ವೆಚ್ಚ, ಇತರ ಖರ್ಚಿನ ಮೊದಲು|விலை − செலவு, பிற செலவுகளுக்கு முன்
listing|Write a description|विवरण बनाएं|ವಿವರಣೆ ಬರೆಯಿರಿ|விளக்கம் எழுது
tip|Share a photo and price with a local group with permission. Confirm quantity and delivery before accepting an order. For food, check local safety and registration rules first.|अनुमति लेकर स्थानीय समूह में फोटो और दाम भेजें। पहले मात्रा और डिलीवरी तय करें। खाने के लिए सुरक्षा और पंजीकरण के नियम जाँचें।|ಅನುಮತಿ ಪಡೆದು ಸ್ಥಳೀಯ ಗುಂಪಿಗೆ ಚಿತ್ರ ಮತ್ತು ಬೆಲೆ ಕಳುಹಿಸಿ. ಪ್ರಮಾಣ ಮತ್ತು ವಿತರಣೆ ಖಚಿತಪಡಿಸಿ. ಆಹಾರಕ್ಕೆ ಸುರಕ್ಷತೆ ಮತ್ತು ನೋಂದಣಿ ನಿಯಮ ಪರಿಶೀಲಿಸಿ.|அனுமதியுடன் குழுவில் படம் மற்றும் விலை பகிருங்கள். அளவு, விநியோகத்தை உறுதி செய்யுங்கள். உணவுக்குப் பாதுகாப்பு மற்றும் பதிவு விதிகளைச் சரிபாருங்கள்.
ledger|My records|मेरा हिसाब|ನನ್ನ ಲೆಕ್ಕ|என் கணக்கு
sale|Sales|बिक्री|ಮಾರಾಟ|விற்பனை
expense|Expenses|खर्च|ಖರ್ಚು|செலவுகள்
balance|Sales − expenses|बिक्री − खर्च|ಮಾರಾಟ − ಖರ್ಚು|விற்பனை − செலவுகள்
note|Note|विवरण|ಟಿಪ್ಪಣಿ|குறிப்பு
money|Money basics|पैसों की समझ|ಹಣದ ಅರಿವು|பண அடிப்படைகள்
safe|Sell for ₹100 and spend ₹60 making it? You keep ₹40. Write down each sale and expense. • UPI sends money between bank accounts. To receive money, never enter or share your UPI PIN. • Check the deposit in your own bank app before handing over your work. A screenshot is not proof.|₹100 में बेचा और ₹60 खर्च हुए तो ₹40 बचे। हर बिक्री और खर्च लिखें। • UPI से बैंक खातों के बीच पैसे जाते हैं। पैसे पाने के लिए कभी पिन न डालें। किसी को पिन न बताएं। • सामान देने से पहले अपने बैंक ऐप में पैसे आने की जाँच करें। सिर्फ़ स्क्रीनशॉट पर भरोसा न करें।|₹100ಕ್ಕೆ ಮಾರಿ ₹60 ಖರ್ಚಾದರೆ ₹40 ಉಳಿಯುತ್ತದೆ. ಪ್ರತಿ ಮಾರಾಟ ಮತ್ತು ವೆಚ್ಚ ಬರೆಯಿರಿ. • UPI ಬ್ಯಾಂಕ್ ಖಾತೆಗಳ ನಡುವೆ ಹಣ ಕಳುಹಿಸುತ್ತದೆ. ಹಣ ಪಡೆಯಲು ಪಿನ್ ಹಾಕಬೇಡಿ. ಯಾರಿಗೂ ಪಿನ್ ಹೇಳಬೇಡಿ. • ವಸ್ತು ಕೊಡುವ ಮೊದಲು ನಿಮ್ಮ ಬ್ಯಾಂಕ್ ಆ್ಯಪ್‌ನಲ್ಲಿ ಹಣ ಬಂದಿದೆಯೇ ನೋಡಿ. ಸ್ಕ್ರೀನ್‌ಶಾಟ್ ನಂಬಬೇಡಿ.|₹100க்கு விற்று ₹60 செலவானால் ₹40 மீதம். விற்பனையும் செலவும் எழுதுங்கள். • UPI வங்கிக் கணக்குகளுக்கு இடையில் பணம் அனுப்புகிறது. பணம் பெற பின் எண்ணை உள்ளிடாதீர்கள். யாருக்கும் சொல்லாதீர்கள். • பொருளைக் கொடுக்கும் முன் உங்கள் வங்கிச் செயலியில் பணம் வந்ததா பாருங்கள். திரைப் படத்தை மட்டும் நம்பாதீர்கள்.
privacy|Saved in this browser’s session. Voice and AI requests go to Sarvam. Avoid private details.|इस ब्राउज़र के सत्र में सहेजा गया। आवाज़ और AI के अनुरोध Sarvam को जाते हैं। निजी जानकारी न दें।|ಈ ಬ್ರೌಸರ್ ಸೆಷನ್‌ನಲ್ಲಿ ಉಳಿಯುತ್ತದೆ. ಧ್ವನಿ ಮತ್ತು AI ವಿನಂತಿಗಳು Sarvam ಗೆ ಹೋಗುತ್ತವೆ. ಖಾಸಗಿ ವಿವರ ಬೇಡ.|இந்த உலாவி அமர்வில் சேமிக்கப்படும். குரல், AI கோரிக்கைகள் Sarvam செல்கின்றன. தனிப்பட்ட விவரம் வேண்டாம்.`;
export function labels(lang: Lang): Record<string, string> {
  const pack = locales[lang];
  if (pack) return pack.labels;
  return Object.fromEntries(
    rows.split("\n").map((row) => {
      const [key, ...v] = row.split("|");
      return [key, v[Object.keys(langs).indexOf(lang)]];
    }),
  );
}
