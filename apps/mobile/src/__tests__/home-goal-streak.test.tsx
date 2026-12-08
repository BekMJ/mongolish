import React from "react";
import renderer, { act } from "react-test-renderer";
import { HomeScreen } from "../features/home/screens/HomeScreen";
import { readProgressionLedger } from "../features/curriculum/progression/progressionLedger";
import {
  addDaysToDayKey,
  toLocalDayKey,
} from "../features/habits/engine/goalStreakEngine";
import { reconcileReminderLifecycle } from "../features/habits/notifications/reminderLifecycle";
import {
  HABIT_PREFERENCES_SCHEMA_VERSION,
  createDefaultHabitPreferences,
  persistHabitPreferences,
  readHabitPreferences,
} from "../features/habits/storage/habitPreferencesStorage";
import { useSession } from "../features/session/providers/SessionProvider";
import mnProgress from "../i18n/locales/mn/progress.json";
import { i18n, initializeI18n } from "../i18n";
import { ThemeProvider } from "../ui/theme/ThemeProvider";

jest.mock("@react-navigation/native", () => {
  const React = require("react");
  const actual = jest.requireActual("@react-navigation/native");

  return {
    ...actual,
    useFocusEffect: (effect: () => void | (() => void)) => {
      React.useEffect(() => {
        const cleanup = effect();
        return cleanup;
      }, [effect]);
    },
  };
});

jest.mock("../features/habits/notifications/reminderLifecycle", () => ({
  reconcileReminderLifecycle: jest.fn(),
  updateReminderSettings: jest.fn(),
}));

jest.mock("../features/session/providers/SessionProvider", () => {
  const actual = jest.requireActual("../features/session/providers/SessionProvider");

  return {
    ...actual,
    useSession: jest.fn(),
  };
});

jest.mock("../features/curriculum/progression/progressionLedger", () => {
  const actual = jest.requireActual("../features/curriculum/progression/progressionLedger");

  return {
    ...actual,
    readProgressionLedger: jest.fn(async () => ({})),
  };
});

jest.mock("../features/habits/storage/habitPreferencesStorage", () => {
  const actual = jest.requireActual("../features/habits/storage/habitPreferencesStorage");

  return {
    ...actual,
    readHabitPreferences: jest.fn(async () => actual.createDefaultHabitPreferences()),
    persistHabitPreferences: jest.fn(async (input: any, _storage?: any, updatedAt?: string) => ({
      ...input,
      version: actual.HABIT_PREFERENCES_SCHEMA_VERSION,
      updatedAt: updatedAt ?? "2026-03-06T05:00:00.000Z",
    })),
  };
});

jest.mock("../ui/motion/useMotionPreferences", () => {
  const actual = jest.requireActual("../ui/motion/useMotionPreferences");

  return {
    ...actual,
    useMotionPreferences: () => ({
      allowsMotion: false,
      durations: {
        quick: 0,
        standard: 0,
        emphasis: 0,
        transition: 0,
      },
      distances: {
        entrance: 0,
      },
    }),
  };
});

const mockedUseSession = useSession as jest.MockedFunction<typeof useSession>;
const mockedReadProgressionLedger = readProgressionLedger as jest.MockedFunction<
  typeof readProgressionLedger
>;
const mockedReadHabitPreferences = readHabitPreferences as jest.MockedFunction<
  typeof readHabitPreferences
>;
const mockedReconcileReminderLifecycle = reconcileReminderLifecycle as jest.MockedFunction<
  typeof reconcileReminderLifecycle
>;
const mockedPersistHabitPreferences = persistHabitPreferences as jest.MockedFunction<
  typeof persistHabitPreferences
>;

interface LocaleObject {
  [key: string]: string | LocaleObject;
}

type LocaleValue = string | LocaleObject;

const hasPath = (source: Record<string, LocaleValue>, path: string): boolean => {
  return path.split(".").every((segment, index, parts) => {
    const parentPath = parts.slice(0, index);
    let cursor: LocaleValue = source;

    for (const item of parentPath) {
      if (typeof cursor !== "object" || cursor === null || !(item in cursor)) {
        return false;
      }
      cursor = (cursor as Record<string, LocaleValue>)[item];
    }

    return typeof cursor === "object" && cursor !== null && segment in cursor;
  });
};

const REQUIRED_GOAL_STREAK_KEYS = [
  "home.goalStreakTitle",
  "home.goalSelectorLabel",
  "home.goalProgress",
  "home.streakValue",
  "home.goalAchievedToday",
  "home.goalRemainingLessons",
  "home.goalNextDayEffective",
];

const createHomeProps = () => {
  return {
    navigation: {
      navigate: jest.fn(),
    },
    route: {
      key: "home-goal-streak-test-key",
      name: "home",
      params: undefined,
    },
  } as any;
};

const createGuestSessionContext = () =>
  ({
    state: {
      status: "guest",
      guestId: "guest-001",
      onboardingCompleted: true,
      authSession: null,
      sessionErrorKey: null,
    },
    route: "home",
    completeOnboarding: jest.fn(async () => undefined),
    continueAsGuest: jest.fn(async () => undefined),
    deleteAccount: jest.fn(async () => ({ mode: "guest_local", requestedAt: "2026-05-04T00:00:00.000Z" })),
    signIn: jest.fn(async () => undefined),
    signOut: jest.fn(async () => undefined),
    invalidateSession: jest.fn(async () => undefined),
    clearSessionError: jest.fn(),
  }) as ReturnType<typeof useSession>;

describe("PROG-03/PROG-04 home goal and streak surface", () => {
  let storedPreferences = createDefaultHabitPreferences();

  beforeAll(async () => {
    await initializeI18n();
    await i18n.changeLanguage("mn");
  });

  beforeEach(() => {
    const todayDayKey = toLocalDayKey(new Date(), "UTC") || new Date().toISOString().slice(0, 10);
    const tomorrowDayKey = addDaysToDayKey(todayDayKey, 1);

    storedPreferences = {
      ...createDefaultHabitPreferences(),
      goal: {
        activeLessonsPerDay: 2,
        activeEffectiveFromDayKey: todayDayKey,
        pendingLessonsPerDay: 4,
        pendingEffectiveFromDayKey: tomorrowDayKey,
      },
      streak: {
        currentStreak: 3,
        longestStreak: 5,
        lastAchievedDayKey: todayDayKey,
        lastEvaluatedDayKey: todayDayKey,
      },
      reminder: {
        enabled: false,
        localTime: "19:00",
        timezone: "UTC",
        lastScheduledNotificationId: null,
      },
      updatedAt: "2026-03-06T05:00:00.000Z",
    };

    mockedUseSession.mockReset();
    mockedReadProgressionLedger.mockReset();
    mockedReadHabitPreferences.mockReset();
    mockedReconcileReminderLifecycle.mockReset();
    mockedPersistHabitPreferences.mockReset();

    mockedUseSession.mockReturnValue(createGuestSessionContext());
    mockedReadProgressionLedger.mockResolvedValue({
      "lesson-greetings-hello": {
        attempts: 2,
        bestAccuracy: 0.92,
        passed: true,
        completedAt: new Date().toISOString(),
      },
    });
    mockedReadHabitPreferences.mockImplementation(async () => storedPreferences);
    mockedReconcileReminderLifecycle.mockResolvedValue({
      permissionState: "undetermined",
      preferences: storedPreferences,
      status: "skipped",
    });
    mockedPersistHabitPreferences.mockImplementation(async (input: any) => {
      storedPreferences = {
        ...input,
        version: HABIT_PREFERENCES_SCHEMA_VERSION,
        updatedAt: "2026-03-06T05:01:00.000Z",
      };
      return storedPreferences;
    });
  });

  it("registers required Mongolian goal and streak keys", () => {
    const progressLocale = mnProgress as Record<string, LocaleValue>;
    const missingKeys = REQUIRED_GOAL_STREAK_KEYS.filter((key) => !hasPath(progressLocale, key));

    expect(missingKeys).toEqual([]);
    expect(i18n.t("home.goalStreakTitle", { ns: "progress" })).toBe("Зорилго ба тасралтгүй өдөр");
  });

  it("renders goal progress, streak value, and next-day-effective message", async () => {
    const todayDayKey = toLocalDayKey(new Date(), "UTC") || new Date().toISOString().slice(0, 10);
    const tomorrowDayKey = addDaysToDayKey(todayDayKey, 1);

    const props = createHomeProps();
    let tree: renderer.ReactTestRenderer;

    await act(async () => {
      tree = renderer.create(
        <ThemeProvider>
          <HomeScreen {...props} />
        </ThemeProvider>
      );
    });
    await act(async () => undefined);

    expect(tree!.root.findByProps({ testID: "home-goal-progress" }).props.children).toBe(
      i18n.t("home.goalProgress", {
        ns: "progress",
        completed: 1,
        goal: 2,
      })
    );
    expect(tree!.root.findByProps({ testID: "home-streak-value" }).props.children).toBe(
      i18n.t("home.streakValue", {
        ns: "progress",
        streak: 3,
      })
    );

    act(() => {
      tree!.root.findByProps({ testID: "home-goal-disclosure-toggle" }).props.onPress();
    });

    expect(tree!.root.findByProps({ testID: "home-goal-next-day-message" }).props.children).toBe(
      i18n.t("home.goalNextDayEffective", {
        ns: "progress",
        goal: 4,
        day: tomorrowDayKey,
      })
    );

    act(() => {
      tree!.unmount();
    });
  });

  it("persists goal selection as a next-day-effective update", async () => {
    const todayDayKey = toLocalDayKey(new Date(), "UTC") || new Date().toISOString().slice(0, 10);
    const tomorrowDayKey = addDaysToDayKey(todayDayKey, 1);

    storedPreferences = {
      ...storedPreferences,
      goal: {
        activeLessonsPerDay: 1,
        activeEffectiveFromDayKey: todayDayKey,
        pendingLessonsPerDay: null,
        pendingEffectiveFromDayKey: null,
      },
      streak: {
        currentStreak: 0,
        longestStreak: 0,
        lastAchievedDayKey: null,
        lastEvaluatedDayKey: todayDayKey,
      },
    };
    mockedReadProgressionLedger.mockResolvedValue({});

    const props = createHomeProps();
    let tree: renderer.ReactTestRenderer;

    await act(async () => {
      tree = renderer.create(
        <ThemeProvider>
          <HomeScreen {...props} />
        </ThemeProvider>
      );
    });
    await act(async () => undefined);

    act(() => {
      tree!.root.findByProps({ testID: "home-goal-disclosure-toggle" }).props.onPress();
    });

    const option = tree!.root.findByProps({ testID: "home-goal-option-3" });
    act(() => {
      option.props.onPress();
    });
    await act(async () => undefined);

    const queuedPersistCall = mockedPersistHabitPreferences.mock.calls.find(
      ([input]) => input.goal.pendingLessonsPerDay === 3
    );

    expect(queuedPersistCall).toBeDefined();
    expect(queuedPersistCall?.[0].goal.pendingEffectiveFromDayKey).toBe(tomorrowDayKey);
    expect(tree!.root.findByProps({ testID: "home-goal-next-day-message" }).props.children).toBe(
      i18n.t("home.goalNextDayEffective", {
        ns: "progress",
        goal: 3,
        day: tomorrowDayKey,
      })
    );

    act(() => {
      tree!.unmount();
    });
  });

  it("shows a dismissible streak reaction after the daily goal is achieved", async () => {
    mockedReadProgressionLedger.mockResolvedValue({
      "lesson-greetings-hello": {
        attempts: 2,
        bestAccuracy: 0.92,
        passed: true,
        completedAt: new Date().toISOString(),
      },
      "lesson-greetings-questions": {
        attempts: 1,
        bestAccuracy: 0.88,
        passed: true,
        completedAt: new Date().toISOString(),
      },
    });

    const props = createHomeProps();
    let tree: renderer.ReactTestRenderer;

    await act(async () => {
      tree = renderer.create(
        <ThemeProvider>
          <HomeScreen {...props} />
        </ThemeProvider>
      );
    });
    await act(async () => undefined);

    expect(tree!.root.findByProps({ testID: "home-streak-reaction" })).toBeDefined();

    act(() => {
      tree!.root.findByProps({ testID: "home-streak-reaction-dismiss" }).props.onPress();
    });

    expect(tree!.root.findAllByProps({ testID: "home-streak-reaction" })).toHaveLength(0);

    act(() => {
      tree!.unmount();
    });
  });
});
