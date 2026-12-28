import { useLayoutEffect } from "react";

// Only point at controls actually rendered in this view. Never move keyboard focus.
const targets: Record<string, string[]> = {
  explore: ["#craftList", ".hero h1"],
  suggestion: [".suggestion h2", ".hero:has(.intake) h1"],
  lesson: [".guidedLesson h2", ".hero h1"],
  finish: [".instruction"],
  done: ["[data-done]"],
  supplies: [".kit h3", ".guidedLesson h2"],
  all: [".kit button.wide[aria-label]"],
  cart: [".cartButton"],
  bill: [".bill", ".cartHead h1"],
  review: [".reviewButton"],
  video: [".demoVideo:has(iframe)", ".demoVideo button"],
  earn: ["main h1"],
  community: ["main h1"],
  price: [".fields label"],
  shop: [".listing h3", "main h2"],
};
export function locate(key: string) {
  if (key.startsWith("item-"))
    return Array.from(
      document.querySelectorAll<HTMLElement>("[data-product]"),
    ).find(
      (el) =>
        "item-" + el.dataset.product === key && el.getClientRects().length,
    );
  for (const selector of targets[key] ?? []) {
    const match = Array.from(
      document.querySelectorAll<HTMLElement>(selector),
    ).find((el) => el.getClientRects().length && !el.matches(":disabled"));
    if (match) return match;
  }
}
// Send only known labels, never field values, listings or a screenshot.
export function renderedControls(page: number) {
  const keys =
    [
      ["explore", "lesson"],
      ["finish", "done", "video", "supplies", "all"],
      ["community"],
      ["price"],
      ["supplies", "all"],
      ["lesson", "video"],
      ["bill", "review"],
    ][page] ?? [];
  const entries = keys.concat("cart").flatMap((key) => {
    const el = locate(key);
    return el
      ? [
          [
            key,
            (el.getAttribute("aria-label") || el.innerText).trim().slice(0, 30),
          ],
        ]
      : [];
  });
  return Object.fromEntries(entries);
}
export function usePointer(active: boolean, key: string, turn: string) {
  useLayoutEffect(() => {
    if (!active || !key) return;
    const el = locate(key);
    if (!el) return;
    el.dataset.pointed = "true";
    const frame = requestAnimationFrame(() => {
      const top =
        document.querySelector(".navVoice")?.getBoundingClientRect().height ??
        0;
      const bottom =
        innerHeight -
        (document.querySelector("nav")?.getBoundingClientRect().height ?? 0);
      const box = el.getBoundingClientRect();
      if (box.top < top + 28 || box.bottom > bottom - 12)
        window.scrollBy({
          top: box.top - top - Math.max(36, (bottom - top - box.height) / 2),
          behavior: "instant",
        });
    });
    return () => {
      cancelAnimationFrame(frame);
      delete el.dataset.pointed;
    };
  }, [active, key, turn]);
}
export const orient =
  /where (am i|do i|should i|can i|to) (now|tap|click|press|start|look|go)|where am i|what (do i do|should i do|now|next|is this|is on (my |the )?screen)|what.s next|guide me|i.m lost|^help( me)?$|कहाँ (दबाऊ|क्लिक|हूँ)|क्या करूँ|मदद करो|ಎಲ್ಲಿ ಒತ್ತ|ಏನು ಮಾಡ|ಸಹಾಯ ಮಾಡಿ|எங்கே அழுத்த|என்ன செய்|உதவி செய்/i;
export const ordinal = (q: string) =>
  [
    /^(?:the )?(first|1st|one|पहला|ಮೊದಲನೆಯದು|முதல்)( one| option)?$/,
    /^(?:the )?(second|2nd|two|दूसरा|ಎರಡನೆಯದು|இரண்டாவது)( one| option)?$/,
    /^(?:the )?(third|3rd|three|तीसरा|ಮೂರನೆಯದು|மூன்றாவது)( one| option)?$/,
  ].findIndex((re) => re.test(q));
