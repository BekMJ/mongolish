import AsyncStorage from "@react-native-async-storage/async-storage";
import React from "react";
import renderer, { act } from "react-test-renderer";
import * as SecureStore from "expo-secure-store";
import {
  persistLessonProgress,
  readProgressionLedger,
} from "../features/curriculum/progression/progressionLedger";
import * as habitPreferencesStorage from "../features/habits/storage/habitPreferencesStorage";
import {
  createDefaultHabitPreferences,
  persistHabitPreferences,
  readHabitPreferences,
} from "../features/habits/storage/habitPreferencesStorage";
import {
  SessionProvider,
  useSession,
} from "../features/session/providers/SessionProvider";
import {
  persistGuestSession,
  readPersistedSession,
} from "../features/session/storage/sessionStorage";
import type { AuthSession } from "../features/session/state/sessionMachine";
import {
  createDefaultAccountSyncState,
  persistAccountSyncState,
  readAccountSyncState,
} from "../features/sync/storage/syncStateStorage";

jest.mock("expo-secure-store", () => ({
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => undefined),
  deleteItemAsync: jest.fn(async () => undefined),
}));

const mockedAsyncStorage = AsyncStorage as jest.Mocked<typeof AsyncStorage>;
const mockedSecureStore = SecureStore as jest.Mocked<typeof SecureStore>;

type SessionContextSnapshot = ReturnType<typeof useSession>;

const Probe = ({
  onChange,
}: {
  onChange: (session: SessionContextSnapshot) => void;
}) => {
  const session = useSession();

  React.useEffect(() => {
    onChange(session);
  }, [onChange, session]);

  return null;
};

const buildAuthSession = (userId: string): AuthSession => {
  return {
    accessToken: `access-${userId}`,
    refreshToken: `refresh-${userId}`,
    userId,
    email: `${userId}@example.com`,
    issuedAt: "2026-03-06T12:00:00.000Z",
    expiresAt: null,
  };
};

const wireAsyncStorage = () => {
  const store = new Map<string, string>();

  mockedAsyncStorage.getItem.mockImplementation(async (key: string) => store.get(key) ?? null);
  mockedAsyncStorage.setItem.mockImplementation(async (key: string, value: string) => {
    store.set(key, value);
  });
  mockedAsyncStorage.removeItem.mockImplementation(async (key: string) => {
    store.delete(key);
  });
  mockedAsyncStorage.clear.mockImplementation(async () => {
    store.clear();
  });
  mockedAsyncStorage.getAllKeys.mockImplementation(async () => Array.from(store.keys()));
  mockedAsyncStorage.multiGet.mockImplementation(async (keys: readonly string[]) => {
    return keys.map((key) => [key, store.get(key) ?? null]);
  });
  mockedAsyncStorage.multiSet.mockImplementation(async (entries: readonly (readonly [string, string])[]) => {
    entries.forEach(([key, value]) => {
      store.set(key, value);
    });
  });
  mockedAsyncStorage.multiRemove.mockImplementation(async (keys: readonly string[]) => {
    keys.forEach((key) => {
      store.delete(key);
    });
  });
};

const wireSecureStore = () => {
  const store = new Map<string, string>();

  mockedSecureStore.getItemAsync.mockImplementation(async (key: string) => store.get(key) ?? null);
  mockedSecureStore.setItemAsync.mockImplementation(async (key: string, value: string) => {
    store.set(key, value);
  });
  mockedSecureStore.deleteItemAsync.mockImplementation(async (key: string) => {
    store.delete(key);
  });
};

const flushBootstrap = async () => {
  for (let index = 0; index < 4; index += 1) {
    await act(async () => {
      await Promise.resolve();
    });
  }
};

const renderSessionProvider = async () => {
  let currentSession: SessionContextSnapshot | null = null;
  let tree!: renderer.ReactTestRenderer;

  await act(async () => {
    tree = renderer.create(
      <SessionProvider>
        <Probe
          onChange={(session) => {
            currentSession = session;
          }}
        />
      </SessionProvider>
    );
  });

  await flushBootstrap();

  if (!currentSession) {
    throw new Error("Session probe did not receive provider state.");
  }

  return {
    tree,
    getSession: () => {
      if (!currentSession) {
        throw new Error("Session probe lost provider state.");
      }

      return currentSession;
    },
  };
};

describe("ACCS-04 guest account linking", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    wireAsyncStorage();
    wireSecureStore();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("merges guest learning history into the authenticated account without data loss", async () => {
    await persistGuestSession("guest-001", true);
    await persistLessonProgress(
      {
        lessonId: "lesson-intro",
        attempts: 2,
        accuracy: 0.6,
        passed: false,
      },
      undefined,
      "2026-03-06T08:00:00.000Z"
    );
    await persistHabitPreferences(
      {
        goal: {
          activeLessonsPerDay: 4,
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
          enabled: true,
          localTime: "20:15",
          timezone: "Asia/Ulaanbaatar",
          lastScheduledNotificationId: "notif-guest",
        },
      },
      undefined,
      "2026-03-06T08:05:00.000Z"
    );
    await persistAccountSyncState("user-merge", {
      ...createDefaultAccountSyncState(),
      progression: {
        "lesson-intro": {
          attempts: 1,
          bestAccuracy: 0.9,
          passed: true,
          completedAt: "2026-03-05T09:00:00.000Z",
        },
        "lesson-review": {
          attempts: 1,
          bestAccuracy: 0.7,
          passed: false,
          completedAt: "2026-03-04T09:00:00.000Z",
        },
      },
      habits: {
        ...createDefaultHabitPreferences(),
        goal: {
          activeLessonsPerDay: 2,
          activeEffectiveFromDayKey: "2026-03-05",
          pendingLessonsPerDay: null,
          pendingEffectiveFromDayKey: null,
        },
        updatedAt: "2026-03-05T08:00:00.000Z",
      },
    });

    const { tree, getSession } = await renderSessionProvider();

    expect(getSession().state.status).toBe("guest");

    await act(async () => {
      await getSession().signIn(buildAuthSession("user-merge"));
    });

    const persistedSession = await readPersistedSession();
    const progression = await readProgressionLedger();
    const habits = await readHabitPreferences();
    const accountState = await readAccountSyncState("user-merge");

    expect(getSession().state.status).toBe("authenticated");
    expect(persistedSession?.auth?.userId).toBe("user-merge");
    expect(progression).toEqual({
      "lesson-intro": {
        attempts: 3,
        bestAccuracy: 0.9,
        passed: true,
        completedAt: "2026-03-06T08:00:00.000Z",
      },
      "lesson-review": {
        attempts: 1,
        bestAccuracy: 0.7,
        passed: false,
        completedAt: "2026-03-04T09:00:00.000Z",
      },
    });
    expect(habits.goal.activeLessonsPerDay).toBe(4);
    expect(habits.reminder.localTime).toBe("20:15");
    expect(accountState.linkedGuestIds).toEqual(["guest-001"]);
    expect(accountState.mergePending).toBeNull();
    expect(accountState.progression).toEqual(progression);
    expect(accountState.habits).toEqual({
      ...habits,
      reminder: {
        ...habits.reminder,
        lastScheduledNotificationId: null,
      },
    });

    act(() => {
      tree.unmount();
    });
  });

  it("does not duplicate merge side effects across repeated sign-ins", async () => {
    await persistGuestSession("guest-repeat", true);
    await persistLessonProgress(
      {
        lessonId: "lesson-repeat",
        attempts: 2,
        accuracy: 0.75,
        passed: true,
      },
      undefined,
      "2026-03-06T08:00:00.000Z"
    );
    await persistHabitPreferences(
      {
        ...createDefaultHabitPreferences(),
        goal: {
          activeLessonsPerDay: 3,
          activeEffectiveFromDayKey: "2026-03-06",
          pendingLessonsPerDay: null,
          pendingEffectiveFromDayKey: null,
        },
      },
      undefined,
      "2026-03-06T08:05:00.000Z"
    );

    const { tree, getSession } = await renderSessionProvider();
    const authSession = buildAuthSession("user-repeat");

    await act(async () => {
      await getSession().signIn(authSession);
    });

    const firstAccountState = await readAccountSyncState("user-repeat");

    await act(async () => {
      await getSession().signIn(authSession);
    });

    const secondAccountState = await readAccountSyncState("user-repeat");

    expect(secondAccountState.linkedGuestIds).toEqual(["guest-repeat"]);
    expect(secondAccountState.progression["lesson-repeat"]).toEqual({
      attempts: 2,
      bestAccuracy: 0.75,
      passed: true,
      completedAt: "2026-03-06T08:00:00.000Z",
    });
    expect(secondAccountState.progression).toEqual(firstAccountState.progression);
    expect(secondAccountState.lastMergeCompletedAt).toBe(firstAccountState.lastMergeCompletedAt);

    act(() => {
      tree.unmount();
    });
  });

  it("records retry metadata on merge failure and succeeds on the next sign-in", async () => {
    await persistGuestSession("guest-retry", true);
    await persistLessonProgress(
      {
        lessonId: "lesson-retry",
        attempts: 1,
        accuracy: 0.8,
        passed: true,
      },
      undefined,
      "2026-03-06T08:00:00.000Z"
    );
    await persistHabitPreferences(
      {
        ...createDefaultHabitPreferences(),
        goal: {
          activeLessonsPerDay: 2,
          activeEffectiveFromDayKey: "2026-03-06",
          pendingLessonsPerDay: null,
          pendingEffectiveFromDayKey: null,
        },
      },
      undefined,
      "2026-03-06T08:05:00.000Z"
    );

    const persistHabitPreferencesSpy = jest
      .spyOn(habitPreferencesStorage, "persistHabitPreferences")
      .mockImplementationOnce(async () => {
        throw new Error("simulated habit merge failure");
      });

    const { tree, getSession } = await renderSessionProvider();
    const authSession = buildAuthSession("user-retry");

    await act(async () => {
      await getSession().signIn(authSession);
    });

    const pendingState = await readAccountSyncState("user-retry");
    const progressionAfterFailure = await readProgressionLedger();

    expect(getSession().state.status).toBe("authenticated");
    expect(pendingState.linkedGuestIds).toEqual([]);
    expect(pendingState.mergePending).toEqual(
      expect.objectContaining({
        guestId: "guest-retry",
        retryCount: 1,
      })
    );
    expect(progressionAfterFailure["lesson-retry"]).toEqual({
      attempts: 1,
      bestAccuracy: 0.8,
      passed: true,
      completedAt: "2026-03-06T08:00:00.000Z",
    });

    expect(persistHabitPreferencesSpy).toHaveBeenCalled();

    await act(async () => {
      await getSession().signIn(authSession);
    });

    const recoveredState = await readAccountSyncState("user-retry");

    expect(recoveredState.linkedGuestIds).toEqual(["guest-retry"]);
    expect(recoveredState.mergePending).toBeNull();
    expect(recoveredState.progression["lesson-retry"]?.attempts).toBe(1);

    act(() => {
      tree.unmount();
    });
  });
});
