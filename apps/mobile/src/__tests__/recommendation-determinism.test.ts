import { beginnerCourse } from "../features/curriculum/content/beginnerCourse";
import { ProgressionLedger } from "../features/curriculum/progression/progressionLedger";
import { selectPracticeRecommendations } from "../features/personalization/selectors/recommendationSelectors";
import { buildRecommendationSignals } from "../features/personalization/signals/recommendationSignals";
import { MistakeLedger } from "../features/personalization/storage/mistakeLedgerStorage";
import { SpeakingAttemptEvent } from "../features/speaking/storage/speakingAttemptStorage";

const buildRecommendationQueue = (input: {
  progressionLedger: ProgressionLedger;
  mistakeLedger: MistakeLedger;
  speakingAttempts: SpeakingAttemptEvent[];
}) => {
  const signals = buildRecommendationSignals({
    course: beginnerCourse,
    progressionLedger: input.progressionLedger,
    mistakeLedger: input.mistakeLedger,
    onboardingIntent: {
      selected_intents: ["travel", "work_tech"],
      intent_skipped: false,
      captured_at: "2026-03-10T08:00:00.000Z",
    },
    speakingAttempts: input.speakingAttempts,
  });

  return selectPracticeRecommendations({
    course: beginnerCourse,
    progressionLedger: input.progressionLedger,
    signals,
    limit: 3,
  });
};

describe("PERS-03 recommendation determinism", () => {
  it("returns identical top recommendations across repeated runs", () => {
    const progressionLedger: ProgressionLedger = {
      "lesson-greetings-hello": {
        attempts: 3,
        bestAccuracy: 0.74,
        passed: false,
        completedAt: "2026-03-10T08:01:00.000Z",
      },
      "lesson-greetings-questions": {
        attempts: 2,
        bestAccuracy: 0.82,
        passed: true,
        completedAt: "2026-03-10T08:02:00.000Z",
      },
    };
    const mistakeLedger: MistakeLedger = {
      "lesson-greetings-hello": {
        lessonId: "lesson-greetings-hello",
        totalMistakes: 3,
        lastMistakeAt: "2026-03-10T08:03:00.000Z",
        byExerciseType: {
          multiple_choice: 2,
          speak_repeat: 1,
        },
        recentHintKeys: ["feedback.explanations.selection.wrongChoice"],
      },
      "lesson-routine-support": {
        lessonId: "lesson-routine-support",
        totalMistakes: 2,
        lastMistakeAt: "2026-03-10T08:04:00.000Z",
        byExerciseType: {
          tap_order: 2,
        },
        recentHintKeys: ["feedback.explanations.order.wrongOrder"],
      },
    };
    const speakingAttempts: SpeakingAttemptEvent[] = [
      {
        attemptId: "lesson-greetings-hello:speak-1:1",
        lessonId: "lesson-greetings-hello",
        promptId: "lesson.prompts.greetingsHello.speakPrompt",
        exerciseId: "speak-1",
        attempt: 1,
        status: "recorded",
        band: "needs_work",
        hintCategory: "clarity",
        reliability: "medium",
        source: "heuristic",
        numericScore: 41,
        hintPolicyKey: "speaking.hints.clarity",
        recordingUri: null,
        durationMs: 1400,
        capturedAt: "2026-03-10T08:05:00.000Z",
      },
      {
        attemptId: "lesson-routine-support:speak-2:1",
        lessonId: "lesson-routine-support",
        promptId: "lesson.prompts.routineSupport.speakPrompt",
        exerciseId: "speak-2",
        attempt: 1,
        status: "recorded",
        band: "needs_work",
        hintCategory: "rhythm",
        reliability: "medium",
        source: "heuristic",
        numericScore: 38,
        hintPolicyKey: "speaking.hints.rhythm",
        recordingUri: null,
        durationMs: 1350,
        capturedAt: "2026-03-10T08:06:00.000Z",
      },
    ];

    const baseline = buildRecommendationQueue({
      progressionLedger,
      mistakeLedger,
      speakingAttempts,
    });

    for (let iteration = 0; iteration < 8; iteration += 1) {
      expect(
        buildRecommendationQueue({
          progressionLedger,
          mistakeLedger,
          speakingAttempts,
        })
      ).toEqual(baseline);
    }
  });

  it("keeps ranking stable when signal and speaking input order is permuted", () => {
    const progressionLedger: ProgressionLedger = {
      "lesson-greetings-hello": {
        attempts: 2,
        bestAccuracy: 0.79,
        passed: false,
        completedAt: "2026-03-10T08:10:00.000Z",
      },
    };
    const mistakeLedger: MistakeLedger = {
      "lesson-greetings-hello": {
        lessonId: "lesson-greetings-hello",
        totalMistakes: 4,
        lastMistakeAt: "2026-03-10T08:11:00.000Z",
        byExerciseType: {
          multiple_choice: 4,
        },
        recentHintKeys: ["feedback.explanations.selection.wrongChoice"],
      },
    };
    const speakingAttempts: SpeakingAttemptEvent[] = [
      {
        attemptId: "lesson-greetings-hello:speak-1:1",
        lessonId: "lesson-greetings-hello",
        promptId: "lesson.prompts.greetingsHello.speakPrompt",
        exerciseId: "speak-1",
        attempt: 1,
        status: "recorded",
        band: "needs_work",
        hintCategory: "technical",
        reliability: "low",
        source: "fallback",
        fallbackReason: "timeout",
        numericScore: 0,
        hintPolicyKey: "speaking.hints.technical",
        recordingUri: null,
        durationMs: null,
        capturedAt: "2026-03-10T08:12:00.000Z",
      },
      {
        attemptId: "lesson-greetings-hello:speak-1:2",
        lessonId: "lesson-greetings-hello",
        promptId: "lesson.prompts.greetingsHello.speakPrompt",
        exerciseId: "speak-1",
        attempt: 2,
        status: "recorded",
        band: "needs_work",
        hintCategory: "clarity",
        reliability: "medium",
        source: "heuristic",
        numericScore: 45,
        hintPolicyKey: "speaking.hints.clarity",
        recordingUri: null,
        durationMs: 1500,
        capturedAt: "2026-03-10T08:13:00.000Z",
      },
    ];

    const baselineSignals = buildRecommendationSignals({
      course: beginnerCourse,
      progressionLedger,
      mistakeLedger,
      onboardingIntent: {
        selected_intents: ["travel"],
        intent_skipped: false,
        captured_at: "2026-03-10T08:14:00.000Z",
      },
      speakingAttempts,
    });
    const permutedSignals = [...baselineSignals].reverse();
    const permutedSpeakingAttempts = [...speakingAttempts].reverse();

    const baseline = selectPracticeRecommendations({
      course: beginnerCourse,
      progressionLedger,
      signals: baselineSignals,
      limit: 3,
    });
    const reorderedSignalResult = selectPracticeRecommendations({
      course: beginnerCourse,
      progressionLedger,
      signals: permutedSignals,
      limit: 3,
    });
    const reorderedSpeakingResult = selectPracticeRecommendations({
      course: beginnerCourse,
      progressionLedger,
      signals: buildRecommendationSignals({
        course: beginnerCourse,
        progressionLedger,
        mistakeLedger,
        onboardingIntent: {
          selected_intents: ["travel"],
          intent_skipped: false,
          captured_at: "2026-03-10T08:14:00.000Z",
        },
        speakingAttempts: permutedSpeakingAttempts,
      }),
      limit: 3,
    });

    expect(reorderedSignalResult).toEqual(baseline);
    expect(reorderedSpeakingResult).toEqual(baseline);
  });
});
