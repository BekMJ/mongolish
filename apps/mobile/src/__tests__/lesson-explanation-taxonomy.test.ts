import { ExerciseByType } from "../features/lesson/types/exercise";
import { GradeExerciseInput, gradeExercise } from "../features/lesson/grading/gradeExercise";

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
  id: "exercise-mc-taxonomy",
  type: "multiple_choice",
  choices: [
    { id: "choice-a", labelKey: "choices.a" },
    { id: "choice-b", labelKey: "choices.b" },
  ],
  correctChoiceId: "choice-a",
};

const tapOrderExercise: ExerciseByType<"tap_order"> = {
  ...baseExercise,
  id: "exercise-order-taxonomy",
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
  id: "exercise-short-taxonomy",
  type: "short_text",
  acceptedAnswers: ["hello!"],
  caseSensitive: true,
};

const grade = (input: Omit<GradeExerciseInput, "attempt" | "stepIndex">) => {
  return gradeExercise({
    ...input,
    attempt: 1,
    stepIndex: 0,
  });
};

describe("LESS-03 deterministic wrong-answer explanation taxonomy", () => {
  it("maps multiple-choice errors to stable selection explanation keys", () => {
    expect(grade({ exercise: multipleChoiceExercise, answer: "" }).explanationKey).toBe(
      "feedback.explanations.selection.noChoice"
    );
    expect(grade({ exercise: multipleChoiceExercise, answer: "choice-missing" }).explanationKey).toBe(
      "feedback.explanations.selection.invalidChoice"
    );
    expect(grade({ exercise: multipleChoiceExercise, answer: "choice-b" }).explanationKey).toBe(
      "feedback.explanations.selection.wrongChoice"
    );
  });

  it("maps tap-order errors to deterministic taxonomy categories", () => {
    expect(grade({ exercise: tapOrderExercise, answer: [] }).explanationKey).toBe(
      "feedback.explanations.order.empty"
    );
    expect(grade({ exercise: tapOrderExercise, answer: ["token-3", "token-2", "token-1"] }).explanationKey).toBe(
      "feedback.explanations.order.reversed"
    );
    expect(grade({ exercise: tapOrderExercise, answer: ["token-1", "token-2"] }).explanationKey).toBe(
      "feedback.explanations.order.missingOrExtra"
    );
  });

  it("maps short-text empty, case mismatch, and punctuation mismatch patterns", () => {
    expect(grade({ exercise: shortTextExercise, answer: "   " }).explanationKey).toBe(
      "feedback.explanations.shortText.empty"
    );
    expect(grade({ exercise: shortTextExercise, answer: "HELLO!" }).explanationKey).toBe(
      "feedback.explanations.shortText.caseMismatch"
    );
    expect(grade({ exercise: shortTextExercise, answer: "hello" }).explanationKey).toBe(
      "feedback.explanations.shortText.punctuationMismatch"
    );
  });

  it("falls back safely to hint-only feedback when no taxonomy match exists", () => {
    const uncategorized = grade({
      exercise: {
        ...shortTextExercise,
        acceptedAnswers: ["good morning"],
      },
      answer: "good evening",
    });

    expect(uncategorized.isCorrect).toBe(false);
    expect(uncategorized.hintKey).toBe("feedback.hints.test");
    expect(uncategorized.explanationKey).toBeUndefined();
  });

  it("returns the same explanation key for identical incorrect submissions", () => {
    const first = grade({ exercise: multipleChoiceExercise, answer: "choice-b" });
    const second = grade({ exercise: multipleChoiceExercise, answer: "choice-b" });

    expect(first.explanationKey).toBe("feedback.explanations.selection.wrongChoice");
    expect(second.explanationKey).toBe(first.explanationKey);
  });
});
