import {
  continueAfterFeedback,
  createLessonSessionState,
  getCurrentExercise,
  retryExercise,
  submitExerciseAnswer,
} from "../features/lesson/runtime/lessonEngine";
import { buildSeedLessonPayload } from "../features/lesson/content/seedLessonCatalog";
import { createLessonLatencyTracker } from "../features/lesson/performance/lessonLatencyTracker";
import { ExerciseAnswer, LessonExercise } from "../features/lesson/types/exercise";

const payload = buildSeedLessonPayload({
  lessonId: "engine-contract-lesson",
  titleKey: "curriculum.lessons.greetingsHello.title",
  objectiveKey: "curriculum.objectives.greetingsHello",
});

const getWrongAnswer = (exercise: LessonExercise): ExerciseAnswer => {
  switch (exercise.type) {
    case "grammar_tip":
      return exercise.checkChoices.find((choice) => choice.id !== exercise.correctChoiceId)?.id ?? "";
    case "multiple_choice":
    case "listen_select":
      return exercise.choices.find((choice) => choice.id !== exercise.correctChoiceId)?.id ?? "";
    case "tap_order":
      return [...exercise.expectedOrder].reverse();
    case "short_text":
    case "listen_type":
    case "guided_writing":
    case "conversation_reply":
      return "__wrong__";
    case "speak_repeat":
      return {
        status: "unavailable",
        attemptIndex: 1,
        recordingUri: null,
        durationMs: null,
      };
    default:
      return "";
  }
};

describe("LESS-02 lesson engine progress/score/feedback/continue/retry contract", () => {
  it("updates progress and score immediately on correct submit before continue", () => {
    let state = createLessonSessionState(payload);
    const firstExercise = getCurrentExercise(state);

    expect(firstExercise?.type).toBe("grammar_tip");
    expect(state.completedSteps).toBe(0);
    expect(state.score).toBe(0);

    state = submitExerciseAnswer(state, "choice-engine-contract-lesson-grammar-correct");

    expect(state.status).toBe("feedback");
    expect(state.stepIndex).toBe(0);
    expect(state.completedSteps).toBe(1);
    expect(state.score).toBe(1);
    expect(state.feedback?.isCorrect).toBe(true);

    const blockedSubmit = submitExerciseAnswer(state, "choice-engine-contract-lesson-grammar-distractor-1");

    expect(blockedSubmit).toBe(state);

    state = continueAfterFeedback(state);

    expect(state.status).toBe("in_progress");
    expect(state.stepIndex).toBe(1);
    expect(state.completedSteps).toBe(1);
    expect(state.score).toBe(1);
  });

  it("keeps score and progress unchanged on wrong submit and allows retry", () => {
    let state = createLessonSessionState(payload);

    state = submitExerciseAnswer(state, getWrongAnswer(getCurrentExercise(state)!));

    expect(state.status).toBe("feedback");
    expect(state.feedback?.isCorrect).toBe(false);
    expect(state.feedback?.hintKey).toBeTruthy();
    expect(state.score).toBe(0);
    expect(state.completedSteps).toBe(0);

    state = retryExercise(state);

    expect(state.status).toBe("in_progress");
    expect(state.feedback).toBeNull();
    expect(state.stepIndex).toBe(0);
    expect(state.score).toBe(0);
    expect(state.completedSteps).toBe(0);
  });

  it("does not inflate progress/score when continuing after wrong feedback across the full lesson", () => {
    let state = createLessonSessionState(payload);
    const totalExercises = payload.exercises.length;

    for (let index = 0; index < totalExercises; index += 1) {
      const exercise = getCurrentExercise(state);
      if (!exercise) {
        throw new Error("Expected exercise while lesson is in progress.");
      }

      state = submitExerciseAnswer(state, getWrongAnswer(exercise));
      expect(state.feedback?.isCorrect).toBe(false);
      state = continueAfterFeedback(state);
    }

    expect(state.status).toBe("completed");
    expect(state.score).toBe(0);
    expect(state.completedSteps).toBe(0);
  });

  it("records a latency boundary when continue reaches the next ready exercise state", () => {
    let nowMs = 1000;
    const tracker = createLessonLatencyTracker({
      now: () => nowMs,
    });
    let state = createLessonSessionState(payload);

    state = submitExerciseAnswer(state, "choice-engine-contract-lesson-grammar-correct");
    tracker.begin("nextExerciseReadyMs", "continue-step-0");

    nowMs += 280;
    state = continueAfterFeedback(state);
    const elapsedMs = tracker.end("nextExerciseReadyMs", "continue-step-0");

    expect(elapsedMs).toBe(280);
    expect(state.status).toBe("in_progress");
    expect(state.stepIndex).toBe(1);
    expect(tracker.getSnapshot().nextExerciseReadyMs.sampleCount).toBe(1);
  });
});
