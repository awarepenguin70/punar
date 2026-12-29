import { catalog } from "./catalog";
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
      /^(?:(?:yes|yeah|yep|okay|ok|sure|please)[, ]+)*(?:yeah|yep|yes|sure|okay|ok|go ahead|let.s (?:go|begin|start|do it)|start(?: the lesson| now)?|sounds good|that works)(?:[, ]+please)?$/.test(
        plain,
      ) ||
      accepts.test(plain) ||
      isResume.test(plain) ||
      /^(start it|let.s do that|yes,? (i.m ready|let.s start|go ahead)|okay,? let.s start|शुरू करें|(?:हाँ|हां|जी)[, ]+शुरू (?:करो|करें|कीजिए)|ಹೌದು[, ]+ಶುರು ಮಾಡಿ)$/.test(
        plain,
      );
    if (learner.isRepeat(plain)) return lastReply.current;
    if (yes && stage === "ready" && !candidateKind) return startProfile(signal);
    if (yes && candidateKind) {
      setCandidateKind("");
      return promptLearner({ ...profileDraft, kind: candidateKind });
    }
    const unsure = learner.delegatesChoice(words);
    if (stage === "passion" && unsure) {
      const passion = catalog(lang)[2].hobby.name;
      const kind = learner.suggestedGoal(passion, lang);
      const draft = { ...learner.empty, passion, kind };
      return promptLearner(
        draft,
        (lang === "en" ? "How about " + kind + "? " : kind + ". ") +
          learner.question(draft, lang),
      );
    }
    if (stage === "kind" && unsure) {
      setCandidateKind("");
      return promptLearner({
        ...profileDraft,
        kind: learner.suggestedGoal(profileDraft.passion, lang),
      });
    }
    if (
      stage === "experience" &&
      /^(?:it.s (?:my |the )?|my )?first time$|^(?:i.m a |i am a )?beginner$|^(?:nothing|never|not yet|nothing yet|no experience|no,? never|पहली बार)$/.test(
        plain,
      )
    )
      return promptLearner({ ...profileDraft, experience: plain });
    if (stage === "experience" && unsure)
      return promptLearner({ ...profileDraft, experience: t.begin });
    if (stage === "experience" && yes) {
      if (
        yes &&
        lang === "en" &&
        pendingQuestion.startsWith("Have you tried this before?")
      )
        return promptLearner({
          ...profileDraft,
          experience: "Tried it before",
        });
      return promptLearner(
        profileDraft,
        lang === "en"
          ? "Have you tried this before? You can say ‘first time’ or tell me what you’ve done."
          : learner.question(profileDraft, lang),
      );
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
    // Don't replay the full proposal when the learner hasn't changed it.
    const clarifyStart = (profile = profileDraft) =>
      promptLearner(
        profile,
        lang === "en"
          ? "Say ‘start’ to begin, or tell me what you’d like to change."
          : plan
            ? t.replace
            : guideVoice.start,
      );
    if (stage === "ready" && unsure) return clarifyStart();
    const name = learner.justPassion(words);
    if (name && name.toLowerCase() === profileDraft.passion.toLowerCase())
      return stage === "ready" ? clarifyStart() : promptLearner(profileDraft);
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
          answer.reply ||
            (stage === "ready" ? guideVoice.start : guideVoice.clarify),
        );
      }
      const next = learner.merge(profileDraft, answer, words);
      if (!next.passion) return promptLearner(profileDraft, guideVoice.clarify);
      if (
        stage === "ready" &&
        next.kind === profileDraft.kind &&
        next.passion === profileDraft.passion &&
        next.experience === profileDraft.experience
      ) {
        return clarifyStart(next);
      }
      return promptLearner(next);
    } catch {
      signal.throwIfAborted();
      return promptLearner(
        profileDraft,
        t.tryAgain +
          " " +
          (stage === "ready"
            ? guideVoice.start
            : stage === "passion"
              ? guideVoice.clarify
              : learner.question(profileDraft, lang)),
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
