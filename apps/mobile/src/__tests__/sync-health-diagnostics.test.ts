import {
  appendOfflineOperation,
  type OfflineOperationLogStorage,
} from "../features/offline/ops/offlineOperationLogStorage";
import {
  createEmptySyncSnapshot,
  createSyncAdapter,
  SyncAdapterError,
} from "../features/sync/adapters/syncAdapter";
import { persistLessonProgress } from "../features/curriculum/progression/progressionLedger";
import { persistHabitPreferences } from "../features/habits/storage/habitPreferencesStorage";
import {
  readLatestSyncHealthDiagnostic,
  resetSyncHealthDiagnosticsForTests,
} from "../features/sync/diagnostics/syncHealthDiagnostics";
import {
  resetSyncOrchestratorForTests,
  triggerAuthenticatedSync,
} from "../features/sync/orchestration/syncOrchestrator";

const createMemoryStorage = (): OfflineOperationLogStorage => {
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

describe("RELY-02 sync health diagnostics", () => {
  beforeEach(() => {
    resetSyncOrchestratorForTests();
    resetSyncHealthDiagnosticsForTests();
  });

  it("reports last success, retry attempts, and clean pending state after a healthy sync", async () => {
    const progressionStorage = createMemoryStorage();
    const habitStorage = createMemoryStorage();
    const syncStateStorage = createMemoryStorage();

    await persistLessonProgress(
      {
        lessonId: "lesson-diagnostics-success",
        attempts: 2,
        accuracy: 1,
        passed: true,
      },
      progressionStorage,
      "2026-03-06T13:00:00.000Z"
    );
    await persistHabitPreferences(
      {
        ...createEmptySyncSnapshot().habits,
        goal: {
          activeLessonsPerDay: 3,
          activeEffectiveFromDayKey: "2026-03-06",
          pendingLessonsPerDay: null,
          pendingEffectiveFromDayKey: null,
        },
      },
      habitStorage,
      "2026-03-06T13:01:00.000Z"
    );

    const result = await triggerAuthenticatedSync({
      userId: "user-diagnostics-success",
      trigger: "bootstrap",
      adapter: createSyncAdapter({ mode: "mock" }),
      progressionStorage,
      habitStorage,
      syncStateStorage,
      now: () => "2026-03-06T13:05:00.000Z",
    });
    const diagnostic = readLatestSyncHealthDiagnostic("user-diagnostics-success");

    expect(result.status).toBe("synced");
    expect(diagnostic).toEqual({
      userId: "user-diagnostics-success",
      trigger: "bootstrap",
      status: "healthy",
      resultStatus: "synced",
      skipReason: null,
      transportEnabled: true,
      revision: "mock-sync-rev-1",
      observedAt: "2026-03-06T13:05:00.000Z",
      lastSyncAttemptedAt: "2026-03-06T13:05:00.000Z",
      lastSuccessfulSyncAt: "2026-03-06T13:05:00.000Z",
      pendingReason: null,
      pendingTrigger: null,
      pendingRetryCount: 0,
      retryAttemptCount: 1,
      didPull: true,
      didPush: true,
      conflictCount: 0,
      lastConflictAt: null,
      replayStatus: "noop",
      replayAttempted: 0,
      replayApplied: 0,
      replayFailed: 0,
      replayPending: 0,
      replayFailedOperationType: null,
      replayFailedOperationId: null,
    });
  });

  it("surfaces conflict retries even when reconciliation eventually succeeds", async () => {
    const progressionStorage = createMemoryStorage();
    const habitStorage = createMemoryStorage();
    const syncStateStorage = createMemoryStorage();
    const baseAdapter = createSyncAdapter({ mode: "mock" });
    let injectedConflict = false;

    const adapter = {
      pullState: baseAdapter.pullState,
      linkGuestState: baseAdapter.linkGuestState,
      async pushState(input: Parameters<typeof baseAdapter.pushState>[0]) {
        if (!injectedConflict) {
          injectedConflict = true;
          await baseAdapter.pushState({
            userId: input.userId,
            expectedRevision: input.expectedRevision ?? null,
            snapshot: {
              progression: {
                "lesson-remote": {
                  attempts: 3,
                  bestAccuracy: 0.9,
                  passed: true,
                  completedAt: "2026-03-06T13:10:00.000Z",
                },
              },
              habits: {
                ...createEmptySyncSnapshot().habits,
                goal: {
                  activeLessonsPerDay: 5,
                  activeEffectiveFromDayKey: "2026-03-06",
                  pendingLessonsPerDay: null,
                  pendingEffectiveFromDayKey: null,
                },
                updatedAt: "2026-03-06T13:11:00.000Z",
              },
              personalization: createEmptySyncSnapshot().personalization,
            },
          });
        }

        return baseAdapter.pushState(input);
      },
    };

    await persistLessonProgress(
      {
        lessonId: "lesson-local-conflict",
        attempts: 1,
        accuracy: 0.5,
        passed: false,
      },
      progressionStorage,
      "2026-03-06T13:08:00.000Z"
    );

    const result = await triggerAuthenticatedSync({
      userId: "user-diagnostics-conflict",
      trigger: "foreground",
      adapter,
      progressionStorage,
      habitStorage,
      syncStateStorage,
      now: () => "2026-03-06T13:15:00.000Z",
    });
    const diagnostic = readLatestSyncHealthDiagnostic("user-diagnostics-conflict");

    expect(result).toMatchObject({
      status: "synced",
      attempts: 2,
      conflictRetries: 1,
    });
    expect(diagnostic).toMatchObject({
      status: "healthy",
      resultStatus: "synced",
      retryAttemptCount: 2,
      conflictCount: 1,
      didPull: true,
      didPush: true,
      pendingReason: null,
      lastSuccessfulSyncAt: "2026-03-06T13:15:00.000Z",
      replayStatus: "noop",
    });
  });

  it("reports pending retry reasons when the transport fails", async () => {
    const progressionStorage = createMemoryStorage();
    const habitStorage = createMemoryStorage();
    const syncStateStorage = createMemoryStorage();
    const baseAdapter = createSyncAdapter({ mode: "mock" });
    const adapter = {
      pullState: baseAdapter.pullState,
      linkGuestState: baseAdapter.linkGuestState,
      async pushState() {
        throw new SyncAdapterError("NETWORK_ERROR", "Push transport failed");
      },
    };

    await persistLessonProgress(
      {
        lessonId: "lesson-diagnostics-pending",
        attempts: 4,
        accuracy: 0.75,
        passed: true,
      },
      progressionStorage,
      "2026-03-06T13:20:00.000Z"
    );

    const result = await triggerAuthenticatedSync({
      userId: "user-diagnostics-pending",
      trigger: "lesson-progress",
      adapter,
      progressionStorage,
      habitStorage,
      syncStateStorage,
      now: () => "2026-03-06T13:25:00.000Z",
    });
    const diagnostic = readLatestSyncHealthDiagnostic("user-diagnostics-pending");

    expect(result).toMatchObject({
      status: "pending",
      didPull: true,
      didPush: false,
    });
    expect(diagnostic).toMatchObject({
      status: "pending",
      resultStatus: "pending",
      pendingReason: "Push transport failed",
      pendingTrigger: "lesson-progress",
      pendingRetryCount: 1,
      retryAttemptCount: 1,
      didPull: true,
      didPush: false,
      conflictCount: 0,
      lastSuccessfulSyncAt: null,
      replayStatus: "noop",
    });
  });

  it("captures replay failure metadata when offline replay blocks reconciliation", async () => {
    const progressionStorage = createMemoryStorage();
    const syncStateStorage = createMemoryStorage();
    const operationStorage = createMemoryStorage();

    await appendOfflineOperation(
      {
        opId: "offline-op:replay:block",
        userId: "user-replay-diagnostic",
        type: "lesson_progress",
        payload: {
          lessonId: "lesson-replay-block",
          record: {
            attempts: 1,
            bestAccuracy: 1,
            passed: true,
            completedAt: "2026-03-06T13:30:00.000Z",
          },
        },
      },
      operationStorage,
      "2026-03-06T13:30:00.000Z"
    );

    const result = await triggerAuthenticatedSync({
      userId: "user-replay-diagnostic",
      trigger: "foreground",
      adapter: createSyncAdapter({ mode: "mock" }),
      operationStorage,
      progressionStorage,
      syncStateStorage,
      replayReplayer: async () => {
        throw new Error("replayer exploded");
      },
      now: () => "2026-03-06T13:31:00.000Z",
    });
    const diagnostic = readLatestSyncHealthDiagnostic("user-replay-diagnostic");

    expect(result).toMatchObject({
      status: "pending",
      didPull: false,
      didPush: false,
    });
    expect(diagnostic).toMatchObject({
      status: "pending",
      resultStatus: "pending",
      pendingTrigger: "offline-replay",
      pendingReason: "Offline replay failed: replayer exploded",
      replayStatus: "partial",
      replayAttempted: 1,
      replayApplied: 0,
      replayFailed: 1,
      replayPending: 1,
      replayFailedOperationType: "lesson_progress",
      replayFailedOperationId: "offline-op:replay:block",
    });
  });
});
