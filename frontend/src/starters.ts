import type { Plan } from "./catalog";
import type { Lang } from "./i18n";
import { suggestedGoal, type Learner } from "./learner";

// Only cover the projects we explicitly offer. Never swap a custom goal
// for a preset (in particular, floor rangoli must not become a card).
type Exercise = [materials: string[], steps: [string, string, string]];
const exercises: Record<string, Exercise> = {
  rangoli: [
    ["Flower petals"],
    [
      "Place a small pile of petals in the centre of a clean floor space away from foot traffic.",
      "Make five small piles of petals around the centre, leaving equal gaps.",
      "Shape each pile into a teardrop with the narrow end pointing inward. Gather the petals when you finish.",
    ],
  ],
  knitting: [
    ["Yarn", "Knitting needles"],
    [
      "Make a slip knot on one needle. Loop the yarn around your thumb and slip the loop onto the needle. Repeat until you have eight loops.",
      "Insert the other needle through the first loop from front to back. Wrap yarn around the tip and draw it through. Slide the old loop off. Repeat across the row.",
      "Turn the needles around and knit each row until the piece is square. Knit two stitches and lift the first over the second. Repeat across the row and pull the yarn end through the last loop.",
    ],
  ],
  crochet: [
    ["Yarn", "Crochet hook"],
    [
      "Make a loose slip knot and put it on the hook.",
      "Wrap the yarn over the hook and pull it through the loop to make one chain.",
      "Repeat slowly until you have ten links. Pull the yarn end through the final loop.",
    ],
  ],
  pottery: [
    ["Air-dry clay"],
    [
      "Roll a small piece of air-dry clay into a ball between your palms.",
      "Press your thumb into the centre, leaving a thick base.",
      "Turn the pot a little at a time, gently pinching the sides to an even thickness. Let it dry as directed on the packet.",
    ],
  ],
  painting: [
    ["Paper", "Paint", "Brush"],
    [
      "Paint a single curved line for the centre of a leaf.",
      "Paint a curved edge on either side, joining the two ends.",
      "Fill the shape with a lighter colour. Add fine veins when the paint is dry.",
    ],
  ],
  sewing: [
    ["Scrap cloth", "Two-hole button", "Needle", "Thread"],
    [
      "Thread the needle and knot the end. Lay the button on the cloth.",
      "Bring the needle up through the cloth and one hole, then down through the other hole. Keep your fingers clear of the point.",
      "Repeat four times. Tie the thread on the back and check that the button is secure.",
    ],
  ],
  embroidery: [
    ["Scrap cloth", "Needle", "Thread"],
    [
      "Thread the needle and tie a knot in one end.",
      "Bring the needle up through the cloth and down a short distance away, keeping your fingers clear of the point.",
      "Repeat along a straight line for five even stitches. Knot the thread on the back.",
    ],
  ],
};
const flower: Record<Exclude<Lang, "en">, [string, string, string, string]> = {
  hi: [
    "फूल की पंखुड़ियाँ",
    "रास्ते से हटकर साफ़ फर्श पर बीच में कुछ पंखुड़ियाँ रखें।",
    "चारों ओर बराबर दूरी पर पाँच छोटी ढेरियाँ बनाएँ।",
    "हर ढेरी को पंखुड़ी का आकार दें। काम पूरा होने पर फर्श साफ़ करें।",
  ],
  kn: [
    "ಹೂವಿನ ದಳಗಳು",
    "ದಾರಿಯಿಂದ ದೂರ ಸ್ವಚ್ಛ ನೆಲದ ಮಧ್ಯದಲ್ಲಿ ಕೆಲವು ದಳಗಳನ್ನು ಇಡಿ.",
    "ಸುತ್ತಲೂ ಸಮಾನ ದೂರದಲ್ಲಿ ಐದು ಚಿಕ್ಕ ಗುಡ್ಡೆ ಮಾಡಿ.",
    "ಪ್ರತಿ ಗುಡ್ಡೆಗೆ ದಳದ ಆಕಾರ ಕೊಡಿ. ಮುಗಿದಾಗ ನೆಲ ಸ್ವಚ್ಛ ಮಾಡಿ.",
  ],
  ta: [
    "மலர் இதழ்கள்",
    "நடைபாதையிலிருந்து விலகி சுத்தமான தரையில் நடுவே சில இதழ்களை வையுங்கள்.",
    "சுற்றிலும் சம இடைவெளியில் ஐந்து சிறு குவியல்கள் அமைக்கவும்.",
    "ஒவ்வொன்றையும் இதழ் வடிவமாக்குங்கள். முடிந்ததும் தரையைச் சுத்தம் செய்யுங்கள்.",
  ],
  bn: [
    "ফুলের পাপড়ি",
    "চলার পথ থেকে দূরে পরিষ্কার মেঝের মাঝে কিছু পাপড়ি রাখুন।",
    "চারপাশে সমান দূরত্বে পাঁচটি ছোট স্তূপ করুন।",
    "প্রতিটিকে পাপড়ির আকার দিন। শেষে মেঝে পরিষ্কার করুন।",
  ],
  gu: [
    "ફૂલની પાંખડીઓ",
    "રસ્તાથી દૂર સ્વચ્છ જમીન પર વચ્ચે થોડી પાંખડીઓ મૂકો.",
    "ફરતે સરખા અંતરે પાંચ નાની ઢગલીઓ બનાવો.",
    "દરેકને પાંખડીનો આકાર આપો. અંતે જમીન સાફ કરો.",
  ],
  ml: [
    "പൂവിതളുകൾ",
    "നടപ്പാതയിൽ നിന്ന് മാറി വൃത്തിയുള്ള തറയുടെ നടുവിൽ കുറച്ച് ഇതളുകൾ വയ്ക്കുക.",
    "ചുറ്റും തുല്യ അകലത്തിൽ അഞ്ച് ചെറിയ കൂമ്പാരങ്ങൾ ഉണ്ടാക്കുക.",
    "ഓരോന്നിനും ഇതളിന്റെ രൂപം നൽകുക. അവസാനം തറ വൃത്തിയാക്കുക.",
  ],
  mr: [
    "फुलांच्या पाकळ्या",
    "वाटेपासून दूर स्वच्छ जमिनीवर मधोमध काही पाकळ्या ठेवा.",
    "भोवती सारख्या अंतरावर पाच छोटे ढीग करा.",
    "प्रत्येकाला पाकळीचा आकार द्या. शेवटी जमीन स्वच्छ करा.",
  ],
  or: [
    "ଫୁଲ ପାଖୁଡ଼ା",
    "ଯିବା ରାସ୍ତାରୁ ଦୂରରେ ସଫା ଚଟାଣ ମଝିରେ କିଛି ପାଖୁଡ଼ା ରଖନ୍ତୁ।",
    "ଚାରିପଟେ ସମାନ ଦୂରତାରେ ପାଞ୍ଚଟି ଛୋଟ ଗଦା କରନ୍ତୁ।",
    "ପ୍ରତି ଗଦାକୁ ପାଖୁଡ଼ା ଆକାର ଦିଅନ୍ତୁ। ଶେଷରେ ଚଟାଣ ସଫା କରନ୍ତୁ।",
  ],
  pa: [
    "ਫੁੱਲ ਦੀਆਂ ਪੱਤੀਆਂ",
    "ਰਸਤੇ ਤੋਂ ਦੂਰ ਸਾਫ਼ ਫਰਸ਼ ਉੱਤੇ ਵਿਚਕਾਰ ਕੁਝ ਪੱਤੀਆਂ ਰੱਖੋ।",
    "ਆਲੇ ਦੁਆਲੇ ਬਰਾਬਰ ਦੂਰੀ ਤੇ ਪੰਜ ਛੋਟੀਆਂ ਢੇਰੀਆਂ ਬਣਾਓ।",
    "ਹਰ ਢੇਰੀ ਨੂੰ ਪੱਤੀ ਦਾ ਆਕਾਰ ਦਿਓ। ਅੰਤ ਵਿੱਚ ਫਰਸ਼ ਸਾਫ਼ ਕਰੋ।",
  ],
  te: [
    "పూల రేకులు",
    "దారికి దూరంగా శుభ్రమైన నేల మధ్యలో కొన్ని రేకులు పెట్టండి.",
    "చుట్టూ సమాన దూరంలో ఐదు చిన్న కుప్పలు పెట్టండి.",
    "ప్రతి కుప్పకు రేకు ఆకారం ఇవ్వండి. చివర్లో నేల శుభ్రం చేయండి.",
  ],
};

export function starter(
  profile: Learner,
  lang: Lang,
  cards: { plan: Plan; hobby: { name: string } }[],
): Plan | undefined {
  const { passion, kind, constraints, experience } = profile;
  if (constraints || kind !== suggestedGoal(passion, lang)) return;
  const key = passion.toLowerCase().replace(/^hand |^balcony /, "");
  if (lang !== "en") {
    const index = cards.findIndex((c) => c.hobby.name === passion);
    if (index === 0 || index === 1) return cards[index].plan;
    if (index !== 2) return;
    const [name, ...steps] = flower[lang];
    return {
      project: kind,
      reply: kind,
      business: passion,
      packaging: name,
      supplies: [{ name, quantity: "1", purpose: kind, optional: false }],
      steps: steps.map((instruction, i) => ({
        title: passion + " " + (i + 1),
        instruction,
        needs: name,
        minutes: 5,
        query: passion + " " + name,
        supply_ids: [0],
      })),
    };
  }
  if (
    !/beginner|first time|^no$|never|no experience|nothing|not yet|new to/i.test(
      experience,
    )
  )
    return;
  if (key === "gardening") return cards[1].plan;
  if (!Object.hasOwn(exercises, key)) return;
  const [materials, steps] = exercises[key];
  const project = passion + " · " + kind;
  return {
    project,
    reply: project,
    business:
      "Practise at your own pace. You can keep this first project for yourself.",
    packaging: "Take a photo if you would like to remember your progress.",
    supplies: materials.map((name) => ({
      name,
      quantity: "1",
      purpose: kind,
      optional: false,
    })),
    steps: steps.map((instruction, i) => ({
      title: "Step " + (i + 1),
      instruction,
      needs: materials.join(", "),
      minutes: 5,
      query: passion + " " + kind + " " + instruction.split(".")[0],
      supply_ids: materials.map((_, j) => j),
    })),
  };
}
