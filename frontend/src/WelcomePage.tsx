import type { ReactNode } from "react";
import { Flower2, Globe } from "lucide-react";
import { labels, langs, type Lang } from "./i18n";
import { purpose } from "./purpose";
import "./welcome-page.css";

const copy: Record<Lang, [string, string]> = {
  en: [
    "Learn a craft at your own pace, with a voice that guides you in your language.",
    "Choose Google to save your place across devices, or try a lesson as a guest.",
  ],
  hi: [
    "अपनी भाषा में सुनते हुए, अपनी रफ़्तार से नया हुनर सीखें।",
    "किसी भी फ़ोन पर वहीं से सीखने के लिए Google चुनें या अतिथि बनकर आज़माएँ।",
  ],
  kn: [
    "ನಿಮ್ಮ ಭಾಷೆಯಲ್ಲಿ ಕೇಳುತ್ತಾ, ನಿಮ್ಮ ವೇಗದಲ್ಲಿ ಹೊಸ ಕಲೆ ಕಲಿಯಿರಿ.",
    "ಬೇರೆ ಸಾಧನದಲ್ಲೂ ಕಲಿಕೆಯನ್ನು ಮುಂದುವರಿಸಲು Google ಆಯ್ಕೆ ಮಾಡಿ ಅಥವಾ ಅತಿಥಿಯಾಗಿ ಪ್ರಯತ್ನಿಸಿ.",
  ],
  ta: [
    "உங்கள் மொழியில் கேட்டு, உங்கள் வேகத்தில் ஒரு கலையைக் கற்றுக்கொள்ளுங்கள்.",
    "வேறொரு சாதனத்தில் தொடர Google தேர்வு செய்யுங்கள் அல்லது விருந்தினராக முயலுங்கள்.",
  ],
  te: [
    "మీ భాషలో వింటూ మీ వేగంతో కొత్త కళ నేర్చుకోండి.",
    "ఇతర పరికరాల్లో కొనసాగించడానికి Google ఎంచుకోండి లేదా అతిథిగా ప్రయత్నించండి.",
  ],
  bn: [
    "নিজের ভাষায় শুনে নিজের গতিতে নতুন কাজ শিখুন।",
    "অন্য ডিভাইসে চালিয়ে যেতে Google বেছে নিন অথবা অতিথি হিসেবে চেষ্টা করুন।",
  ],
  gu: [
    "તમારી ભાષામાં સાંભળીને તમારી ગતિએ નવી કળા શીખો.",
    "બીજા ઉપકરણ પર ચાલુ રાખવા Google પસંદ કરો અથવા મહેમાન તરીકે અજમાવો.",
  ],
  mr: [
    "आपल्या भाषेत ऐकत, आपल्या गतीने नवी कला शिका.",
    "दुसऱ्या उपकरणावर पुढे शिकण्यासाठी Google निवडा किंवा पाहुणे म्हणून सुरुवात करा.",
  ],
  ml: [
    "സ്വന്തം ഭാഷയിൽ കേട്ട് നിങ്ങളുടെ വേഗത്തിൽ ഒരു കല പഠിക്കൂ.",
    "മറ്റൊരു ഉപകരണത്തിൽ തുടരാൻ Google തിരഞ്ഞെടുക്കുക അല്ലെങ്കിൽ അതിഥിയായി തുടങ്ങുക.",
  ],
  or: [
    "ନିଜ ଭାଷାରେ ଶୁଣି ନିଜ ଗତିରେ ନୂଆ କଳା ଶିଖନ୍ତୁ।",
    "ଅନ୍ୟ ଉପକରଣରେ ଜାରି ରଖିବାକୁ Google ବାଛନ୍ତୁ କିମ୍ବା ଅତିଥି ଭାବେ ଚେଷ୍ଟା କରନ୍ତୁ।",
  ],
  pa: [
    "ਆਪਣੀ ਭਾਸ਼ਾ ਵਿੱਚ ਸੁਣ ਕੇ ਆਪਣੀ ਰਫ਼ਤਾਰ ਨਾਲ ਨਵਾਂ ਹੁਨਰ ਸਿੱਖੋ।",
    "ਹੋਰ ਡਿਵਾਈਸ ਉੱਤੇ ਜਾਰੀ ਰੱਖਣ ਲਈ Google ਚੁਣੋ ਜਾਂ ਮਹਿਮਾਨ ਵਜੋਂ ਸ਼ੁਰੂ ਕਰੋ।",
  ],
};
export function WelcomePage({
  lang,
  select,
  listen,
  children,
}: {
  lang: Lang;
  select: (l: Lang) => void;
  listen: (text: string) => ReactNode;
  children: ReactNode;
}) {
  const t = labels(lang),
    [intro, choice] = copy[lang];
  return (
    <main className="arrival">
      <div className="arrivalBar">
        <span className="logo">
          <Flower2 />
          punar
        </span>
        <label className="language">
          <Globe />
          <select
            value={lang}
            aria-label={t.language}
            onChange={(e) => select(e.target.value as Lang)}
          >
            {Object.entries(langs).map(([v, name]) => (
              <option lang={v} key={v} value={v}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="arrivalBody">
        <div className="arrivalArt">
          <img
            src="/welcome.jpg"
            alt=""
            fetchPriority="high"
            width="960"
            height="960"
          />
        </div>
        <div className="arrivalCopy">
          <h1>
            {lang === "en" ? (
              <>
                It’s never too late <em>to begin again.</em>
              </>
            ) : (
              t.tag
            )}
          </h1>
          <p>{intro}</p>
          <div className="arrivalListen">
            {listen([t.tag, intro, choice].join(" "))}
          </div>
          <div className="arrivalChoices">{children}</div>
          <p className="arrivalNote">{choice}</p>
        </div>
      </div>
      <a href="#purpose" target="_self" id="purposeLink">
        <Flower2 />
        {purpose[lang][0]}
      </a>
    </main>
  );
}
