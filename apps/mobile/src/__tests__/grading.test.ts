import { ExerciseByType } from "../features/lesson/types/exercise";
import {
  GradeExerciseInput,
  gradeExercise,
} from "../features/lesson/grading/gradeExercise";
import {
  calculateAccuracy,
  evaluateLessonPass,
  summarizeLessonAccuracy,
} from "../features/lesson/grading/accuracy";

const baseExercise = {
  sequenceOrder: 1,
  difficulty: "easy" as const,
  promptKey: "prompts.test",
  instructionKey: "instructions.test",
  hintKey: "feedback.hints.test",
  reinforcementKey: "feedback.reinforcement.test",
};

const multipleChoiceExercise: ExerciseByType<"multiple_choice"> = {
  ...baseExercise,
  id: "exercise-mc",
  type: "multiple_choice",
  choices: [
    { id: "choice-a", labelKey: "choices.a" },
    { id: "choice-b", labelKey: "choices.b" },
  ],
  correctChoiceId: "choice-a",
};

const tapOrderExercise: ExerciseByType<"tap_order"> = {
  ...baseExercise,
  id: "exercise-tap",
  type: "tap_order",
  tokens: [
    { id: "token-1", labelKey: "tokens.one" },
    { id: "token-2", labelKey: "tokens.two" },
    { id: "token-3", labelKey: "tokens.three" },
  ],
  expectedOrder: ["token-1", "token-2", "token-3"],
};

const shortTextExercise: ExerciseByType<"short_text"> = {
  ...baseExercise,
  id: "exercise-short",
  type: "short_text",
  acceptedAnswers: ["hello", "hi"],
};

const listenSelectExercise: ExerciseByType<"listen_select"> = {
  ...baseExercise,
  id: "exercise-listen",
  type: "listen_select",
  audio: {
    assetId: "asset-id",
    transcriptKey: "transcript.hello",
    autoplay: true,
    replayEnabled: true,
    speedOptions: [1, 0.75],
  },
  choices: [
    { id: "listen-a", labelKey: "choices.listenA" },
    { id: "listen-b", labelKey: "choices.listenB" },
  ],
  correctChoiceId: "listen-b",
};

const speakRepeatExercise: ExerciseByType<"speak_repeat"> = {
  ...baseExercise,
  id: "exercise-speak",
  type: "speak_repeat",
  referenceTextKey: "reference.speakingGreeting",
  referenceAudio: {
    assetId: "audio-speaking-greeting-1",
    autoplay: false,
    replayEnabled: true,
    speedOptions: [1, 0.75],
  },
  attemptLimit: 3,
  hintPolicyKey: "speaking.greeting.basic",
};

const grade = (input: Omit<GradeExerciseInput, "attempt" | "stepIndex">) => {
  return gradeExercise({
    ...input,
    attempt: 1,
    stepIndex: 0,
  });
};

describe("LESS-02 deterministic grading contract", () => {
  it("grades multiple-choice answers with hint/reinforcement keys", () => {
    const correct = grade({
      exercise: multipleChoiceExercise,
      answer: "choice-a",
    });
    const incorrect = grade({
      exercise: multipleChoiceExercise,
      answer: "choice-b",
    });

    expect(correct).toEqual({
      isCorrect: true,
      scoreDelta: 1,
      hintKey: null,
      reinforcementKey: "feedback.reinforcement.test",
    });
    expect(incorrect).toEqual({
      isCorrect: false,
      scoreDelta: 0,
      hintKey: "feedback.hints.test",
      reinforcementKey: null,
      explanationKey: "feedback.explanations.selection.wrongChoice",
    });
  });

  it("grades tap-order answers deterministically by sequence equality", () => {
    const correct = grade({
      exercise: tapOrderExercise,
      answer: ["token-1", "token-2", "token-3"],
    });
    const incorrect = grade({
      exercise: tapOrderExercise,
      answer: ["token-1", "token-3", "token-2"],
    });

    expect(correct.isCorrect).toBe(true);
    expect(correct.scoreDelta).toBe(1);
    expect(incorrect.isCorrect).toBe(false);
    expect(incorrect.scoreDelta).toBe(0);
    expect(incorrect.hintKey).toBe("feedback.hints.test");
    expect(incorrect.explanationKey).toBe("feedback.explanations.order.wrongOrder");
  });

  it("grades short-text answers with normalization unless caseSensitive is true", () => {
    const caseInsensitive = grade({
      exercise: shortTextExercise,
      answer: "  HeLLo ",
    });
    const caseSensitive = grade({
      exercise: {
        ...shortTextExercise,
        caseSensitive: true,
      },
      answer: "Hello",
    });

    expect(caseInsensitive.isCorrect).toBe(true);
    expect(caseSensitive.isCorrect).toBe(false);
    expect(caseSensitive.hintKey).toBe("feedback.hints.test");
    expect(caseSensitive.explanationKey).toBe("feedback.explanations.shortText.caseMismatch");
  });

  it("grades declared Cyrillic and romanized Mongolian short-text answers", () => {
    const mongolianShortText: ExerciseByType<"short_text"> = {
      ...shortTextExercise,
      acceptedAnswers: ["Сайн уу"],
      acceptedScriptAnswers: [
        {
          cyrillic: "Сайн уу",
          romanized: "Sain uu",
        },
      ],
    };

    expect(grade({ exercise: mongolianShortText, answer: "Сайн уу" }).isCorrect).toBe(true);
    expect(grade({ exercise: mongolianShortText, answer: "sain uu" }).isCorrect).toBe(true);
  });

  it("does not accept undeclared romanization aliases for Mongolian short text", () => {
    const mongolianShortText: ExerciseByType<"short_text"> = {
      ...shortTextExercise,
      acceptedAnswers: ["Сайн уу"],
    };

    const result = grade({
      exercise: mongolianShortText,
      answer: "Sain uu",
    });

    expect(result.isCorrect).toBe(false);
    expect(result.hintKey).toBe("feedback.hints.test");
  });

  it("grades listen-select answers with the same deterministic contract", () => {
    const result = grade({
      exercise: listenSelectExercise,
      answer: "listen-b",
    });

    expect(result).toEqual({
      isCorrect: true,
      scoreDelta: 1,
      hintKey: null,
      reinforcementKey: "feedback.reinforcement.test",
    });
  });

  it("grades speak-repeat answers using normalized speaking score bands", () => {
    const strongAttempt = grade({
      exercise: speakRepeatExercise,
      answer: {
        status: "recorded",
        attemptIndex: 1,
        recordingUri: "memory://attempt-1",
        durationMs: 2500,
      },
    });
    const permissionDeniedAttempt = grade({
      exercise: speakRepeatExercise,
      answer: {
        status: "permission_denied",
        attemptIndex: 1,
        recordingUri: null,
        durationMs: null,
      },
    });

    expect(strongAttempt).toMatchObject({
      isCorrect: true,
      scoreDelta: 1,
      hintKey: null,
      reinforcementKey: "feedback:speaking.reinforcement.good",
      speakingFeedback: {
        band: "good",
        hintCategory: "clarity",
        reliability: "high",
        source: "heuristic",
      },
    });
    expect(permissionDeniedAttempt).toMatchObject({
      isCorrect: false,
      scoreDelta: 0,
      hintKey: "feedback:speaking.hints.technicalPermissionDenied",
      reinforcementKey: null,
      explanationKey: "feedback:speaking.explanations.technical",
      speakingFeedback: {
        band: "needs_work",
        hintCategory: "technical",
        reliability: "low",
        fallbackReason: "permission_denied",
        source: "fallback",
      },
    });
  });
});

describe("CURR-03 lesson accuracy and pass-threshold helpers", () => {
  it("calculates accuracy deterministically", () => {
    expect(calculateAccuracy(4, 5)).toBe(0.8);
    expect(calculateAccuracy(0, 0)).toBe(0);
  });

  it("summarizes lesson outcomes and evaluates minAccuracy pass threshold", () => {
    const summary = summarizeLessonAccuracy([
      { isCorrect: true },
      { isCorrect: false },
      { isCorrect: true },
      { isCorrect: true },
      { isCorrect: false },
    ]);

    expect(summary).toEqual({
      totalAnswers: 5,
      correctAnswers: 3,
      accuracy: 0.6,
    });
    expect(
      evaluateLessonPass(summary, {
        minAccuracy: 0.6,
      })
    ).toBe(true);
    expect(
      evaluateLessonPass(summary, {
        minAccuracy: 0.8,
      })
    ).toBe(false);
  });
});
