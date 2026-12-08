import {
  appendOfflineOperation,
  readOfflineOperationLog,
  readPendingOfflineOperations,
  type OfflineOperationLogStorage,
} from "../features/offline/ops/offlineOperationLogStorage";
import { createDefaultHabitPreferences } from "../features/habits/storage/habitPreferencesStorage";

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

describe("RELY-01 offline operation log storage", () => {
  it("stores typed operations in deterministic order and deduplicates op ids", async () => {
    const storage = createMemoryStorage();

    await appendOfflineOperation(
      {
        opId: "offline-op:habit:1",
        userId: null,
        type: "habit_preferences",
        payload: {
          preferences: {
            ...createDefaultHabitPreferences(),
            goal: {
              activeLessonsPerDay: 3,
              activeEffectiveFromDayKey: "2026-04-08",
              pendingLessonsPerDay: null,
              pendingEffectiveFromDayKey: null,
            },
            updatedAt: "2026-04-08T10:01:00.000Z",
          },
        },
      },
      storage,
      "2026-04-08T10:01:00.000Z"
    );
    await appendOfflineOperation(
      {
        opId: "offline-op:progress:1",
        userId: "user-storage",
        type: "lesson_progress",
        payload: {
          lessonId: "lesson-hello",
          record: {
            attempts: 2,
            bestAccuracy: 0.8,
            passed: true,
            completedAt: "2026-04-08T10:00:00.000Z",
          },
        },
      },
      storage,
      "2026-04-08T10:00:00.000Z"
    );
    const duplicate = await appendOfflineOperation(
      {
        opId: "offline-op:progress:1",
        userId: "user-storage",
        type: "lesson_progress",
        payload: {
          lessonId: "lesson-hello",
          record: {
            attempts: 99,
            bestAccuracy: 0.1,
            passed: false,
            completedAt: "2026-04-08T10:02:00.000Z",
          },
        },
      },
      storage,
      "2026-04-08T10:02:00.000Z"
    );

    const operations = await readOfflineOperationLog(storage);
    const pending = await readPendingOfflineOperations("user-storage", storage);

    expect(duplicate.stored).toBe(false);
    expect(operations.map((operation) => operation.opId)).toEqual([
      "offline-op:progress:1",
      "offline-op:habit:1",
    ]);
    expect(operations[0]).toMatchObject({
      type: "lesson_progress",
      payload: {
        lessonId: "lesson-hello",
        record: {
          attempts: 2,
          bestAccuracy: 0.8,
          passed: true,
        },
      },
    });
    expect(pending.map((operation) => operation.opId)).toEqual([
      "offline-op:progress:1",
      "offline-op:habit:1",
    ]);
  });

  it("falls back to an empty log when the persisted payload is invalid", async () => {
    const storage = createMemoryStorage();

    await storage.setItem(
      "nomadlingo.offline.operations.v1",
      JSON.stringify({
        version: 1,
        operations: [
          {
            opId: "bad-op",
            userId: null,
            type: "lesson_progress",
            payload: {
              lessonId: "lesson-invalid",
            },
            capturedAt: "2026-04-08T10:00:00.000Z",
            ackedAt: null,
          },
        ],
      })
    );

    await expect(readOfflineOperationLog(storage)).resolves.toEqual([]);
  });
});
