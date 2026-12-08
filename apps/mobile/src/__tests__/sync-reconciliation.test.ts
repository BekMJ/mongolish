import {
  createEmptySyncSnapshot,
  createSyncAdapter,
  SyncAdapterError,
} from "../features/sync/adapters/syncAdapter";
import {
  persistLessonProgress,
  readProgressionLedger,
} from "../features/curriculum/progression/progressionLedger";
import {
  persistHabitPreferences,
  readHabitPreferences,
} from "../features/habits/storage/habitPreferencesStorage";
import { runSyncReconciliation } from "../features/sync/orchestration/syncReconciliation";
import { readAccountSyncState } from "../features/sync/storage/syncStateStorage";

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

describe("RELY-02 sync adapter contracts", () => {
  it("supports deterministic mock pull and conditional push flows", async () => {
    const adapter = createSyncAdapter({ mode: "mock" });
    const emptyPull = await adapter.pullState({
      userId: "user-contract",
    });

    expect(emptyPull).toEqual({
      revision: null,
      changed: false,
      progression: {},
      habits: createEmptySyncSnapshot().habits,
      personalization: createEmptySyncSnapshot().personalization,
    });

    const pushed = await adapter.pushState({
      userId: "user-contract",
      expectedRevision: emptyPull.revision,
      snapshot: {
        progression: {
          "lesson-intro": {
            attempts: 2,
            bestAccuracy: 0.75,
            passed: true,
            completedAt: "2026-03-06T10:00:00.000Z",
          },
        },
        habits: {
          ...createEmptySyncSnapshot().habits,
          goal: {
            activeLessonsPerDay: 3,
            activeEffectiveFromDayKey: "2026-03-06",
            pendingLessonsPerDay: null,
            pendingEffectiveFromDayKey: null,
          },
          updatedAt: "2026-03-06T10:01:00.000Z",
        },
        personalization: createEmptySyncSnapshot().personalization,
      },
    });

    expect(pushed.applied).toBe(true);
    expect(pushed.revision).toBe("mock-sync-rev-1");

    const stalePull = await adapter.pullState({
      userId: "user-contract",
      knownRevision: null,
    });
    const freshPull = await adapter.pullState({
      userId: "user-contract",
      knownRevision: pushed.revision,
    });

    expect(stalePull.changed).toBe(true);
    expect(stalePull.progression["lesson-intro"]?.attempts).toBe(2);
    expect(freshPull.changed).toBe(false);
    expect(freshPull.revision).toBe("mock-sync-rev-1");
  });

  it("rejects mock pushes when the expected revision is stale", async () => {
    expect.assertions(3);
    const adapter = createSyncAdapter({ mode: "mock" });
    const initialSnapshot = createEmptySyncSnapshot();
    const pushed = await adapter.pushState({
      userId: "user-conflict",
      expectedRevision: null,
      snapshot: initialSnapshot,
    });

    try {
      await adapter.pushState({
        userId: "user-conflict",
        expectedRevision: null,
        snapshot: initialSnapshot,
      });
    } catch (error) {
      expect(error).toBeInstanceOf(SyncAdapterError);
      expect((error as SyncAdapterError).code).toBe("CONFLICT");
    }

    expect(pushed.revision).toBe("mock-sync-rev-1");
  });

  it("deduplicates guest linking by idempotency key while preserving merged state", async () => {
    const adapter = createSyncAdapter({ mode: "mock" });
    const linkedOnce = await adapter.linkGuestState({
      userId: "user-link",
      guestId: "guest-001",
      idempotencyKey: "user-link:guest-001",
      snapshot: {
        progression: {
          "lesson-one": {
            attempts: 1,
            bestAccuracy: 0.8,
            passed: true,
            completedAt: "2026-03-05T09:00:00.000Z",
          },
        },
        habits: {
          ...createEmptySyncSnapshot().habits,
          goal: {
            activeLessonsPerDay: 2,
            activeEffectiveFromDayKey: "2026-03-05",
            pendingLessonsPerDay: null,
            pendingEffectiveFromDayKey: null,
          },
          updatedAt: "2026-03-05T09:00:00.000Z",
        },
        personalization: createEmptySyncSnapshot().personalization,
      },
    });
    const linkedTwice = await adapter.linkGuestState({
      userId: "user-link",
      guestId: "guest-001",
      idempotencyKey: "user-link:guest-001",
      snapshot: {
        progression: {
          "lesson-one": {
            attempts: 99,
            bestAccuracy: 0.1,
            passed: false,
            completedAt: "2026-03-01T09:00:00.000Z",
          },
        },
        habits: createEmptySyncSnapshot().habits,
        personalization: createEmptySyncSnapshot().personalization,
      },
    });

    expect(linkedOnce.linked).toBe(true);
    expect(linkedOnce.revision).toBe("mock-sync-rev-1");
    expect(linkedTwice.linked).toBe(false);
    expect(linkedTwice.revision).toBe("mock-sync-rev-1");
    expect(linkedTwice.progression["lesson-one"]).toEqual({
      attempts: 1,
      bestAccuracy: 0.8,
      passed: true,
      completedAt: "2026-03-05T09:00:00.000Z",
    });
  });
});

describe("RELY-02 sync reconciliation", () => {
  it("persists successful pull-merge-push results with sync diagnostics", async () => {
    const progressionStorage = createMemoryStorage();
    const habitStorage = createMemoryStorage();
    const syncStateStorage = createMemoryStorage();
    const adapter = createSyncAdapter({ mode: "mock" });

    await persistLessonProgress(
      {
        lessonId: "lesson-local",
        attempts: 2,
        accuracy: 0.9,
        passed: true,
      },
      progressionStorage,
      "2026-03-06T09:00:00.000Z"
    );
    await persistHabitPreferences(
      {
        ...createEmptySyncSnapshot().habits,
        goal: {
          activeLessonsPerDay: 4,
          activeEffectiveFromDayKey: "2026-03-06",
          pendingLessonsPerDay: null,
          pendingEffectiveFromDayKey: null,
        },
        reminder: {
          enabled: true,
          localTime: "20:30",
          timezone: "Asia/Ulaanbaatar",
          lastScheduledNotificationId: "notif-local",
        },
      },
      habitStorage,
      "2026-03-06T09:05:00.000Z"
    );

    const result = await runSyncReconciliation({
      userId: "user-success",
      trigger: "bootstrap",
      adapter,
      progressionStorage,
      habitStorage,
      syncStateStorage,
      now: () => "2026-03-06T09:10:00.000Z",
    });

    const localProgression = await readProgressionLedger(progressionStorage);
    const localHabits = await readHabitPreferences(habitStorage);
    const accountState = await readAccountSyncState("user-success", syncStateStorage);
    const remoteSnapshot = await adapter.pullState({
      userId: "user-success",
      knownRevision: null,
    });

    expect(result).toEqual({
      status: "synced",
      revision: "mock-sync-rev-1",
      attempts: 1,
      didPull: true,
      didPush: true,
      conflictRetries: 0,
    });
    expect(localProgression["lesson-local"]?.attempts).toBe(2);
    expect(localHabits.goal.activeLessonsPerDay).toBe(4);
    expect(localHabits.reminder.lastScheduledNotificationId).toBe("notif-local");
    expect(accountState.revision).toBe("mock-sync-rev-1");
    expect(accountState.lastSyncStatus).toBe("success");
    expect(accountState.pending).toBeNull();
    expect(accountState.lastSyncAt).toBe("2026-03-06T09:10:00.000Z");
    expect(accountState.habits.reminder.lastScheduledNotificationId).toBeNull();
    expect(remoteSnapshot.habits.reminder.lastScheduledNotificationId).toBeNull();
  });

  it("does not duplicate already-synced progression when another device changes only habits", async () => {
    const progressionStorage = createMemoryStorage();
    const habitStorage = createMemoryStorage();
    const syncStateStorage = createMemoryStorage();
    const adapter = createSyncAdapter({ mode: "mock" });

    await persistLessonProgress(
      {
        lessonId: "lesson-shared",
        attempts: 1,
        accuracy: 1,
        passed: true,
      },
      progressionStorage,
      "2026-03-06T09:00:00.000Z"
    );
    await persistHabitPreferences(
      {
        ...createEmptySyncSnapshot().habits,
        reminder: {
          enabled: true,
          localTime: "20:00",
          timezone: "Asia/Ulaanbaatar",
          lastScheduledNotificationId: "notif-device-a",
        },
      },
      habitStorage,
      "2026-03-06T09:05:00.000Z"
    );

    await runSyncReconciliation({
      userId: "user-no-duplication",
      trigger: "bootstrap",
      adapter,
      progressionStorage,
      habitStorage,
      syncStateStorage,
      now: () => "2026-03-06T09:10:00.000Z",
    });

    await adapter.pushState({
      userId: "user-no-duplication",
      expectedRevision: "mock-sync-rev-1",
      snapshot: {
        progression: {
          "lesson-shared": {
            attempts: 1,
            bestAccuracy: 1,
            passed: true,
            completedAt: "2026-03-06T09:00:00.000Z",
          },
        },
        habits: {
          ...createEmptySyncSnapshot().habits,
          reminder: {
            enabled: false,
            localTime: "19:00",
            timezone: "Asia/Ulaanbaatar",
            lastScheduledNotificationId: null,
          },
          updatedAt: "2026-03-06T09:20:00.000Z",
        },
        personalization: createEmptySyncSnapshot().personalization,
      },
    });

    const result = await runSyncReconciliation({
      userId: "user-no-duplication",
      trigger: "foreground",
      adapter,
      progressionStorage,
      habitStorage,
      syncStateStorage,
      now: () => "2026-03-06T09:25:00.000Z",
    });

    const localProgression = await readProgressionLedger(progressionStorage);
    const localHabits = await readHabitPreferences(habitStorage);
    const accountState = await readAccountSyncState("user-no-duplication", syncStateStorage);
    const remoteSnapshot = await adapter.pullState({
      userId: "user-no-duplication",
      knownRevision: null,
    });

    expect(result).toEqual({
      status: "synced",
      revision: "mock-sync-rev-2",
      attempts: 1,
      didPull: true,
      didPush: false,
      conflictRetries: 0,
    });
    expect(localProgression["lesson-shared"]).toEqual({
      attempts: 1,
      bestAccuracy: 1,
      passed: true,
      completedAt: "2026-03-06T09:00:00.000Z",
    });
    expect(localHabits.reminder.enabled).toBe(false);
    expect(localHabits.reminder.lastScheduledNotificationId).toBe("notif-device-a");
    expect(accountState.revision).toBe("mock-sync-rev-2");
    expect(accountState.progression["lesson-shared"]?.attempts).toBe(1);
    expect(remoteSnapshot.progression["lesson-shared"]?.attempts).toBe(1);
    expect(remoteSnapshot.habits.reminder.enabled).toBe(false);
  });

  it("retries conflict responses and converges deterministically", async () => {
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
                  bestAccuracy: 0.85,
                  passed: true,
                  completedAt: "2026-03-06T10:00:00.000Z",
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
                updatedAt: "2026-03-06T10:10:00.000Z",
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
        lessonId: "lesson-local",
        attempts: 1,
        accuracy: 0.6,
        passed: false,
      },
      progressionStorage,
      "2026-03-06T09:45:00.000Z"
    );
    await persistHabitPreferences(
      {
        ...createEmptySyncSnapshot().habits,
        goal: {
          activeLessonsPerDay: 2,
          activeEffectiveFromDayKey: "2026-03-06",
          pendingLessonsPerDay: null,
          pendingEffectiveFromDayKey: null,
        },
        reminder: {
          enabled: true,
          localTime: "19:15",
          timezone: "Asia/Ulaanbaatar",
          lastScheduledNotificationId: "notif-device-b",
        },
      },
      habitStorage,
      "2026-03-06T09:50:00.000Z"
    );

    const result = await runSyncReconciliation({
      userId: "user-conflict-retry",
      trigger: "foreground",
      adapter,
      progressionStorage,
      habitStorage,
      syncStateStorage,
      now: () => "2026-03-06T10:15:00.000Z",
    });

    const localProgression = await readProgressionLedger(progressionStorage);
    const localHabits = await readHabitPreferences(habitStorage);
    const accountState = await readAccountSyncState("user-conflict-retry", syncStateStorage);

    expect(result).toEqual({
      status: "synced",
      revision: "mock-sync-rev-2",
      attempts: 2,
      didPull: true,
      didPush: true,
      conflictRetries: 1,
    });
    expect(localProgression).toEqual({
      "lesson-local": {
        attempts: 1,
        bestAccuracy: 0.6,
        passed: false,
        completedAt: "2026-03-06T09:45:00.000Z",
      },
      "lesson-remote": {
        attempts: 3,
        bestAccuracy: 0.85,
        passed: true,
        completedAt: "2026-03-06T10:00:00.000Z",
      },
    });
    expect(localHabits.goal.activeLessonsPerDay).toBe(5);
    expect(localHabits.reminder.lastScheduledNotificationId).toBe("notif-device-b");
    expect(accountState.pending).toBeNull();
    expect(accountState.lastConflictAt).toBeNull();
    expect(accountState.conflictRetryCount).toBe(0);
  });

  it("marks sync as pending and preserves local progress after a push failure", async () => {
    const progressionStorage = createMemoryStorage();
    const habitStorage = createMemoryStorage();
    const syncStateStorage = createMemoryStorage();
    const baseAdapter = createSyncAdapter({ mode: "mock" });
    const failingAdapter = {
      pullState: baseAdapter.pullState,
      linkGuestState: baseAdapter.linkGuestState,
      async pushState() {
        throw new SyncAdapterError("NETWORK_ERROR", "Push transport failed");
      },
    };

    await persistLessonProgress(
      {
        lessonId: "lesson-pending",
        attempts: 4,
        accuracy: 0.75,
        passed: true,
      },
      progressionStorage,
      "2026-03-06T11:00:00.000Z"
    );
    await persistHabitPreferences(
      {
        ...createEmptySyncSnapshot().habits,
        reminder: {
          enabled: true,
          localTime: "18:30",
          timezone: "Asia/Ulaanbaatar",
          lastScheduledNotificationId: "notif-pending",
        },
      },
      habitStorage,
      "2026-03-06T11:05:00.000Z"
    );

    const result = await runSyncReconciliation({
      userId: "user-pending",
      trigger: "lesson-progress",
      adapter: failingAdapter,
      progressionStorage,
      habitStorage,
      syncStateStorage,
      now: () => "2026-03-06T11:10:00.000Z",
    });

    const localProgression = await readProgressionLedger(progressionStorage);
    const localHabits = await readHabitPreferences(habitStorage);
    const accountState = await readAccountSyncState("user-pending", syncStateStorage);

    expect(result).toEqual({
      status: "pending",
      revision: null,
      attempts: 1,
      didPull: true,
      didPush: false,
      conflictRetries: 0,
    });
    expect(localProgression["lesson-pending"]?.attempts).toBe(4);
    expect(localHabits.reminder.lastScheduledNotificationId).toBe("notif-pending");
    expect(accountState.lastSyncStatus).toBe("pending");
    expect(accountState.pending).toEqual({
      reason: "Push transport failed",
      trigger: "lesson-progress",
      firstQueuedAt: "2026-03-06T11:10:00.000Z",
      lastQueuedAt: "2026-03-06T11:10:00.000Z",
      retryCount: 1,
    });
    expect(accountState.lastSyncError).toBe("Push transport failed");
    expect(accountState.lastSyncAt).toBeNull();
    expect(accountState.progression["lesson-pending"]?.attempts).toBe(4);
    expect(accountState.habits.reminder.lastScheduledNotificationId).toBeNull();
  });

  it("retries pending push payloads without losing unsynced progression", async () => {
    const progressionStorage = createMemoryStorage();
    const habitStorage = createMemoryStorage();
    const syncStateStorage = createMemoryStorage();
    const baseAdapter = createSyncAdapter({ mode: "mock" });
    let failFirstPush = true;
    const adapter = {
      pullState: baseAdapter.pullState,
      linkGuestState: baseAdapter.linkGuestState,
      async pushState(input: Parameters<typeof baseAdapter.pushState>[0]) {
        if (failFirstPush) {
          failFirstPush = false;
          throw new SyncAdapterError("NETWORK_ERROR", "Push transport failed");
        }

        return baseAdapter.pushState(input);
      },
    };

    await persistLessonProgress(
      {
        lessonId: "lesson-pending-retry",
        attempts: 2,
        accuracy: 0.8,
        passed: true,
      },
      progressionStorage,
      "2026-03-06T11:30:00.000Z"
    );
    await persistHabitPreferences(
      {
        ...createEmptySyncSnapshot().habits,
        reminder: {
          enabled: true,
          localTime: "18:45",
          timezone: "Asia/Ulaanbaatar",
          lastScheduledNotificationId: "notif-retry",
        },
      },
      habitStorage,
      "2026-03-06T11:31:00.000Z"
    );

    const pendingResult = await runSyncReconciliation({
      userId: "user-pending-retry",
      trigger: "lesson-progress",
      adapter,
      progressionStorage,
      habitStorage,
      syncStateStorage,
      now: () => "2026-03-06T11:32:00.000Z",
    });

    const retryResult = await runSyncReconciliation({
      userId: "user-pending-retry",
      trigger: "foreground",
      adapter,
      progressionStorage,
      habitStorage,
      syncStateStorage,
      now: () => "2026-03-06T11:33:00.000Z",
    });

    const accountState = await readAccountSyncState("user-pending-retry", syncStateStorage);
    const remoteSnapshot = await baseAdapter.pullState({
      userId: "user-pending-retry",
      knownRevision: null,
    });

    expect(pendingResult).toEqual({
      status: "pending",
      revision: null,
      attempts: 1,
      didPull: true,
      didPush: false,
      conflictRetries: 0,
    });
    expect(retryResult).toEqual({
      status: "synced",
      revision: "mock-sync-rev-1",
      attempts: 1,
      didPull: true,
      didPush: true,
      conflictRetries: 0,
    });
    expect(accountState.pending).toBeNull();
    expect(accountState.revision).toBe("mock-sync-rev-1");
    expect(remoteSnapshot.progression["lesson-pending-retry"]?.attempts).toBe(2);
    expect(remoteSnapshot.habits.reminder.enabled).toBe(true);
  });

  it("does not duplicate already-synced progression when another device only changes habits", async () => {
    const adapter = createSyncAdapter({ mode: "mock" });
    const progressionStorageA = createMemoryStorage();
    const habitStorageA = createMemoryStorage();
    const syncStateStorageA = createMemoryStorage();
    const progressionStorageB = createMemoryStorage();
    const habitStorageB = createMemoryStorage();
    const syncStateStorageB = createMemoryStorage();

    await persistLessonProgress(
      {
        lessonId: "lesson-shared",
        attempts: 1,
        accuracy: 1,
        passed: true,
      },
      progressionStorageA,
      "2026-03-06T12:00:00.000Z"
    );
    await persistHabitPreferences(
      {
        ...createEmptySyncSnapshot().habits,
        reminder: {
          enabled: true,
          localTime: "20:00",
          timezone: "Asia/Ulaanbaatar",
          lastScheduledNotificationId: "notif-device-a",
        },
      },
      habitStorageA,
      "2026-03-06T12:01:00.000Z"
    );

    const firstSyncA = await runSyncReconciliation({
      userId: "user-dedupe",
      trigger: "bootstrap",
      adapter,
      progressionStorage: progressionStorageA,
      habitStorage: habitStorageA,
      syncStateStorage: syncStateStorageA,
      now: () => "2026-03-06T12:02:00.000Z",
    });

    await persistHabitPreferences(
      {
        ...createEmptySyncSnapshot().habits,
        reminder: {
          enabled: false,
          localTime: "20:00",
          timezone: "Asia/Ulaanbaatar",
          lastScheduledNotificationId: "notif-device-b",
        },
      },
      habitStorageB,
      "2026-03-06T12:10:00.000Z"
    );

    const syncB = await runSyncReconciliation({
      userId: "user-dedupe",
      trigger: "foreground",
      adapter,
      progressionStorage: progressionStorageB,
      habitStorage: habitStorageB,
      syncStateStorage: syncStateStorageB,
      now: () => "2026-03-06T12:11:00.000Z",
    });

    const secondSyncA = await runSyncReconciliation({
      userId: "user-dedupe",
      trigger: "bootstrap",
      adapter,
      progressionStorage: progressionStorageA,
      habitStorage: habitStorageA,
      syncStateStorage: syncStateStorageA,
      now: () => "2026-03-06T12:12:00.000Z",
    });

    const localProgressionA = await readProgressionLedger(progressionStorageA);
    const accountStateA = await readAccountSyncState("user-dedupe", syncStateStorageA);
    const remote = await adapter.pullState({
      userId: "user-dedupe",
      knownRevision: null,
    });

    expect(firstSyncA).toMatchObject({
      status: "synced",
      revision: "mock-sync-rev-1",
      didPush: true,
    });
    expect(syncB).toMatchObject({
      status: "synced",
      revision: "mock-sync-rev-2",
      didPush: true,
    });
    expect(secondSyncA).toEqual({
      status: "synced",
      revision: "mock-sync-rev-2",
      attempts: 1,
      didPull: true,
      didPush: false,
      conflictRetries: 0,
    });
    expect(localProgressionA["lesson-shared"]).toEqual({
      attempts: 1,
      bestAccuracy: 1,
      passed: true,
      completedAt: "2026-03-06T12:00:00.000Z",
    });
    expect(accountStateA.revision).toBe("mock-sync-rev-2");
    expect(accountStateA.progression["lesson-shared"]?.attempts).toBe(1);
    expect(remote.revision).toBe("mock-sync-rev-2");
    expect(remote.progression["lesson-shared"]?.attempts).toBe(1);
  });

  it("does not inflate progression across bootstrap and foreground relaunch syncs after a remote habit-only change", async () => {
    const adapter = createSyncAdapter({ mode: "mock" });
    const progressionStorageA = createMemoryStorage();
    const habitStorageA = createMemoryStorage();
    const syncStateStorageA = createMemoryStorage();
    const progressionStorageB = createMemoryStorage();
    const habitStorageB = createMemoryStorage();
    const syncStateStorageB = createMemoryStorage();

    await persistLessonProgress(
      {
        lessonId: "lesson-shared",
        attempts: 1,
        accuracy: 1,
        passed: true,
      },
      progressionStorageA,
      "2026-03-06T13:00:00.000Z"
    );
    await persistHabitPreferences(
      {
        ...createEmptySyncSnapshot().habits,
        reminder: {
          enabled: true,
          localTime: "20:00",
          timezone: "Asia/Ulaanbaatar",
          lastScheduledNotificationId: "notif-device-a",
        },
      },
      habitStorageA,
      "2026-03-06T13:01:00.000Z"
    );

    await runSyncReconciliation({
      userId: "user-relaunch-dedupe",
      trigger: "bootstrap",
      adapter,
      progressionStorage: progressionStorageA,
      habitStorage: habitStorageA,
      syncStateStorage: syncStateStorageA,
      now: () => "2026-03-06T13:02:00.000Z",
    });

    await persistHabitPreferences(
      {
        ...createEmptySyncSnapshot().habits,
        reminder: {
          enabled: false,
          localTime: "19:00",
          timezone: "Asia/Ulaanbaatar",
          lastScheduledNotificationId: "notif-device-b",
        },
      },
      habitStorageB,
      "2026-03-06T13:10:00.000Z"
    );

    await runSyncReconciliation({
      userId: "user-relaunch-dedupe",
      trigger: "foreground",
      adapter,
      progressionStorage: progressionStorageB,
      habitStorage: habitStorageB,
      syncStateStorage: syncStateStorageB,
      now: () => "2026-03-06T13:11:00.000Z",
    });

    const bootstrapSyncA = await runSyncReconciliation({
      userId: "user-relaunch-dedupe",
      trigger: "bootstrap",
      adapter,
      progressionStorage: progressionStorageA,
      habitStorage: habitStorageA,
      syncStateStorage: syncStateStorageA,
      now: () => "2026-03-06T13:12:00.000Z",
    });

    const foregroundSyncA = await runSyncReconciliation({
      userId: "user-relaunch-dedupe",
      trigger: "foreground",
      adapter,
      progressionStorage: progressionStorageA,
      habitStorage: habitStorageA,
      syncStateStorage: syncStateStorageA,
      now: () => "2026-03-06T13:13:00.000Z",
    });

    const localProgressionA = await readProgressionLedger(progressionStorageA);
    const accountStateA = await readAccountSyncState("user-relaunch-dedupe", syncStateStorageA);
    const remote = await adapter.pullState({
      userId: "user-relaunch-dedupe",
      knownRevision: null,
    });

    expect(bootstrapSyncA).toEqual({
      status: "synced",
      revision: "mock-sync-rev-2",
      attempts: 1,
      didPull: true,
      didPush: false,
      conflictRetries: 0,
    });
    expect(foregroundSyncA).toEqual({
      status: "synced",
      revision: "mock-sync-rev-2",
      attempts: 1,
      didPull: true,
      didPush: false,
      conflictRetries: 0,
    });
    expect(localProgressionA["lesson-shared"]).toEqual({
      attempts: 1,
      bestAccuracy: 1,
      passed: true,
      completedAt: "2026-03-06T13:00:00.000Z",
    });
    expect(accountStateA.revision).toBe("mock-sync-rev-2");
    expect(accountStateA.progression["lesson-shared"]?.attempts).toBe(1);
    expect(remote.revision).toBe("mock-sync-rev-2");
    expect(remote.progression["lesson-shared"]?.attempts).toBe(1);
  });

  it("does not duplicate progression after a relaunch retry when the first sync attempt fails", async () => {
    const progressionStorageA = createMemoryStorage();
    const habitStorageA = createMemoryStorage();
    const syncStateStorageA = createMemoryStorage();
    const progressionStorageB = createMemoryStorage();
    const habitStorageB = createMemoryStorage();
    const syncStateStorageB = createMemoryStorage();
    const baseAdapter = createSyncAdapter({ mode: "mock" });
    let failNextPull = false;
    const adapter = {
      pullState: async (input: Parameters<typeof baseAdapter.pullState>[0]) => {
        if (failNextPull) {
          failNextPull = false;
          throw new SyncAdapterError("NETWORK_ERROR", "Transient pull failure");
        }

        return baseAdapter.pullState(input);
      },
      pushState: baseAdapter.pushState,
      linkGuestState: baseAdapter.linkGuestState,
    };

    await persistLessonProgress(
      {
        lessonId: "lesson-shared",
        attempts: 1,
        accuracy: 1,
        passed: true,
      },
      progressionStorageA,
      "2026-03-06T14:00:00.000Z"
    );
    await persistHabitPreferences(
      {
        ...createEmptySyncSnapshot().habits,
        reminder: {
          enabled: true,
          localTime: "20:00",
          timezone: "Asia/Ulaanbaatar",
          lastScheduledNotificationId: "notif-device-a",
        },
      },
      habitStorageA,
      "2026-03-06T14:01:00.000Z"
    );

    await runSyncReconciliation({
      userId: "user-pending-retry-dedupe",
      trigger: "bootstrap",
      adapter,
      progressionStorage: progressionStorageA,
      habitStorage: habitStorageA,
      syncStateStorage: syncStateStorageA,
      now: () => "2026-03-06T14:02:00.000Z",
    });

    await persistHabitPreferences(
      {
        ...createEmptySyncSnapshot().habits,
        reminder: {
          enabled: false,
          localTime: "21:00",
          timezone: "Asia/Ulaanbaatar",
          lastScheduledNotificationId: "notif-device-b",
        },
      },
      habitStorageB,
      "2026-03-06T14:10:00.000Z"
    );

    await runSyncReconciliation({
      userId: "user-pending-retry-dedupe",
      trigger: "foreground",
      adapter,
      progressionStorage: progressionStorageB,
      habitStorage: habitStorageB,
      syncStateStorage: syncStateStorageB,
      now: () => "2026-03-06T14:11:00.000Z",
    });

    failNextPull = true;
    const pendingSyncA = await runSyncReconciliation({
      userId: "user-pending-retry-dedupe",
      trigger: "bootstrap",
      adapter,
      progressionStorage: progressionStorageA,
      habitStorage: habitStorageA,
      syncStateStorage: syncStateStorageA,
      now: () => "2026-03-06T14:12:00.000Z",
    });

    const retrySyncA = await runSyncReconciliation({
      userId: "user-pending-retry-dedupe",
      trigger: "foreground",
      adapter,
      progressionStorage: progressionStorageA,
      habitStorage: habitStorageA,
      syncStateStorage: syncStateStorageA,
      now: () => "2026-03-06T14:13:00.000Z",
    });

    const localProgressionA = await readProgressionLedger(progressionStorageA);
    const accountStateA = await readAccountSyncState(
      "user-pending-retry-dedupe",
      syncStateStorageA
    );
    const remote = await adapter.pullState({
      userId: "user-pending-retry-dedupe",
      knownRevision: null,
    });

    expect(pendingSyncA).toEqual({
      status: "pending",
      revision: "mock-sync-rev-1",
      attempts: 1,
      didPull: false,
      didPush: false,
      conflictRetries: 0,
    });
    expect(retrySyncA).toEqual({
      status: "synced",
      revision: "mock-sync-rev-2",
      attempts: 1,
      didPull: true,
      didPush: false,
      conflictRetries: 0,
    });
    expect(localProgressionA["lesson-shared"]).toEqual({
      attempts: 1,
      bestAccuracy: 1,
      passed: true,
      completedAt: "2026-03-06T14:00:00.000Z",
    });
    expect(accountStateA.pending).toBeNull();
    expect(accountStateA.revision).toBe("mock-sync-rev-2");
    expect(accountStateA.progression["lesson-shared"]?.attempts).toBe(1);
    expect(remote.revision).toBe("mock-sync-rev-2");
    expect(remote.progression["lesson-shared"]?.attempts).toBe(1);
  });

  it("merges offline-first updates from two devices into shared remote state", async () => {
    const adapter = createSyncAdapter({ mode: "mock" });
    const progressionStorageA = createMemoryStorage();
    const habitStorageA = createMemoryStorage();
    const syncStateStorageA = createMemoryStorage();
    const progressionStorageB = createMemoryStorage();
    const habitStorageB = createMemoryStorage();
    const syncStateStorageB = createMemoryStorage();

    await persistLessonProgress(
      {
        lessonId: "lesson-offline-a",
        attempts: 2,
        accuracy: 0.92,
        passed: true,
      },
      progressionStorageA,
      "2026-03-06T12:00:00.000Z"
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
        reminder: {
          enabled: true,
          localTime: "20:00",
          timezone: "Asia/Ulaanbaatar",
          lastScheduledNotificationId: "notif-device-a",
        },
      },
      habitStorageA,
      "2026-03-06T12:01:00.000Z"
    );

    await persistLessonProgress(
      {
        lessonId: "lesson-offline-b",
        attempts: 1,
        accuracy: 0.7,
        passed: false,
      },
      progressionStorageB,
      "2026-03-06T12:02:00.000Z"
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
        reminder: {
          enabled: true,
          localTime: "20:00",
          timezone: "Asia/Ulaanbaatar",
          lastScheduledNotificationId: "notif-device-b",
        },
      },
      habitStorageB,
      "2026-03-06T12:01:00.000Z"
    );

    await runSyncReconciliation({
      userId: "user-two-device",
      trigger: "foreground",
      adapter,
      progressionStorage: progressionStorageA,
      habitStorage: habitStorageA,
      syncStateStorage: syncStateStorageA,
      now: () => "2026-03-06T12:03:00.000Z",
    });
    await runSyncReconciliation({
      userId: "user-two-device",
      trigger: "foreground",
      adapter,
      progressionStorage: progressionStorageB,
      habitStorage: habitStorageB,
      syncStateStorage: syncStateStorageB,
      now: () => "2026-03-06T12:04:00.000Z",
    });
    const localLedgerA = await readProgressionLedger(progressionStorageA);
    const localLedgerB = await readProgressionLedger(progressionStorageB);
    const remote = await adapter.pullState({
      userId: "user-two-device",
      knownRevision: null,
    });
    const accountA = await readAccountSyncState("user-two-device", syncStateStorageA);
    const accountB = await readAccountSyncState("user-two-device", syncStateStorageB);

    expect(localLedgerB).toEqual(remote.progression);
    expect(localLedgerA).toMatchObject({
      "lesson-offline-a": {
        attempts: 2,
      },
    });
    expect(remote.progression).toMatchObject({
      "lesson-offline-a": {
        attempts: 2,
        bestAccuracy: 0.92,
        passed: true,
      },
      "lesson-offline-b": {
        attempts: 1,
        bestAccuracy: 0.7,
        passed: false,
      },
    });
    expect(accountA.pending).toBeNull();
    expect(accountB.pending).toBeNull();
  });
});
