import {
  buildSharedPersonalizationState,
  buildUnsyncedSharedPersonalizationState,
  createEmptySharedPersonalizationState,
  mergeSharedPersonalizationStates,
} from "../features/personalization/storage/sharedPersonalizationState";
import type { MistakeLedger } from "../features/personalization/storage/mistakeLedgerStorage";
import type { SpeakingAttemptEvent } from "../features/speaking/storage/speakingAttemptStorage";

describe("SYNC-02 shared personalization state", () => {
  it("builds a deterministic lesson-level recommendation payload from raw signals", () => {
    const mistakeLedger: MistakeLedger = {
      "lesson-greetings-hello": {
        lessonId: "lesson-greetings-hello",
        totalMistakes: 3,
        lastMistakeAt: "2026-04-08T09:00:00.000Z",
        byExerciseType: {
          multiple_choice: 2,
          speak_repeat: 1,
        },
        recentHintKeys: [
          "feedback.explanations.selection.wrongChoice",
          "feedback.explanations.selection.wrongChoice",
          "feedback.explanations.speaking.clarity",
        ],
      },
    };
    const speakingAttempts: SpeakingAttemptEvent[] = [
      {
        attemptId: "attempt-1",
        lessonId: "lesson-greetings-hello",
        promptId: "prompt-1",
        exerciseId: "exercise-1",
        attempt: 1,
        status: "recorded",
        band: "needs_work",
        hintCategory: "clarity",
        reliability: "medium",
        source: "heuristic",
        numericScore: 39,
        hintPolicyKey: "speaking.hints.clarity",
        recordingUri: null,
        durationMs: 1200,
        capturedAt: "2026-04-08T09:05:00.000Z",
      },
      {
        attemptId: "attempt-2",
        lessonId: "lesson-greetings-hello",
        promptId: "prompt-1",
        exerciseId: "exercise-1",
        attempt: 2,
        status: "recorded",
        band: "good",
        hintCategory: "rhythm",
        reliability: "high",
        source: "heuristic",
        numericScore: 82,
        hintPolicyKey: "speaking.hints.rhythm",
        recordingUri: null,
        durationMs: 1180,
        capturedAt: "2026-04-08T09:06:00.000Z",
      },
    ];

    expect(
      buildSharedPersonalizationState({
        mistakeLedger,
        speakingAttempts,
      })
    ).toEqual({
      version: 1,
      updatedAt: "2026-04-08T09:05:00.000Z",
      lessons: {
        "lesson-greetings-hello": {
          lessonId: "lesson-greetings-hello",
          learningDirectionId: "mn_to_en" as const,
          totalMistakes: 3,
          lastMistakeAt: "2026-04-08T09:00:00.000Z",
          byExerciseType: {
            multiple_choice: 2,
            speak_repeat: 1,
          },
          recentHintKeys: [
            "feedback.explanations.selection.wrongChoice",
            "feedback.explanations.speaking.clarity",
          ],
          needsWorkSpeakingAttempts: 1,
          lastNeedsWorkAt: "2026-04-08T09:05:00.000Z",
        },
      },
    });
  });

  it("computes unsynced deltas without double-counting confirmed shared history", () => {
    const confirmedState = {
      version: 1 as const,
      updatedAt: "2026-04-08T10:00:00.000Z",
      lessons: {
        "lesson-greetings-hello": {
          lessonId: "lesson-greetings-hello",
          learningDirectionId: "mn_to_en" as const,
          totalMistakes: 3,
          lastMistakeAt: "2026-04-08T10:00:00.000Z",
          byExerciseType: {
            multiple_choice: 3,
          },
          recentHintKeys: ["feedback.explanations.selection.wrongChoice"],
          needsWorkSpeakingAttempts: 1,
          lastNeedsWorkAt: "2026-04-08T10:00:00.000Z",
        },
      },
    };
    const localState = {
      version: 1 as const,
      updatedAt: "2026-04-08T10:20:00.000Z",
      lessons: {
        "lesson-greetings-hello": {
          lessonId: "lesson-greetings-hello",
          learningDirectionId: "mn_to_en" as const,
          totalMistakes: 4,
          lastMistakeAt: "2026-04-08T10:20:00.000Z",
          byExerciseType: {
            multiple_choice: 3,
            speak_repeat: 1,
          },
          recentHintKeys: [
            "feedback.explanations.speaking.clarity",
            "feedback.explanations.selection.wrongChoice",
          ],
          needsWorkSpeakingAttempts: 2,
          lastNeedsWorkAt: "2026-04-08T10:20:00.000Z",
        },
      },
    };

    const delta = buildUnsyncedSharedPersonalizationState(localState, confirmedState);
    const merged = mergeSharedPersonalizationStates(confirmedState, delta);

    expect(delta).toEqual({
      version: 1,
      updatedAt: "2026-04-08T10:20:00.000Z",
      lessons: {
        "lesson-greetings-hello": {
          lessonId: "lesson-greetings-hello",
          learningDirectionId: "mn_to_en" as const,
          totalMistakes: 1,
          lastMistakeAt: "2026-04-08T10:20:00.000Z",
          byExerciseType: {
            speak_repeat: 1,
          },
          recentHintKeys: [
            "feedback.explanations.speaking.clarity",
            "feedback.explanations.selection.wrongChoice",
          ],
          needsWorkSpeakingAttempts: 1,
          lastNeedsWorkAt: "2026-04-08T10:20:00.000Z",
        },
      },
    });
    expect(merged).toEqual(localState);
    expect(
      mergeSharedPersonalizationStates(
        createEmptySharedPersonalizationState(),
        delta
      )
    ).toEqual(delta);
  });

  it("keeps same lesson history separate when learning directions differ", () => {
    const left = buildSharedPersonalizationState({
      learningDirectionId: "mn_to_en",
      mistakeLedger: {
        "lesson-shared-id": {
          lessonId: "lesson-shared-id",
          totalMistakes: 1,
          lastMistakeAt: "2026-04-08T10:00:00.000Z",
          byExerciseType: {
            multiple_choice: 1,
          },
          recentHintKeys: ["feedback.mn"],
        },
      },
      speakingAttempts: [],
    });
    const right = buildSharedPersonalizationState({
      learningDirectionId: "en_to_mn",
      mistakeLedger: {
        "lesson-shared-id": {
          lessonId: "lesson-shared-id",
          totalMistakes: 2,
          lastMistakeAt: "2026-04-08T11:00:00.000Z",
          byExerciseType: {
            short_text: 2,
          },
          recentHintKeys: ["feedback.en"],
        },
      },
      speakingAttempts: [],
    });

    const merged = mergeSharedPersonalizationStates(left, right);

    expect(Object.keys(merged.lessons).sort()).toEqual([
      "en_to_mn:lesson-shared-id",
      "mn_to_en:lesson-shared-id",
    ]);
    expect(merged.lessons["mn_to_en:lesson-shared-id"]?.learningDirectionId).toBe("mn_to_en");
    expect(merged.lessons["en_to_mn:lesson-shared-id"]?.learningDirectionId).toBe("en_to_mn");
  });

  it("preserves direction metadata when merging a right-only state", () => {
    const right = buildSharedPersonalizationState({
      learningDirectionId: "en_to_mn",
      mistakeLedger: {
        "lesson-right-only": {
          lessonId: "lesson-right-only",
          totalMistakes: 1,
          lastMistakeAt: "2026-04-08T11:00:00.000Z",
          byExerciseType: {
            short_text: 1,
          },
          recentHintKeys: ["feedback.en"],
        },
      },
      speakingAttempts: [],
    });

    const merged = mergeSharedPersonalizationStates(
      createEmptySharedPersonalizationState(),
      right
    );

    expect(merged.lessons["lesson-right-only"]?.learningDirectionId).toBe("en_to_mn");
  });
});
