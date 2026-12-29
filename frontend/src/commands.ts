import { products, command } from "./Products";
import { intent } from "./voice";

export type Action = { action: string; item?: string; quantity?: number };
const pages: Record<string, number> = {
  home: 0,
  lesson: 1,
  community: 2,
  earn: 3,
  supplies: 4,
  create: 5,
  cart: 6,
};
export const destinations = Object.keys(pages);
export const destination = (a: string) =>
  Object.hasOwn(pages, a) ? pages[a] : undefined;
export const hobbies = ["embroidery", "garden", "rangoli"];
export const unsafe = (q: string) =>
  /\b(pay|publish|post|delete|reset|confirm order|send|purchase|don't|never|do not|don't)\b|मत |नहीं |भुगतान|ಪಾವತಿ|ಬೇಡ|வேண்டாம்|பணம் செலுத்த/i.test(
    q,
  );
const opens =
  /\b(open|show|view|see|take me|go to)\b|खोल|दिखा|ತೋರಿಸ|ತೆರೆ|காட்டு|திற/i;
export const asksPrice =
  /how much|\b(cost|price|total|prices)\b|कितना खर्च|कीमत|ಎಷ್ಟು ಖರ್ಚು|எவ்வளவு/i;
export function asksMaterials(q: string) {
  return (
    !asksPrice.test(q) &&
    !/\b(in|inside) (my |the )?(cart|basket)\b/i.test(q) &&
    !/\b(remove|delete|pay|checkout|video)\b/i.test(q) &&
    /(?:\b(what|which|list|tell me|read|show me)\b.*\b(materials?|supplies|items|tools|things|buy|purchase|gather|shopping list|missing|need to get|should i get)\b|\bwhat (else |all )?(do i|would i|will i|do we|will we|i) (still )?need(?! to (?!start|begin|buy|get|bring))\b|\bwhat.s (still )?(left|missing)\b|^(anything else|what else|materials?|supplies|shopping list)[?!. ]*$)|क्या (क्या )?(चाहिए|लेना|खरीद)|क्या सामान|ಇನ್ನೇನು ಬೇಕು|ಏನು ಬೇಕು|ಏನೇನು ಬೇಕು|ಯಾವ ಸಾಮಗ್ರಿ|என்ன தேவை/i.test(
      q,
    )
  );
}
export function quick(raw: string): Action[] {
  const q = raw
    .normalize("NFC")
    .toLowerCase()
    .trim()
    .replace(/^please[, ]+/, "")
    .replace(/काट(?=\s*(खोल|दिखा|बंद))/g, "कार्ट")
    .replace(/\bcard(?=\s*$)/g, "cart")
    .replace(
      /\b(add|put) (three|four|five|six|seven|eight|nine|ten)\b/g,
      (_, v, n) =>
        v +
        " " +
        ([
          "three",
          "four",
          "five",
          "six",
          "seven",
          "eight",
          "nine",
          "ten",
        ].indexOf(n) +
          3),
    );
  const one = (action: string) => [{ action }];
  if (/\b(1[1-9]|[2-9]\d|\d{3,})\b/.test(q) && command(q) === "add")
    return one("unknown");
  if (
    /\b(what|which|list|read)\b.*\b(in|inside) (my |the )?(cart|basket)\b/.test(
      q,
    )
  )
    return one("cart");
  if (asksMaterials(q)) return one("supplies");
  if (unsafe(q)) return one("unknown");
  if (/\b(undo)\b|पूर्ववत|ರದ್ದುಮಾಡಿ|செயல்தவிர்/.test(q)) return one("undo");
  if (/\b(close|dismiss|exit|cancel)\b|बंद|ಮುಚ್ಚ|மூடு/.test(q))
    return one("close");
  if (/go back|^back\b|वापस|ಹಿಂದೆ|பின் செல்/.test(q)) return one("back");
  if (/\bhome\b|होम|मुख्य पेज|ಮುಖಪುಟ|முகப்பு/.test(q) && command(q) !== "own")
    return one("home");
  if (/community|marketplace|समुदाय|बाज़ार|ಸಮುದಾಯ|சமூகம்/.test(q))
    return one("community");
  if (/mark.*(done|complete)|finished.*step|पाठ पूरा|ಹಂತ ಪೂರ್ಣ|பாடம் முடி/.test(q))
    return one("complete");
  if (/read.*(step|lesson|instruction)|सुनाओ|पढ़ो|ಓದಿ|படி/.test(q))
    return one("read");
  if (asksPrice.test(q))
    return one(/cart|कार्ट|ಕಾರ್ಟ್|கூடை/.test(q) ? "cart" : "supplies");
  const op = command(q);
  const matches = products.filter((p) => p.match(q));
  if (
    op &&
    op !== "cart" &&
    (matches.length || op === "all") &&
    !/except|without|but |छोड़|ಬಿಟ್ಟು|தவிர/.test(q)
  ) {
    const qty = Number(
      q.match(/\b(10|[1-9])\b/)?.[1] || (/two|दो|ಎರಡು|இரண்டு/.test(q) ? 2 : 1),
    );
    if (matches.length > 1 && qty !== 1) return [];
    const actions: Action[] =
      op === "all"
        ? one("all")
        : matches.map((p) => ({ action: op, item: p.id, quantity: qty }));
    if (opens.test(q) && /cart|basket|कार्ट|ಟ್ರಾಲಿ|ಕಾರ್ಟ್|கூடை/.test(q))
      actions.push({ action: "cart" });
    return actions;
  }
  if (
    op === "cart" &&
    /^(open |show |my |view |the |me )*(cart|basket)[.!?]*$|कार्ट (खोलो|दिखाओ)$|^ಕಾರ್ಟ್ ತೋರಿಸಿ$|^கூடை காட்டு$/.test(
      q,
    )
  )
    return one("cart");
  if (/\b(my shop|earnings|income|sales)\b|मेरी दुकान|कमाई|ಗಳಿಕೆ|வருமானம்/.test(q))
    return one("earn");
  if (/\b(create|project)\b|बनाएं|ರಚಿಸಿ|உருவாக்கு/.test(q)) return one("create");
  if (
    /\b(materials|supplies|shopping list|shop)\b|सामग्री|सामान|ಸಾಮಗ್ರಿ|பொருட்கள்/.test(
      q,
    ) &&
    !op
  )
    return one("supplies");
  if (/\b(lesson|journey|resume|continue)\b|यात्रा|जारी|ಪಯಣ|பயணம்/.test(q) && !op)
    return one("lesson");
  const craft = intent(q);
  if (typeof craft === "number" && !op) return one(hobbies[craft]);
  return [];
}
