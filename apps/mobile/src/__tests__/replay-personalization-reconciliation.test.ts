import {
  appendOfflineOperation,
  type OfflineOperationLogStorage,
} from "../features/offline/ops/offlineOperationLogStorage";
import { readProgressionLedger } from "../features/curriculum/progression/progressionLedger";
import {
  createDefaultHabitPreferences,
  readHabitPreferences,
} from "../features/habits/storage/habitPreferencesStorage";
import { readMistakeLedger } from "../features/personalization/storage/mistakeLedgerStorage";
import { readSpeakingAttemptEvents } from "../features/speaking/storage/speakingAttemptStorage";
import {
  createEmptySyncSnapshot,
  createSyncAdapter,
} from "../features/sync/adapters/syncAdapter";
import { replayPendingOfflineOperations } from "../features/sync/orchestration/offlineReplayOrchestrator";
import { runSyncReconciliation } from "../features/sync/orchestration/syncReconciliation";
import { recordSuccessfulSync } from "../features/sync/storage/syncStateStorage";

const createMemoryStorage = () => {
  const store = new Map<string, string>();

  return {
    getItem: async (key: string) => store.get(key) ?? null,
    setItem: async (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: async (key: string) => {
      store.delete(key);
    },
  };
};

describe("RELY-01 replay and reconciliation hardening", () => {
  it("semantically replays richer queued operations into canonical local stores", async () => {
    const operationStorage = createMemoryStorage();
    const progressionStorage = createMemoryStorage();
    const habitStorage = createMemoryStorage();
    const mistakeLedgerStorage = createMemoryStorage();
    const speakingAttemptStorage = createMemoryStorage();

    await appendOfflineOperation(
      {
        opId: "offline-op:progress:semantic",
        userId: "user-semantic",
        type: "lesson_progress",
        payload: {
          lessonId: "lesson-semantic",
          record: {
            attempts: 3,
            bestAccuracy: 0.9,
            passed: true,
            completedAt: "2026-04-08T11:00:00.000Z",
          },
        },
      },
      operationStorage,
      "2026-04-08T11:00:00.000Z"
    );
    await appendOfflineOperation(
      {
        opId: "offline-op:speaking:semantic",
        userId: "user-semantic",
        type: "speaking_attempt",
        payload: {
          event: {
            attemptId: "attempt-semantic",
            lessonId: "lesson-semantic",
            promptId: "prompt-semantic",
            exerciseId: "exercise-speaking",
            attempt: 1,
            status: "recorded",
            band: "needs_work",
            hintCategory: "clarity",
            reliability: "high",
            source: "provider",
            numericScore: 63,
            hintPolicyKey: "hint.speaking.semantic",
            recordingUri: null,
            durationMs: 1200,
            capturedAt: "2026-04-08T11:01:00.000Z",
          },
        },
      },
      operationStorage,
      "2026-04-08T11:01:00.000Z"
    );
    await appendOfflineOperation(
      {
        opId: "offline-op:mistake:semantic",
        userId: "user-semantic",
        type: "mistake_event",
        payload: {
          eventId: "mistake-semantic",
          lessonId: "lesson-semantic",
          exerciseType: "listen_select",
          hintKey: "hint.semantic.listen",
          capturedAt: "2026-04-08T11:02:00.000Z",
        },
      },
      operationStorage,
      "2026-04-08T11:02:00.000Z"
    );
    await appendOfflineOperation(
      {
        opId: "offline-op:habit:semantic",
        userId: "user-semantic",
        type: "habit_preferences",
        payload: {
          preferences: {
            ...createDefaultHabitPreferences(),
            goal: {
              activeLessonsPerDay: 4,
              activeEffectiveFromDayKey: "2026-04-08",
              pendingLessonsPerDay: null,
              pendingEffectiveFromDayKey: null,
            },
            updatedAt: "2026-04-08T11:03:00.000Z",
          },
        },
      },
      operationStorage,
      "2026-04-08T11:03:00.000Z"
    );

    const result = await replayPendingOfflineOperations({
      userId: "user-semantic",
      operationStorage,
      progressionStorage,
      habitStorage,
      mistakeLedgerStorage,
      speakingAttemptStorage,
      now: () => "2026-04-08T11:04:00.000Z",
    });

    expect(result).toEqual({
      status: "replayed",
      attempted: 4,
      replayed: 4,
      failed: 0,
      pending: 0,
      replayedByType: {
        lesson_progress: 1,
        speaking_attempt: 1,
        mistake_event: 1,
        habit_preferences: 1,
      },
      failedOperationType: null,
      failedOperationId: null,
    });

    await expect(readProgressionLedger(progressionStorage)).resolves.toMatchObject({
      "lesson-semantic": {
        attempts: 3,
        bestAccuracy: 0.9,
        passed: true,
      },
    });
    await expect(readHabitPreferences(habitStorage)).resolves.toMatchObject({
      goal: {
        activeLessonsPerDay: 4,
      },
    });
    await expect(readMistakeLedger(mistakeLedgerStorage)).resolves.toMatchObject({
      "lesson-semantic": {
        totalMistakes: 1,
        byExerciseType: {
          listen_select: 1,
        },
      },
    });
    await expect(readSpeakingAttemptEvents(speakingAttemptStorage)).resolves.toEqual([
      expect.objectContaining({
        attemptId: "attempt-semantic",
        lessonId: "lesson-semantic",
        band: "needs_work",
      }),
    ]);
  });

  it("does not double count replayed personalization after reconciliation succeeds twice", async () => {
    const operationStorage = createMemoryStorage();
    const syncStateStorage = createMemoryStorage();
    const progressionStorage = createMemoryStorage();
    const habitStorage = createMemoryStorage();
    const mistakeLedgerStorage = createMemoryStorage();
    const speakingAttemptStorage = createMemoryStorage();
    const baseSnapshot = {
      ...createEmptySyncSnapshot(),
      personalization: {
        version: 1 as const,
        lessons: {
          "lesson-sync": {
            lessonId: "lesson-sync",
            learningDirectionId: "mn_to_en" as const,
            totalMistakes: 1,
            lastMistakeAt: "2026-04-08T09:00:00.000Z",
            byExerciseType: {
              multiple_choice: 1,
            },
            recentHintKeys: ["hint.old"],
            needsWorkSpeakingAttempts: 0,
            lastNeedsWorkAt: null,
          },
        },
        updatedAt: "2026-04-08T09:00:00.000Z",
      },
    };
    const adapter = createSyncAdapter({
      mode: "mock",
      seedState: [
        {
          userId: "user-reconcile",
          revision: "mock-sync-rev-1",
          snapshot: baseSnapshot,
        },
      ],
    });

    await recordSuccessfulSync(
      {
        userId: "user-reconcile",
        revision: "mock-sync-rev-1",
        progression: baseSnapshot.progression,
        habits: baseSnapshot.habits,
        personalization: baseSnapshot.personalization,
        startedAt: "2026-04-08T09:00:00.000Z",
        completedAt: "2026-04-08T09:00:00.000Z",
      },
      syncStateStorage
    );
    await appendOfflineOperation(
      {
        opId: "offline-op:mistake:reconcile",
        userId: "user-reconcile",
        type: "mistake_event",
        payload: {
          eventId: "mistake-reconcile",
          lessonId: "lesson-sync",
          exerciseType: "listen_select",
          hintKey: "hint.new",
          capturedAt: "2026-04-08T10:00:00.000Z",
        },
      },
      operationStorage,
      "2026-04-08T10:00:00.000Z"
    );
    await appendOfflineOperation(
      {
        opId: "offline-op:speaking:reconcile",
        userId: "user-reconcile",
        type: "speaking_attempt",
        payload: {
          event: {
            attemptId: "attempt-reconcile",
            lessonId: "lesson-sync",
            promptId: "prompt-sync",
            exerciseId: "exercise-sync",
            attempt: 1,
            status: "recorded",
            band: "needs_work",
            hintCategory: "clarity",
            reliability: "medium",
            source: "provider",
            numericScore: 58,
            hintPolicyKey: "hint.speaking.sync",
            recordingUri: null,
            durationMs: 900,
            capturedAt: "2026-04-08T10:01:00.000Z",
          },
        },
      },
      operationStorage,
      "2026-04-08T10:01:00.000Z"
    );

    await replayPendingOfflineOperations({
      userId: "user-reconcile",
      operationStorage,
      progressionStorage,
      habitStorage,
      mistakeLedgerStorage,
      speakingAttemptStorage,
      now: () => "2026-04-08T10:02:00.000Z",
    });

    const firstSync = await runSyncReconciliation({
      userId: "user-reconcile",
      trigger: "foreground",
      adapter,
      syncStateStorage,
      progressionStorage,
      habitStorage,
      mistakeLedgerStorage,
      speakingAttemptStorage,
      now: () => "2026-04-08T10:03:00.000Z",
    });
    const firstRemote = await adapter.pullState({
      userId: "user-reconcile",
      knownRevision: null,
    });

    expect(firstSync).toMatchObject({
      status: "synced",
      didPull: true,
      didPush: true,
    });
    expect(firstRemote.personalization.lessons["lesson-sync"]).toMatchObject({
      totalMistakes: 2,
      needsWorkSpeakingAttempts: 1,
    });

    const secondSync = await runSyncReconciliation({
      userId: "user-reconcile",
      trigger: "foreground",
      adapter,
      syncStateStorage,
      progressionStorage,
      habitStorage,
      mistakeLedgerStorage,
      speakingAttemptStorage,
      now: () => "2026-04-08T10:04:00.000Z",
    });
    const secondRemote = await adapter.pullState({
      userId: "user-reconcile",
      knownRevision: null,
    });

    expect(secondSync).toMatchObject({
      status: "synced",
      didPull: true,
      didPush: false,
    });
    expect(secondRemote.personalization.lessons["lesson-sync"]).toMatchObject({
      totalMistakes: 2,
      needsWorkSpeakingAttempts: 1,
    });
  });
});
