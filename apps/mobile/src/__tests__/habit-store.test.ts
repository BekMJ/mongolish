import {
  HABIT_PREFERENCES_STORAGE_KEY,
  HABIT_PREFERENCES_SCHEMA_VERSION,
  HabitPreferencesStorage,
  clearHabitPreferences,
  persistHabitPreferences,
  readHabitPreferences,
} from "../features/habits/storage/habitPreferencesStorage";

const createMemoryStorage = (): HabitPreferencesStorage => {
  const store = new Map<string, string>();

  return {
    getItem: jest.fn(async (key: string) => store.get(key) ?? null),
    setItem: jest.fn(async (key: string, value: string) => {
      store.set(key, value);
    }),
    removeItem: jest.fn(async (key: string) => {
      store.delete(key);
    }),
  };
};

describe("PROG-03/PROG-04 habit storage contracts", () => {
  it("persists and rehydrates validated habit preferences", async () => {
    const storage = createMemoryStorage();

    const persisted = await persistHabitPreferences(
      {
        goal: {
          activeLessonsPerDay: 2,
          activeEffectiveFromDayKey: "2026-03-06",
          pendingLessonsPerDay: 4,
          pendingEffectiveFromDayKey: "2026-03-07",
        },
        streak: {
          currentStreak: 3,
          longestStreak: 7,
          lastAchievedDayKey: "2026-03-06",
          lastEvaluatedDayKey: "2026-03-06",
        },
        reminder: {
          enabled: true,
          localTime: "20:15",
          timezone: "Asia/Ulaanbaatar",
          lastScheduledNotificationId: "notification-1",
        },
      },
      storage,
      "2026-03-06T04:40:00.000Z"
    );
    const rehydrated = await readHabitPreferences(storage);

    expect(persisted.version).toBe(HABIT_PREFERENCES_SCHEMA_VERSION);
    expect(rehydrated).toEqual(persisted);
    expect(storage.setItem).toHaveBeenCalledWith(
      HABIT_PREFERENCES_STORAGE_KEY,
      JSON.stringify(persisted)
    );
  });

  it("returns defaults when no stored payload exists", async () => {
    const storage = createMemoryStorage();
    const readResult = await readHabitPreferences(storage);

    expect(readResult).toEqual({
      version: HABIT_PREFERENCES_SCHEMA_VERSION,
      goal: {
        activeLessonsPerDay: 1,
        activeEffectiveFromDayKey: null,
        pendingLessonsPerDay: null,
        pendingEffectiveFromDayKey: null,
      },
      streak: {
        currentStreak: 0,
        longestStreak: 0,
        lastAchievedDayKey: null,
        lastEvaluatedDayKey: null,
      },
      reminder: {
        enabled: false,
        localTime: "19:00",
        timezone: null,
        lastScheduledNotificationId: null,
      },
      updatedAt: "1970-01-01T00:00:00.000Z",
    });
  });

  it("removes corrupted payloads and falls back to defaults", async () => {
    const storage = createMemoryStorage();
    await storage.setItem(HABIT_PREFERENCES_STORAGE_KEY, "{broken-json");

    const readResult = await readHabitPreferences(storage);

    expect(readResult.goal.activeLessonsPerDay).toBe(1);
    expect(storage.removeItem).toHaveBeenCalledWith(HABIT_PREFERENCES_STORAGE_KEY);
  });

  it("removes version-mismatched payloads and falls back to defaults", async () => {
    const storage = createMemoryStorage();
    await storage.setItem(
      HABIT_PREFERENCES_STORAGE_KEY,
      JSON.stringify({
        version: 99,
        goal: {
          activeLessonsPerDay: 3,
          activeEffectiveFromDayKey: "2026-03-06",
          pendingLessonsPerDay: null,
          pendingEffectiveFromDayKey: null,
        },
        streak: {
          currentStreak: 2,
          longestStreak: 2,
          lastAchievedDayKey: "2026-03-06",
          lastEvaluatedDayKey: "2026-03-06",
        },
        reminder: {
          enabled: false,
          localTime: "19:00",
          timezone: null,
          lastScheduledNotificationId: null,
        },
        updatedAt: "2026-03-06T04:40:00.000Z",
      })
    );

    const readResult = await readHabitPreferences(storage);

    expect(readResult.version).toBe(HABIT_PREFERENCES_SCHEMA_VERSION);
    expect(readResult.goal.activeLessonsPerDay).toBe(1);
    expect(storage.removeItem).toHaveBeenCalledWith(HABIT_PREFERENCES_STORAGE_KEY);
  });

  it("clears persisted habit preferences", async () => {
    const storage = createMemoryStorage();
    await persistHabitPreferences(
      {
        goal: {
          activeLessonsPerDay: 2,
          activeEffectiveFromDayKey: "2026-03-06",
          pendingLessonsPerDay: null,
          pendingEffectiveFromDayKey: null,
        },
        streak: {
          currentStreak: 1,
          longestStreak: 1,
          lastAchievedDayKey: "2026-03-06",
          lastEvaluatedDayKey: "2026-03-06",
        },
        reminder: {
          enabled: false,
          localTime: "19:00",
          timezone: null,
          lastScheduledNotificationId: null,
        },
      },
      storage,
      "2026-03-06T04:40:00.000Z"
    );

    await clearHabitPreferences(storage);
    const readResult = await readHabitPreferences(storage);

    expect(readResult.goal.activeLessonsPerDay).toBe(1);
    expect(storage.removeItem).toHaveBeenCalledWith(HABIT_PREFERENCES_STORAGE_KEY);
  });
});
