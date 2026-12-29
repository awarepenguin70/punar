import { catalog } from "./catalog";
import { langs, type Lang } from "./i18n";
const codes = [
  ["cloth", "needle", "thread", "hoop", "scissors"],
  ["pot", "soil", "mint"],
  ["paper", "pencil", "crayons"],
];
export type Cart = Record<string, number>;
export type Receipt = {
  id: string;
  stamp: number;
  amount: number;
  status: string;
  cart: Cart;
};
export type Store = {
  prices: Cart;
  mode: "test" | "local" | "invalid";
  history: Receipt[];
};
const packs = [
  "50 × 50 cm",
  "6",
  "12 × 8 m",
  "15 cm",
  "10 cm",
  "15 cm",
  "1 kg",
  "1",
  "10 × A4",
  "2 × HB",
  "12",
];
const alias = [
  /fabric|cloth|cotton scrap|कपड़|बुनाई का कपड़ा|ಬಟ್ಟೆ|துணி/i,
  /needle|सुई|सुइ|सूई|नीडल|ಸೂಜಿ|ஊசி/i,
  /thread|floss|धाग|ದಾರ|நூல்/i,
  /hoop|फ्रेम|चौखट|ಚೌಕಟ್ಟು|வளையம்/i,
  /scissor|snip|कैंची|ಕತ್ತರಿ|கத்தரி/i,
  /\bpot(s)?\b|planter|गमल|ಕುಂಡ|தொட்டி/i,
  /soil|potting mix|मिट्टी|ಮಣ್ಣು|மண்/i,
  /mint|पुदीन|ಪುದೀನ|புதினா/i,
  /paper|cardstock|काग|ಕಾಗದ|காகித/i,
  /pencil|पेंसिल|ಪೆನ್ಸಿಲ್|பென்சில்/i,
  /crayon|क्रेयॉन|ಬಣ್ಣ|வண்ணம்/i,
];
const names = Object.fromEntries(
  (Object.keys(langs) as Lang[]).map((l) => [
    l,
    catalog(l).flatMap((c) => c.plan.supplies.map((x) => x.name)),
  ]),
);
export const products = codes.flat().map((id, i) => ({
  id,
  pack: packs[i],
  name: (lang: Lang) => names[lang][i],
  match: (text: string) =>
    alias[i].test(text) ||
    Object.values(names).some(
      (row) => row[i].normalize("NFC") === text.trim().normalize("NFC"),
    ),
}));
export function findItem(text: string) {
  return products.find((p) => p.match(text));
}
export const byId = (id: string) => products.find((p) => p.id === id)!;
export const sum = (cart: Cart, prices: Cart) =>
  Object.entries(cart).reduce((v, [id, q]) => v + q * prices[id], 0);
export const count = (cart: Cart) =>
  Object.values(cart).reduce((a, b) => a + b, 0);
export const rupee = (paise: number) =>
  "₹" + (paise / 100).toLocaleString("en-IN");
export function changed(cart: Cart, id: string, n: number) {
  const result = { ...cart };
  if (n > 0) result[id] = Math.min(10, n);
  else delete result[id];
  return result;
}
export function command(x: string) {
  if (/remove|delete|हट|निकाल|ತೆಗೆ|நீக்கு|அகற்று/i.test(x)) return "remove";
  if (
    !/\b(no|not|never|don['’]t|haven['’]t)\b|नहीं|ಇಲ್ಲ/i.test(x) &&
    /already have|already own|already got|^i (?:have|own) (?!to\b)|\bi(?: have| own|['’]ve got) (?:a|an|the|my|some)\b|पास है|मेरे पास|ನನ್ನ ಬಳಿ|என்னிடம்/i.test(
      x,
    )
  )
    return "own";
  if (/add|put in|जोड़|जोड़|डाल|ಸೇರಿಸ|சேர்/i.test(x)) {
    if (
      /all|everything|essential|missing|remaining|the rest|बाकी|सब|सभी|ಎಲ್ಲ|அனை|எல்லா/i.test(
        x,
      )
    )
      return "all";
    return "add";
  }
  if (/cart|check ?out|basket|कार्ट|टोकरी|ಕಾರ್ಟ್|ಬುಟ್ಟಿ|கூடை|கார்ட்/i.test(x))
    return "cart";
  return null;
}
const colors = ["#b94226", "#db9a1c", "#248278", "#6d5698", "#df716e"];
export function ProductImage({ id }: { id: string }) {
  const shape: Record<string, React.ReactNode> = {
    cloth: (
      <g transform="rotate(-10 50 50)">
        <rect x="15" y="27" width="70" height="58" rx="5" fill="#c59e78" />
        {[39, 32, 25, 18].map((y, i) => (
          <g key={y}>
            <rect
              x="14"
              y={y}
              width="69"
              height="43"
              rx="4"
              stroke="#cda97d"
              fill={i === 3 ? "#fff8df" : "#f4dcb5"}
            />
          </g>
        ))}
        <path
          d="M20 23H78V56H20Z"
          fill="none"
          stroke="#ac5434"
          strokeDasharray="3 2"
        />
        <path d="M60 18V61M66 18V61" stroke="#c77b56" strokeWidth="2" />
      </g>
    ),
    needle: (
      <g transform="rotate(25 50 50)">
        <rect x="19" y="17" width="62" height="67" rx="5" fill="#47796e" />
        {[28, 37, 46, 55, 64, 73].map((x) => (
          <g key={x}>
            <path d={`M${x} 12v73`} stroke="#394449" strokeWidth="3" />
            <path d={`M${x} 12v70`} stroke="#eff5f6" strokeWidth="1.6" />
            <ellipse
              cx={x}
              cy="15"
              rx="1.5"
              ry="6"
              fill="none"
              stroke="#66757d"
              strokeWidth="1.2"
            />
          </g>
        ))}
        <path d="M19 42H81V60H19Z" fill="#e7a344" />
      </g>
    ),
    thread: (
      <>
        {colors.slice(0, 3).map((c, i) => (
          <g
            key={c}
            transform={`translate(${10 + 26 * i} ${i === 1 ? 14 : 26})`}
          >
            <rect width="25" height="58" fill="#b27c4e" rx="4" />
            <rect x="2" y="5" width="21" height="48" fill={c} />
            {Array.from({ length: 10 }, (_, j) => (
              <path
                key={j}
                d={`M2 ${7 + j * 4}l21 4`}
                stroke="#fff"
                opacity=".42"
              />
            ))}
          </g>
        ))}
      </>
    ),
    hoop: (
      <g fill="none">
        <path d="M41 20V8H60V20" stroke="#78664e" strokeWidth="5" />
        <circle cx="50" cy="53" r="35" stroke="#985427" strokeWidth="9" />
        <circle cx="50" cy="53" r="35" stroke="#ebb56b" strokeWidth="5" />
        <circle cx="50" cy="53" r="29" stroke="#b3733e" strokeWidth="2" />
      </g>
    ),
    scissors: (
      <g fill="none" strokeWidth="7">
        <path d="M34 67L73 10M65 67L29 10" stroke="#768a91" />
        <circle cx="50" cy="43" r="4" stroke="#b78136" />
        <circle cx="29" cy="74" r="14" stroke="#a33423" />
        <circle cx="71" cy="74" r="14" stroke="#a33423" />
      </g>
    ),
    pot: (
      <>
        <path d="M14 30H86L73 86H27Z" fill="#bd5631" />
        <path d="M25 59H75M27 65H73" stroke="#ffdb96" strokeWidth="4" />
        <rect x="9" y="21" width="82" height="18" rx="4" fill="#de8150" />
        <ellipse cx="50" cy="21" rx="41" ry="10" fill="#8d3922" />
      </>
    ),
    soil: (
      <>
        <path d="M21 12H79L75 22Q91 60 81 88H19Q11 60 25 22Z" fill="#86542f" />
        <path d="M21 15H79" stroke="#bb9662" strokeWidth="6" />
        <circle cx="50" cy="54" r="22" fill="#f7dfaa" />
        <path d="M50 69Q22 34 50 52Q79 25 50 69" fill="#3c6b3e" />
      </>
    ),
    mint: (
      <g fill="#368052" stroke="#246344" strokeWidth="2">
        <path d="M47 91L55 15" />
        {[0, 1, 2].map((i) => (
          <g key={i} transform={`translate(0 ${i * 19})`}>
            <path
              d="M53 35Q24 42 13 9Q44 6 53 35"
              fill={i === 1 ? "#729838" : "#478350"}
            />
            <path d="M53 35Q80 40 87 7Q61 9 53 35" />
            <path d="M22 16L53 35L80 15" stroke="#b9ce71" fill="none" />
          </g>
        ))}
      </g>
    ),
    paper: (
      <>
        {["#d5886b", "#6d9990", "#fffcf3"].map((fill, i) => (
          <rect
            key={i}
            transform={`rotate(${i * 12 - 13} 50 50)`}
            x="24"
            y="12"
            width="53"
            height="76"
            stroke="#bab7a1"
            fill={fill}
          />
        ))}
      </>
    ),
    pencil: (
      <g transform="rotate(28 50 50)">
        {[33, 53].map((x) => (
          <g key={x} transform={`translate(${x} 7)`}>
            <path d="M0 17L7 0L14 17" fill="#bc8854" />
            <path d="M4 7L7 0L10 7" />
            <rect y="17" width="14" height="62" fill="#dfa72d" />
            <rect x="4" y="17" width="4" height="62" fill="#ffe683" />
            <rect y="79" width="14" height="8" fill="#e78479" />
          </g>
        ))}
      </g>
    ),
    crayons: (
      <>
        {colors.map((c, i) => (
          <g
            key={c}
            transform={`translate(${10 + i * 16} ${12 + (i % 2) * 6})`}
          >
            <path d="M0 14L6 0H9L14 14V72H0Z" fill={c} />
            <path d="M0 21H14M0 63H14" stroke="#402a22" strokeWidth="3" />
            <rect y="28" width="14" height="28" fill="#fff" opacity=".35" />
          </g>
        ))}
      </>
    ),
  };
  return (
    <svg className="sku" viewBox="0 0 100 100" aria-hidden="true">
      {shape[id]}
    </svg>
  );
}
