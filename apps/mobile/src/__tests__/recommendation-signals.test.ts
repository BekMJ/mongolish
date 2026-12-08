import { beginnerCourse } from "../features/curriculum/content/beginnerCourse";
import { ProgressionLedger } from "../features/curriculum/progression/progressionLedger";
import { buildRecommendationSignals } from "../features/personalization/signals/recommendationSignals";
import { MistakeLedger } from "../features/personalization/storage/mistakeLedgerStorage";
import { SpeakingAttemptEvent } from "../features/speaking/storage/speakingAttemptStorage";

describe("PERS-01 recommendation signal extraction", () => {
  it("handles sparse inputs and keeps deterministic base progress signals", () => {
    const signals = buildRecommendationSignals({
      course: beginnerCourse,
      progressionLedger: {},
      mistakeLedger: {},
      onboardingIntent: null,
      speakingAttempts: [],
    });

    expect(signals).toHaveLength(beginnerCourse.lessons.length);
    expect(signals[0]).toMatchObject({
      lessonId: beginnerCourse.lessons[0].id,
      mistakeScore: 0,
      intentScore: 0,
      progressScore: 4,
      speakingScore: 0,
      totalScore: 4,
      reasonTags: ["progress"],
    });
    expect(signals[signals.length - 1]).toMatchObject({
      lessonId: beginnerCourse.lessons[signals.length - 1].id,
      totalScore: 4,
      reasonTags: ["progress"],
    });
  });

  it("derives stable multi-signal scoring from mistake, intent, progression, and speaking history", () => {
    const progressionLedger: ProgressionLedger = {
      "lesson-greetings-hello": {
        attempts: 2,
        bestAccuracy: 0.62,
        passed: false,
        completedAt: "2026-03-10T03:00:00.000Z",
      },
      "lesson-routine-start": {
        attempts: 2,
        bestAccuracy: 0.92,
        passed: true,
        completedAt: "2026-03-10T03:10:00.000Z",
      },
    };
    const mistakeLedger: MistakeLedger = {
      "lesson-greetings-hello": {
        lessonId: "lesson-greetings-hello",
        totalMistakes: 5,
        lastMistakeAt: "2026-03-10T03:11:00.000Z",
        byExerciseType: {
          multiple_choice: 3,
          speak_repeat: 2,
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
        hintCategory: "clarity",
        reliability: "medium",
        source: "heuristic",
        numericScore: 39,
        hintPolicyKey: "speaking.hints.clarity",
        recordingUri: null,
        durationMs: 1500,
        capturedAt: "2026-03-10T03:12:00.000Z",
      },
      {
        attemptId: "lesson-greetings-hello:speak-1:2",
        lessonId: "lesson-greetings-hello",
        promptId: "lesson.prompts.greetingsHello.speakPrompt",
        exerciseId: "speak-1",
        attempt: 2,
        status: "recorded",
        band: "needs_work",
        hintCategory: "rhythm",
        reliability: "medium",
        source: "heuristic",
        numericScore: 42,
        hintPolicyKey: "speaking.hints.rhythm",
        recordingUri: null,
        durationMs: 1550,
        capturedAt: "2026-03-10T03:13:00.000Z",
      },
    ];

    const firstSignals = buildRecommendationSignals({
      course: beginnerCourse,
      progressionLedger,
      mistakeLedger,
      onboardingIntent: {
        selected_intents: ["daily_conversation", "travel"],
        intent_skipped: false,
        captured_at: "2026-03-10T03:05:00.000Z",
      },
      speakingAttempts,
    });
    const secondSignals = buildRecommendationSignals({
      course: beginnerCourse,
      progressionLedger,
      mistakeLedger,
      onboardingIntent: {
        selected_intents: ["daily_conversation", "travel"],
        intent_skipped: false,
        captured_at: "2026-03-10T03:05:00.000Z",
      },
      speakingAttempts,
    });

    const helloSignal = firstSignals.find((signal) => signal.lessonId === "lesson-greetings-hello");
    const routineStartSignal = firstSignals.find((signal) => signal.lessonId === "lesson-routine-start");

    expect(helloSignal).toMatchObject({
      lessonId: "lesson-greetings-hello",
      mistakeScore: 50,
      intentScore: 10,
      progressScore: 6,
      speakingScore: 6,
      totalScore: 72,
      reasonTags: ["mistake", "intent", "progress", "speaking"],
    });
    expect(routineStartSignal).toMatchObject({
      lessonId: "lesson-routine-start",
      mistakeScore: 0,
      intentScore: 8,
      progressScore: 0,
      speakingScore: 0,
      totalScore: 8,
      reasonTags: ["intent"],
    });
    expect(secondSignals).toEqual(firstSignals);
  });
});
