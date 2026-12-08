import React from "react";
import renderer, { act } from "react-test-renderer";
import { HomeScreen } from "../features/home/screens/HomeScreen";
import {
  persistLessonProgress,
  ProgressionLedger,
  readProgressionLedger,
} from "../features/curriculum/progression/progressionLedger";
import { LessonSessionScreen } from "../features/lesson/screens/LessonSessionScreen";
import {
  clearPersistedLessonDraft,
  LESSON_DRAFT_SCHEMA_VERSION,
  persistLessonDraft,
  readPersistedLessonDraft,
} from "../features/lesson/storage/lessonDraftStorage";
import { reconcileReminderLifecycle } from "../features/habits/notifications/reminderLifecycle";
import { createDefaultHabitPreferences } from "../features/habits/storage/habitPreferencesStorage";
import { useSession } from "../features/session/providers/SessionProvider";
import mnProgress from "../i18n/locales/mn/progress.json";
import { i18n, initializeI18n } from "../i18n";
import { ThemeProvider } from "../ui/theme/ThemeProvider";
import { renderWithTheme } from "./renderWithTheme";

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
    persistLessonProgress: jest.fn(async () => ({
      attempts: 0,
      bestAccuracy: 0,
      passed: false,
      completedAt: "2026-03-06T05:00:00.000Z",
    })),
  };
});

jest.mock("../features/lesson/storage/lessonDraftStorage", () => {
  const actual = jest.requireActual("../features/lesson/storage/lessonDraftStorage");

  return {
    ...actual,
    readPersistedLessonDraft: jest.fn(),
    persistLessonDraft: jest.fn(async (input: any) => ({
      ...input,
      version: actual.LESSON_DRAFT_SCHEMA_VERSION,
      capturedAt: "2026-03-06T05:00:00.000Z",
    })),
    clearPersistedLessonDraft: jest.fn(async () => undefined),
  };
});

jest.mock("../features/habits/notifications/reminderLifecycle", () => ({
  reconcileReminderLifecycle: jest.fn(),
  updateReminderSettings: jest.fn(),
}));

jest.mock("../features/sync/orchestration/syncOrchestrator", () => ({
  triggerAuthenticatedSync: jest.fn(async () => ({
    status: "synced",
    revision: "mock-sync-rev-1",
    attempts: 1,
    didPull: true,
    didPush: true,
    conflictRetries: 0,
  })),
  triggerPersistedSessionSync: jest.fn(async () => ({
    status: "skipped",
    reason: "missing-auth-session",
  })),
}));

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
const mockedReadProgressionLedger = readProgressionLedger as jest.MockedFunction<typeof readProgressionLedger>;
const mockedPersistLessonProgress = persistLessonProgress as jest.MockedFunction<typeof persistLessonProgress>;
const mockedReadPersistedLessonDraft = readPersistedLessonDraft as jest.MockedFunction<
  typeof readPersistedLessonDraft
>;
const mockedReconcileReminderLifecycle = reconcileReminderLifecycle as jest.MockedFunction<
  typeof reconcileReminderLifecycle
>;
const mockedPersistLessonDraft = persistLessonDraft as jest.MockedFunction<typeof persistLessonDraft>;
const mockedClearPersistedLessonDraft = clearPersistedLessonDraft as jest.MockedFunction<
  typeof clearPersistedLessonDraft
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

const REQUIRED_PROGRESS_KEYS = [
  "home.summaryTitle",
  "home.lessonCompletion",
  "home.unitCompletion",
  "home.totalXp",
  "lessonCompletion.xpDelta",
  "lessonCompletion.xpTotal",
];

const createHomeProps = () => {
  return {
    navigation: {
      navigate: jest.fn(),
    },
    route: {
      key: "home-progress-dashboard-test-key",
      name: "home",
      params: undefined,
    },
  } as any;
};

const createLessonProps = (lessonId = "lesson-greetings-hello") => {
  return {
    navigation: {
      navigate: jest.fn(),
    },
    route: {
      key: "lesson-progress-dashboard-test-key",
      name: "LessonSession",
      params: { lessonId },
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

const createAuthenticatedSessionContext = () =>
  ({
    state: {
      status: "authenticated",
      guestId: "guest-001",
      onboardingCompleted: true,
      authSession: {
        accessToken: "token",
        refreshToken: "refresh",
        userId: "user-1",
        email: "learner@example.com",
        issuedAt: "2026-03-06T05:00:00.000Z",
        expiresAt: null,
      },
      sessionErrorKey: null,
    },
    route: "home",
    completeOnboarding: jest.fn(async () => undefined),
    continueAsGuest: jest.fn(async () => undefined),
    deleteAccount: jest.fn(async () => ({ mode: "remote_requested", requestedAt: "2026-05-04T00:00:00.000Z" })),
    signIn: jest.fn(async () => undefined),
    signOut: jest.fn(async () => undefined),
    invalidateSession: jest.fn(async () => undefined),
    clearSessionError: jest.fn(),
  }) as ReturnType<typeof useSession>;

describe("PROG-01/PROG-02 home dashboard and lesson completion XP flow", () => {
  beforeAll(async () => {
    await initializeI18n();
    await i18n.changeLanguage("mn");
  });

  beforeEach(() => {
    mockedUseSession.mockReset();
    mockedReadProgressionLedger.mockReset();
    mockedPersistLessonProgress.mockReset();
    mockedReadPersistedLessonDraft.mockReset();
    mockedReconcileReminderLifecycle.mockReset();
    mockedPersistLessonDraft.mockReset();
    mockedClearPersistedLessonDraft.mockReset();

    mockedUseSession.mockReturnValue(createGuestSessionContext());
    mockedReadProgressionLedger.mockResolvedValue({});
    mockedPersistLessonProgress.mockResolvedValue({
      attempts: 0,
      bestAccuracy: 0,
      passed: false,
      completedAt: "2026-03-06T05:00:00.000Z",
    });
    mockedReadPersistedLessonDraft.mockResolvedValue(null);
    mockedReconcileReminderLifecycle.mockResolvedValue({
      permissionState: "undetermined",
      preferences: createDefaultHabitPreferences(),
      status: "skipped",
    });
    mockedPersistLessonDraft.mockImplementation(async (input: any) => ({
      ...input,
      version: LESSON_DRAFT_SCHEMA_VERSION,
      capturedAt: "2026-03-06T05:00:00.000Z",
    }));
    mockedClearPersistedLessonDraft.mockResolvedValue(undefined);
  });

  it("registers required Mongolian progress namespace keys and resolves copy", () => {
    const progressLocale = mnProgress as Record<string, LocaleValue>;
    const missingKeys = REQUIRED_PROGRESS_KEYS.filter((key) => !hasPath(progressLocale, key));

    expect(missingKeys).toEqual([]);
    expect(i18n.t("home.summaryTitle", { ns: "progress" })).toBe("Ахицын тойм");
    expect(i18n.t("lessonCompletion.xpTotal", { ns: "progress", xp: 95 })).toBe("Нийт XP: 95");
  });

  it("renders selector-driven lesson/unit completion and cumulative XP on Home", async () => {
    const homeLedger: ProgressionLedger = {
      "lesson-greetings-hello": {
        attempts: 2,
        bestAccuracy: 0.95,
        passed: true,
        completedAt: "2026-03-06T05:01:00.000Z",
      },
      "lesson-greetings-questions": {
        attempts: 2,
        bestAccuracy: 0.84,
        passed: true,
        completedAt: "2026-03-06T05:02:00.000Z",
      },
      "lesson-greetings-review": {
        attempts: 2,
        bestAccuracy: 0.71,
        passed: true,
        completedAt: "2026-03-06T05:03:00.000Z",
      },
      "lesson-routine-start": {
        attempts: 1,
        bestAccuracy: 0.66,
        passed: false,
        completedAt: "2026-03-06T05:04:00.000Z",
      },
    };
    mockedUseSession.mockReturnValue(createAuthenticatedSessionContext());
    mockedReadProgressionLedger.mockResolvedValue(homeLedger);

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

    expect(tree!.root.findByProps({ testID: "home-progress-lessons" }).props.children).toBe(
      i18n.t("home.lessonCompletion", {
        ns: "progress",
        completed: 4,
        total: 132,
      })
    );
    expect(tree!.root.findByProps({ testID: "home-progress-units" }).props.children).toBe(
      i18n.t("home.unitCompletion", {
        ns: "progress",
        completed: 1,
        total: 44,
      })
    );
    expect(tree!.root.findByProps({ testID: "home-progress-xp" }).props.children).toBe(
      i18n.t("home.totalXp", {
        ns: "progress",
        xp: 316,
      })
    );
    expect(tree!.root.findByProps({ testID: "home-goal-progress-track" })).toBeDefined();
    expect(tree!.root.findByProps({ testID: "home-goal-progress-fill" })).toBeDefined();

    const curriculumButton = tree!.root.findByProps({ testID: "home-open-curriculum" });
    act(() => {
      curriculumButton.props.onPress();
    });
    expect(props.navigation.navigate).toHaveBeenCalledWith("curriculum", {
      screen: "LessonObjective",
      params: {
        lessonId: "lesson-routine-start",
      },
    });

    act(() => {
      tree!.unmount();
    });
  });

  it("shows XP delta and cumulative XP on lesson completion after persistence update", async () => {
    mockedReadProgressionLedger.mockResolvedValue({
      "lesson-greetings-hello": {
        attempts: 7,
        bestAccuracy: 0.6,
        passed: true,
        completedAt: "2026-03-06T05:09:00.000Z",
      },
    });
    mockedPersistLessonProgress.mockResolvedValue({
      attempts: 8,
      bestAccuracy: 0.95,
      passed: true,
      completedAt: "2026-03-06T05:10:00.000Z",
    });

    const props = createLessonProps("lesson-greetings-hello");
    let tree: renderer.ReactTestRenderer;

    await act(async () => {
      tree = renderWithTheme(<LessonSessionScreen {...props} />);
    });
    await act(async () => undefined);

    expect(tree!.root.findByProps({ testID: "lesson-progress-track" })).toBeDefined();
    expect(tree!.root.findByProps({ testID: "lesson-progress-fill" })).toBeDefined();

    const finishButton = tree!.root.findByProps({ testID: "lesson-session-end" });
    act(() => {
      finishButton.props.onPress();
    });
    await act(async () => undefined);

    expect(tree!.root.findAllByProps({ testID: "lesson-session-complete" }).length).toBeGreaterThan(0);
    expect(tree!.root.findByProps({ testID: "lesson-session-xp-delta" }).props.children).toBe(
      i18n.t("lessonCompletion.xpDelta", {
        ns: "progress",
        xp: 35,
      })
    );
    expect(tree!.root.findByProps({ testID: "lesson-session-xp-total" }).props.children).toBe(
      i18n.t("lessonCompletion.xpTotal", {
        ns: "progress",
        xp: 95,
      })
    );
    expect(mockedPersistLessonProgress).toHaveBeenCalledTimes(1);

    act(() => {
      tree!.unmount();
    });
  });
});
