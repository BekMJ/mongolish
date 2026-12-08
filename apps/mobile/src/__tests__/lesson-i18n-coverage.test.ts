import enLesson from "../i18n/locales/en/lesson.json";
import enFeedback from "../i18n/locales/en/feedback.json";
import mnLesson from "../i18n/locales/mn/lesson.json";
import mnFeedback from "../i18n/locales/mn/feedback.json";

interface LocaleObject {
  [key: string]: string | LocaleObject;
}

type LocaleValue = string | LocaleObject;

const hasPath = (source: Record<string, LocaleValue>, path: string): boolean => {
  return path.split(".").every((segment, index, parts) => {
    const parentPath = parts.slice(0, index);
    let cursor: LocaleValue = source;

    for (const item of parentPath) {
      if (typeof cursor !== "object" || cursor === null || !(item in cursor)) {
        return false;
      }
      cursor = (cursor as Record<string, LocaleValue>)[item];
    }

    return typeof cursor === "object" && cursor !== null && segment in cursor;
  });
};

const REQUIRED_LESSON_LISTENING_KEYS = [
  "instructions.listenSelect",
  "audio.instructions",
  "audio.controls.replay",
  "audio.controls.speedToggle",
  "audio.controls.speedNormal",
  "audio.controls.speedSlow",
  "audio.transcriptLabel",
  "audio.errors.missingAsset",
  "audio.errors.playbackUnavailable",
  "transcript.greeting1",
  "transcript.support1",
  "instructions.speakRepeat",
  "prompts.speakingGreeting",
  "reference.speakingGreeting",
  "feedback.hints.speakingGreeting",
  "feedback.reinforcement.speakingGreeting",
  "speaking.referenceLabel",
  "speaking.attempt",
  "speaking.attemptLimitReached",
  "speaking.recordingReady",
  "speaking.permission.prompt",
  "speaking.permission.denied",
  "speaking.permission.unavailable",
  "speaking.actions.requestPermission",
  "speaking.actions.continueWithoutMic",
  "speaking.actions.record",
  "speaking.actions.retryRecording",
];

const REQUIRED_LESSON_EXPLANATION_KEYS = [
  "feedback.explanations.selection.noChoice",
  "feedback.explanations.selection.invalidChoice",
  "feedback.explanations.selection.wrongChoice",
  "feedback.explanations.order.empty",
  "feedback.explanations.order.missingOrExtra",
  "feedback.explanations.order.reversed",
  "feedback.explanations.order.invalidToken",
  "feedback.explanations.order.wrongOrder",
  "feedback.explanations.shortText.empty",
  "feedback.explanations.shortText.caseMismatch",
  "feedback.explanations.shortText.punctuationMismatch",
];

const REQUIRED_SPEAKING_FEEDBACK_KEYS = [
  "speaking.hints.good",
  "speaking.hints.improving",
  "speaking.hints.needsWorkClarity",
  "speaking.hints.needsWorkRhythm",
  "speaking.hints.technicalPermissionDenied",
  "speaking.hints.technicalUnavailable",
  "speaking.hints.technicalTimeout",
  "speaking.hints.technicalError",
  "speaking.hints.fallback",
  "speaking.reinforcement.good",
  "speaking.reinforcement.improving",
  "speaking.explanations.needsWork",
  "speaking.explanations.technical",
];

describe("LOCL-02 and LESS-03 lesson localization coverage", () => {
  const mnLessonLocale = mnLesson as Record<string, LocaleValue>;
  const mnFeedbackLocale = mnFeedback as Record<string, LocaleValue>;
  const enLessonLocale = enLesson as Record<string, LocaleValue>;
  const enFeedbackLocale = enFeedback as Record<string, LocaleValue>;

  it("contains all required Mongolian listening instruction and feedback keys", () => {
    const missingKeys = REQUIRED_LESSON_LISTENING_KEYS.filter(
      (key) => !hasPath(mnLessonLocale, key)
    );

    expect(missingKeys).toEqual([]);
  });

  it("keeps English lesson controls in sync with Mongolian lesson controls", () => {
    const requiredKeys = [
      ...REQUIRED_LESSON_LISTENING_KEYS,
      ...REQUIRED_LESSON_EXPLANATION_KEYS,
      "actions.submit",
      "actions.retry",
      "actions.continue",
      "actions.clear",
      "actions.answer",
      "actions.returnToPath",
      "actions.finishNow",
      "progress.lessonLabel",
      "progress.completedLabel",
      "progress.remaining",
      "progress.nextAction",
      "session.completeScoreSummary",
      "session.completeAccuracySummary",
      "session.completeNextAction",
    ];
    const missingKeys = requiredKeys.filter((key) => !hasPath(enLessonLocale, key));

    expect(missingKeys).toEqual([]);
    expect((enLesson as any).actions.submit).toBe("Submit");
    expect((enLesson as any).speaking.actions.continueWithoutMic).toBe(
      "Continue without microphone"
    );
  });

  it("contains all required Mongolian explanation taxonomy keys", () => {
    const missingKeys = REQUIRED_LESSON_EXPLANATION_KEYS.filter(
      (key) => !hasPath(mnLessonLocale, key)
    );

    expect(missingKeys).toEqual([]);
  });

  it("contains all required Mongolian speaking feedback taxonomy keys", () => {
    const missingKeys = REQUIRED_SPEAKING_FEEDBACK_KEYS.filter(
      (key) => !hasPath(mnFeedbackLocale, key)
    );

    expect(missingKeys).toEqual([]);
  });

  it("keeps English speaking feedback taxonomy in sync with Mongolian", () => {
    const missingKeys = REQUIRED_SPEAKING_FEEDBACK_KEYS.filter(
      (key) => !hasPath(enFeedbackLocale, key)
    );

    expect(missingKeys).toEqual([]);
  });
});
