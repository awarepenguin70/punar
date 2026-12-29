import { useState } from "react";
import * as learner from "./learner";
import { welcome, accepts, declines } from "./welcome";
import { labels, localCommand, type Lang } from "./i18n";
import { isResume } from "./guidance";
import { assistant } from "./api/assistant";
import type { RefObject } from "react";
export function useInterview(
  lang: Lang,
  plan: boolean,
  proposed: RefObject<string>,
  lastReply: RefObject<string>,
  startProfile: (signal: AbortSignal) => Promise<string>,
) {
  const t = labels(lang),
    guideVoice = welcome(lang),
    ask = assistant(lang);
  const [profileDraft, editProfile] = useState(learner.empty);
  const [candidateKind, setCandidateKind] = useState("");
  const [pendingQuestion, setQuestion] = useState("");
  const [typedAnswer, typeAnswer] = useState("");
  const readyToStart = learner.stage(profileDraft) === "ready";
  const resetInterview = () => {
    editProfile(learner.empty);
    setCandidateKind("");
    setQuestion("");
    typeAnswer("");
  };
  function describe(profile: learner.Learner) {
    return learner.stage(profile) === "ready"
      ? learner.summary(profile, lang) +
          " " +
          (plan ? t.replace : guideVoice.start)
      : learner.question(profile, lang);
  }
  function promptLearner(profile: learner.Learner, prompt = describe(profile)) {
    editProfile(profile);
    setQuestion(prompt);
    typeAnswer("");
    proposed.current = "interview";
    return (lastReply.current = prompt);
  }
  async function interview(words: string, signal: AbortSignal) {
    const plain = learner.clean(localCommand(words, lang)).toLowerCase();
    const stage = learner.stage(profileDraft);
    const yes =
      accepts.test(plain) ||
      isResume.test(plain) ||
      /^(start it|let.s do that|yes,? (i.m ready|let.s start|go ahead)|okay,? let.s start|शुरू करें|हाँ शुरू करो)$/.test(
        plain,
      );
    if (/^(repeat|again|say that again|दोबारा|फिर से|ಮತ್ತೆ|மீண்டும்)$/.test(plain))
      return lastReply.current;
    if (yes && stage === "ready" && !candidateKind) return startProfile(signal);
    if (yes && candidateKind) {
      setCandidateKind("");
      return promptLearner({ ...profileDraft, kind: candidateKind });
    }
    if (declines.test(plain)) {
      if (
        stage === "experience" &&
        /^(no|nope|नहीं|ಇಲ್ಲ|இல்லை|না|ના|ഇല്ല|नाही|ନା|ਨਹੀਂ|కాదు)$/.test(plain)
      )
        return promptLearner({ ...profileDraft, experience: words });
      setCandidateKind("");
      return promptLearner({ ...profileDraft, kind: "" }, guideVoice.decline);
    }
    if (yes)
      return promptLearner(profileDraft, pendingQuestion || guideVoice.clarify);
    const name = learner.justPassion(words);
    if (name && name.toLowerCase() === profileDraft.passion.toLowerCase())
      return promptLearner(profileDraft);
    if (name) {
      setCandidateKind("");
      return promptLearner({ ...learner.empty, passion: name });
    }
    try {
      const answer: learner.Answer = await ask(
        "welcome",
        words,
        JSON.stringify({
          ...profileDraft,
          missing: stage,
          last: pendingQuestion.slice(0, 100),
        }),
        signal,
      );
      signal.throwIfAborted();
      setCandidateKind("");
      if (answer.intent === "question" || answer.intent === "suggest") {
        if (answer.intent === "suggest" && stage === "kind")
          setCandidateKind(answer.reply.slice(0, 110));
        return promptLearner(
          profileDraft,
          answer.reply || pendingQuestion || guideVoice.clarify,
        );
      }
      const next = learner.merge(profileDraft, answer, words);
      if (!next.passion) return promptLearner(profileDraft, guideVoice.clarify);
      return promptLearner(next);
    } catch {
      signal.throwIfAborted();
      return promptLearner(
        profileDraft,
        t.tryAgain + " " + (pendingQuestion || guideVoice.clarify),
      );
    }
  }
  return {
    interview,
    promptLearner,
    profileDraft,
    setCandidateKind,
    pendingQuestion,
    typedAnswer,
    typeAnswer,
    readyToStart,
    resetInterview,
  };
}
