import {
  appendOfflineOperation,
  readPendingOfflineOperations,
  type OfflineOperationLogStorage,
} from "../features/offline/ops/offlineOperationLogStorage";
import { replayPendingOfflineOperations } from "../features/sync/orchestration/offlineReplayOrchestrator";
import {
  readAccountSyncState,
  type SyncStateStorage,
} from "../features/sync/storage/syncStateStorage";

const createMemoryStorage = (): OfflineOperationLogStorage & SyncStateStorage => {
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

describe("SYNC-01 offline replay orchestration", () => {
  it("returns noop when no pending operations exist", async () => {
    const storage = createMemoryStorage();

    const result = await replayPendingOfflineOperations({
      userId: "user-replay-empty",
      operationStorage: storage,
    });

    expect(result).toEqual({
      status: "noop",
      attempted: 0,
      replayed: 0,
      failed: 0,
      pending: 0,
      replayedByType: {
        lesson_progress: 0,
        speaking_attempt: 0,
        mistake_event: 0,
        habit_preferences: 0,
      },
      failedOperationType: null,
      failedOperationId: null,
    });
  });

  it("replays pending operations in deterministic order and marks them acked", async () => {
    const storage = createMemoryStorage();
    const replayedOpIds: string[] = [];

    await appendOfflineOperation(
      {
        opId: "offline-op:progress:lesson-b",
        userId: "user-replay",
        type: "lesson_progress",
        payload: {
          lessonId: "lesson-b",
          record: {
            attempts: 1,
            bestAccuracy: 0.7,
            passed: true,
            completedAt: "2026-03-10T12:00:02.000Z",
          },
        },
      },
      storage,
      "2026-03-10T12:00:02.000Z"
    );
    await appendOfflineOperation(
      {
        opId: "offline-op:progress:lesson-a",
        userId: "user-replay",
        type: "lesson_progress",
        payload: {
          lessonId: "lesson-a",
          record: {
            attempts: 2,
            bestAccuracy: 0.9,
            passed: true,
            completedAt: "2026-03-10T12:00:01.000Z",
          },
        },
      },
      storage,
      "2026-03-10T12:00:01.000Z"
    );

    const result = await replayPendingOfflineOperations({
      userId: "user-replay",
      operationStorage: storage,
      replayer: async (operation) => {
        replayedOpIds.push(operation.opId);
        return "applied";
      },
      now: () => "2026-03-10T12:00:03.000Z",
    });
    const remainingPending = await readPendingOfflineOperations("user-replay", storage);

    expect(result).toEqual({
      status: "replayed",
      attempted: 2,
      replayed: 2,
      failed: 0,
      pending: 0,
      replayedByType: {
        lesson_progress: 2,
        speaking_attempt: 0,
        mistake_event: 0,
        habit_preferences: 0,
      },
      failedOperationType: null,
      failedOperationId: null,
    });
    expect(replayedOpIds).toEqual([
      "offline-op:progress:lesson-a",
      "offline-op:progress:lesson-b",
    ]);
    expect(remainingPending).toEqual([]);
  });

  it("keeps failing operations pending and records sync pending state", async () => {
    const storage = createMemoryStorage();

    await appendOfflineOperation(
      {
        opId: "offline-op:mistake:event-1",
        userId: "user-replay-fail",
        type: "mistake_event",
        payload: {
          eventId: "event-1",
          lessonId: "lesson-fail",
          exerciseType: "multiple_choice",
          hintKey: "hint.fail.1",
          capturedAt: "2026-03-10T12:05:01.000Z",
        },
      },
      storage,
      "2026-03-10T12:05:01.000Z"
    );
    await appendOfflineOperation(
      {
        opId: "offline-op:mistake:event-2",
        userId: "user-replay-fail",
        type: "mistake_event",
        payload: {
          eventId: "event-2",
          lessonId: "lesson-fail",
          exerciseType: "multiple_choice",
          hintKey: "hint.fail.2",
          capturedAt: "2026-03-10T12:05:02.000Z",
        },
      },
      storage,
      "2026-03-10T12:05:02.000Z"
    );

    const result = await replayPendingOfflineOperations({
      userId: "user-replay-fail",
      operationStorage: storage,
      syncStateStorage: storage,
      replayer: async (operation) => {
        if (operation.opId.endsWith("event-2")) {
          throw new Error("network down");
        }

        return "applied";
      },
      now: () => "2026-03-10T12:05:03.000Z",
    });
    const pendingOperations = await readPendingOfflineOperations("user-replay-fail", storage);
    const accountState = await readAccountSyncState("user-replay-fail", storage);

    expect(result).toEqual({
      status: "partial",
      attempted: 2,
      replayed: 1,
      failed: 1,
      pending: 1,
      replayedByType: {
        lesson_progress: 0,
        speaking_attempt: 0,
        mistake_event: 1,
        habit_preferences: 0,
      },
      failedOperationType: "mistake_event",
      failedOperationId: "offline-op:mistake:event-2",
    });
    expect(pendingOperations).toHaveLength(1);
    expect(pendingOperations[0]?.opId).toBe("offline-op:mistake:event-2");
    expect(accountState.pending?.trigger).toBe("offline-replay");
    expect(accountState.lastSyncStatus).toBe("pending");
  });
});
