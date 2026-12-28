import { locales, labels, langs, type Lang } from "./i18n";
export type Hobby = {
  name: string;
  why: string;
  start: string;
  level: string;
  time: string;
  query: string;
  idea: string;
};
export type Plan = {
  project: string;
  reply: string;
  business: string;
  packaging: string;
  steps: {
    title: string;
    instruction: string;
    needs: string;
    supply_ids?: number[] | null;
    minutes: number;
    query: string;
  }[];
  supplies: {
    name: string;
    quantity: string;
    purpose: string;
    optional: boolean;
  }[];
};
const data = [
  `Hand embroidery|कढ़ाई|ಕಸೂತಿ|பூத்தையல்
Turn a fabric scrap into a floral gift.|बचे कपड़े पर फूल बनाकर उपहार दें।|ಉಳಿದ ಬಟ್ಟೆಯಲ್ಲಿ ಹೂವಿನ ಉಡುಗೊರೆ ಮಾಡಿ.|மீதித் துணியில் மலர் பரிசு செய்யலாம்.
Flower handkerchief|फूलों वाला रूमाल|ಹೂವಿನ ಕರವಸ್ತ್ರ|மலர் கைக்குட்டை
Cloth,Needle,Thread,Hoop,Scissors|कपड़ा,सुई,धागा,फ्रेम,कैंची|ಬಟ್ಟೆ,ಸೂಜಿ,ದಾರ,ಚೌಕಟ್ಟು,ಕತ್ತರಿ|துணி,ஊசி,நூல்,வளையம்,கத்தரி
Base,Make stitches,Add colour,Hold taut,Trim ends|आधार,टाँके लगाएं,रंग भरें,कपड़ा कसें,सिरे काटें|ಆಧಾರ,ಹೊಲಿಯಲು,ಬಣ್ಣಕ್ಕೆ,ಬಿಗಿ ಹಿಡಿಯಲು,ತುದಿ ಕತ್ತರಿಸಲು|அடித்தளம்,தையல்,நிறம்,இறுக்கம்,முனை வெட்ட
Practice running stitch|सीधा टाँका सीखें|ಓಟದ ಹೊಲಿಗೆ ಕಲಿಯಿರಿ|ஓட்டுத் தையல்
Thread the needle and knot the end. On scrap cloth, weave up and down in five equal stitches.|सुई में धागा डालकर गाँठ लगाएं। पुराने कपड़े पर ऊपर-नीचे पाँच बराबर टाँके लगाएं।|ಸೂಜಿಗೆ ದಾರ ಹಾಕಿ ಗಂಟು ಕಟ್ಟಿ. ಬಟ್ಟೆಯಲ್ಲಿ ಮೇಲ ಕೆಳಗೆ ಐದು ಸಮ ಹೊಲಿಗೆ ಹಾಕಿ.|ஊசியில் நூல் கோர்த்து முடிச்சிடுங்கள். துணியில் மேலும் கீழும் ஐந்து சம தையல்கள் போடுங்கள்.
Outline a flower|फूल की रूपरेखा|ಹೂವಿನ ಆಕಾರ|மலர் வடிவம்
Draw five petals at one corner of a handkerchief. Follow the lines with small stitches.|रूमाल के एक कोने में पाँच पंखुड़ियाँ बनाएं। रेखाओं पर छोटे टाँके लगाएं।|ಕರವಸ್ತ್ರದ ಮೂಲೆಯಲ್ಲಿ ಐದು ದಳ ಬಿಡಿಸಿ. ಗೆರೆ ಮೇಲೆ ಸಣ್ಣ ಹೊಲಿಗೆ ಹಾಕಿ.|கைக்குட்டை ஓரத்தில் ஐந்து இதழ்கள் வரையுங்கள். கோட்டில் சிறு தையல்கள் போடுங்கள்.
Finish the gift|उपहार तैयार करें|ಉಡುಗೊರೆ ಮುಗಿಸಿ|பரிசை முடிக்கவும்
Knot on the back, trim loose thread and fold. Check the corners.|पीछे गाँठ लगाकर अतिरिक्त धागा काटें। मोड़कर कोने जाँचें।|ಹಿಂದೆ ಗಂಟು ಕಟ್ಟಿ ದಾರ ಕತ್ತರಿಸಿ. ಮಡಿಸಿ ಮೂಲೆ ನೋಡಿ.|பின்புறம் முடிச்சிட்டு நூலை வெட்டி மடிக்கவும்.
Offer personalised initials.|नाम के अक्षर काढ़ें।|ಹೆಸರಿನ ಅಕ್ಷರ ಹೊಲಿಯಿರಿ.|பெயர் எழுத்துகளைத் தைக்கலாம்.`,
  `Balcony gardening|बागवानी|ತೋಟಗಾರಿಕೆ|தோட்டம்
Enjoy a little greenery in a small space.|छोटी जगह में हरियाली उगाएं।|ಚಿಕ್ಕ ಜಾಗದಲ್ಲಿ ಹಸಿರು ಬೆಳೆಸಿ.|சிறிய இடத்தில் பசுமை.
Mint pot|पुदीने का गमला|ಪುದೀನ ಕುಂಡ|புதினா தொட்டி
Pot,Soil,Mint cutting|गमला,मिट्टी,पुदीने की डंडी|ಕುಂಡ,ಮಣ್ಣು,ಪುದೀನ ಕಡ್ಡಿ|தொட்டி,மண்,புதினா தண்டு
Drainage,Root support,New plant|जल निकासी,जड़ों का सहारा,नया पौधा|ನೀರು ಹೊರಹೋಗಲು,ಬೇರಿಗೆ,ಹೊಸ ಗಿಡ|வடிகால்,வேருக்கு,புதிய செடி
Prepare a pot|गमला तैयार करें|ಕುಂಡ ಸಿದ್ಧಪಡಿಸಿ|தொட்டி தயாரிப்பு
Fill a pot with drainage holes with moist soil.|छेद वाले गमले में नम मिट्टी भरें।|ರಂಧ್ರ ಇರುವ ಕುಂಡಕ್ಕೆ ತೇವ ಮಣ್ಣು ತುಂಬಿ.|துளையுள்ள தொட்டியில் ஈர மண் நிரப்பவும்.
Plant mint|पुदीना लगाएं|ಪುದೀನ ನೆಡಿ|புதினா நடவும்
Remove lower leaves. Bury two stem nodes.|नीचे के पत्ते हटाकर दो गाँठें मिट्टी में दबाएं।|ಕೆಳ ಎಲೆ ತೆಗೆದು ಎರಡು ಗಂಟು ಹೂಳಿ.|கீழ் இலைகளை அகற்றி இரு கணுக்களைப் புதைக்கவும்.
Watch for leaves|नई पत्तियाँ देखें|ಎಲೆ ಗಮನಿಸಿ|இலைகள் கவனிக்க
Keep in bright shade. Check daily for new growth and water when the surface dries.|उजली छाँव में रखें। रोज़ देखें और सतह सूखने पर पानी दें।|ಬೆಳಕಿನ ನೆರಳಲ್ಲಿ ಇಡಿ. ದಿನವೂ ನೋಡಿ ಮಣ್ಣು ಒಣಗಿದಾಗ ನೀರು ಹಾಕಿ.|வெளிச்சமான நிழலில் வைத்து தினமும் பார்த்து மண் உலர்ந்தால் நீர் ஊற்றுங்கள்.
Offer rooted plants locally.|पड़ोस में जड़ वाले पौधे बेचें।|ನೆರೆಹೊರೆಗೆ ಗಿಡ ಮಾರಿ.|அருகில் செடிகள் விற்கலாம்.`,
  `Rangoli|रंगोली|ರಂಗೋಲಿ|கோலம்
Play with colour and patterns on paper.|कागज़ पर रंग और आकृतियाँ आज़माएं।|ಕಾಗದದಲ್ಲಿ ಬಣ್ಣದ ವಿನ್ಯಾಸ ಮಾಡಿ.|காகிதத்தில் வண்ண வடிவங்கள்.
Rangoli greeting card|रंगोली कार्ड|ರಂಗೋಲಿ ಕಾರ್ಡ್|கோல அட்டை
Paper,Pencil,Crayons|कागज़,पेंसिल,क्रेयॉन|ಕಾಗದ,ಪೆನ್ಸಿಲ್,ಬಣ್ಣ|காகிதம்,பென்சில்,வண்ணம்
Card,Outline,Fill|कार्ड,रेखा,रंग भरें|ಕಾರ್ಡ್,ಗೆರೆ,ಬಣ್ಣ ತುಂಬಲು|அட்டை,வரைவு,நிரப்ப
Dot grid|बिंदु बनाएं|ಚುಕ್ಕೆ ಇಡಿ|புள்ளிகள்
Fold the paper in half. Draw three rows of three dots.|कागज़ मोड़ें। तीन कतारों में तीन-तीन बिंदु बनाएं।|ಕಾಗದ ಮಡಿಸಿ. ಮೂರು ಸಾಲಿನಲ್ಲಿ ಮೂರು ಚುಕ್ಕೆ ಇಡಿ.|காகிதத்தைப் பாதியாக மடியுங்கள். மூன்று வரிசைகளில் தலா மூன்று புள்ளி இடவும்.
Join the dots|बिंदु जोड़ें|ಚುಕ್ಕೆ ಸೇರಿಸಿ|புள்ளி இணைப்பு
Loop from the centre around each corner and back.|बीच से हर कोने तक पंखुड़ी बनाएं।|ಮಧ್ಯದಿಂದ ಪ್ರತಿ ಮೂಲೆಗೆ ದಳ ಬಿಡಿಸಿ.|நடுவிலிருந்து ஒவ்வொரு மூலைக்கும் இதழ் வரையவும்.
Colour the card|रंग भरें|ಬಣ್ಣ ತುಂಬಿ|நிறம் தீட்டவும்
Alternate two colours and write a greeting inside.|दो रंग बारी-बारी भरें और अंदर शुभकामना लिखें।|ಎರಡು ಬಣ್ಣ ತುಂಬಿ ಒಳಗೆ ಶುಭಾಶಯ ಬರೆಯಿರಿ.|இரு வண்ணங்கள் தீட்டி உள்ளே வாழ்த்து எழுதவும்.
Offer festival cards.|त्योहार के कार्ड बेचें।|ಹಬ್ಬದ ಕಾರ್ಡ್ ಮಾರಿ.|பண்டிகை அட்டை விற்கலாம்.`,
];
export function catalog(lang: Lang) {
  const t = labels(lang);
  return data.map((block, i) => {
    const [name, why, project, start, uses, ...rest] =
      locales[lang]?.catalog[i] ??
      block
        .split("\n")
        .map((r) => r.split("|")[Object.keys(langs).indexOf(lang)]);
    const idea = rest[6],
      query = name + " " + t.begin + " " + langs[lang];
    const hobby = {
      name,
      why,
      start,
      idea,
      query,
      time: (i ? 10 : 20) + " " + t.min,
      level: t.begin,
    };
    const plan = {
      project,
      reply: why,
      business: idea,
      packaging:
        t.packaging ??
        [
          "Use a clean paper sleeve or carry bag.",
          "साफ़ कागज़ का लिफ़ाफ़ा या थैला लें।",
          "ಸ್ವಚ್ಛ ಕಾಗದದ ಚೀಲ ಬಳಸಿ.",
          "சுத்தமான காகிதப் பை பயன்படுத்தவும்.",
        ][Object.keys(langs).indexOf(lang)],
      steps: [0, 2, 4].map((n) => ({
        title: rest[n],
        instruction: rest[n + 1],
        minutes: i ? 10 : 20,
        supply_ids: kitIds(i, n / 2),
        needs: kitIds(i, n / 2)
          .map((j) => start.split(",")[j])
          .join(", "),
        query: query + " " + rest[n],
      })),
      supplies: start.split(",").map((name, j) => ({
        name,
        purpose: uses.split(",")[j],
        quantity: "1",
        optional: i === 0 && j === 3,
      })),
    };
    return { hobby, plan, i };
  });
}

export function kitIds(i: number, step: number) {
  return [
    [
      [0, 1, 2, 3],
      [0, 1, 2, 3],
      [0, 2, 4],
    ],
    [
      [0, 1],
      [0, 1, 2],
      [0, 2],
    ],
    [
      [0, 1],
      [0, 1],
      [0, 2],
    ],
  ][i][step];
}
