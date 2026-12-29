import assert from "node:assert/strict";
import {
  empty,
  stage,
  question,
  merge,
  justPassion,
} from "../frontend/src/learner.ts";
const answer = (profile, facts, text) =>
  merge(profile, { ...empty, intent: "learn", reply: "", ...facts }, text);
for (const name of [
  "rangoli",
  "knitting",
  "hand embroidery",
  "gardening",
  "pottery",
]) {
  const passion = justPassion("I want to learn " + name + ".");
  assert.equal(passion, name);
  const start = { ...empty, passion };
  assert.equal(stage(start), "kind");
  assert.match(question(start, "en"), /What kind/);
  assert.doesNotMatch(question(start, "en"), /card|beginner/);
}
const start = { ...empty, passion: "rangoli" };
const floor = answer(
  start,
  { kind: "flowers on the floor" },
  "flowers on the floor",
);
assert.equal(stage(floor), "experience");
const known = answer(
  floor,
  { experience: "I already know dots" },
  "I already know dots and want to improve shading.",
);
assert.match(known.kind, /flowers.*shading/);
assert.equal(stage(known), "ready");
const first = answer(floor, {}, "Never");
assert.equal(stage(first), "ready");
assert.equal(first.kind, floor.kind);
const switchTo = answer(
  known,
  { intent: "switch", passion: "knitting" },
  "I prefer knitting",
);
assert.deepEqual(switchTo, { ...empty, passion: "knitting" });
const all = answer(
  empty,
  { passion: "pottery", kind: "pinch pots", experience: "new to pottery" },
  "I am new to pottery and want to make pinch pots in 15 minutes",
);
assert.equal(stage(all), "ready");
assert.equal(all.constraints, "15 minutes");
assert.equal(
  stage(
    answer(
      start,
      { kind: "rangoli", experience: "I know dots" },
      "I know dots",
    ),
  ),
  "kind",
);
console.log(
  "Interest, prior experience, corrections, topic switches and combined answers passed",
);

import { delegatesChoice, suggestedGoal } from "../frontend/src/learner.ts";
import { isPlaybackEcho } from "../frontend/src/echo.ts";
for (const phrase of [
  "I'm fine with anything, just whatever works.",
  "Anything is fine",
  "You choose",
  "कुछ भी चलेगा",
]) {
  assert.ok(delegatesChoice(phrase));
}
assert.ok(!delegatesChoice("Anything except flowers"));
assert.match(suggestedGoal("Hand embroidery", "en"), /running stitch/);
assert.match(suggestedGoal("Rangoli", "en"), /floor/);
assert.match(suggestedGoal("Pottery", "en"), /pinch pot/);
const prompt =
  "Let’s focus on a running stitch. We’ll start from the basics. Shall we start together?";
assert.ok(
  isPlaybackEcho(
    "We'll start from the basics, shall we start together?",
    prompt,
  ),
);
assert.ok(!isPlaybackEcho("Start", prompt));
assert.ok(!isPlaybackEcho("I'd prefer a different stitch", prompt));
for (const words of [
  "I don't know",
  "I don’t know, you choose",
  "Can you choose for me?",
  "Punar, pick for me",
  "I'm not sure",
  "मुझे नहीं पता",
  "ನನಗೆ ಗೊತ್ತಿಲ್ಲ",
  "எனக்கு தெரியாது",
  "আমি জানি না",
  "મને ખબર નથી",
  "എനിക്കറിയില്ല",
  "मला माहीत नाही",
  "ମୁଁ ଜାଣିନି",
  "ਮੈਨੂੰ ਨਹੀਂ ਪਤਾ",
  "నాకు తెలియదు",
])
  assert.ok(delegatesChoice(words), words);
assert.ok(!delegatesChoice("I don't know how to knit a scarf"));
assert.ok(
  isPlaybackEcho(
    "For this step you need cotton, needles and thread",
    "For this step you need cotton, needle and thread.",
  ),
);
assert.ok(
  !isPlaybackEcho(
    "For this step I already have a needle",
    "For this step you need a needle.",
  ),
);

for (const [request, topic] of [
  ["ನನಗೆ ತೋಟಗಾರಿಕೆ ಕಲಿಯಬೇಕು.", "ತೋಟಗಾರಿಕೆ"],
  ["ನನಗೆ ಬಾಲ್ಕನಿಯಲ್ಲಿ ತೋಟಗಾರಿಕೆ ಕಲಿಯಬೇಕು.", "ಬಾಲ್ಕನಿಯಲ್ಲಿ ತೋಟಗಾರಿಕೆ"],
  ["मुझे रंगोली सीखनी है।", "रंगोली"],
  ["मुझे ऊन की बुनाई सीखना है।", "ऊन की बुनाई"],
])
  assert.equal(justPassion(request), topic);
assert.ok(!justPassion("मुझे रंगोली सीखनी है लेकिन मेरे पास समय कम है।"));
assert.ok(delegatesChoice("नहीं पता, आप ही बताइये।"));
assert.ok(delegatesChoice("ಗೊತ್ತಿಲ್ಲ, ನೀವೇ ಹೇಳಿ."));
