import React from "react";
import renderer, { act } from "react-test-renderer";
import { HomeScreen } from "../features/home/screens/HomeScreen";
import { readProgressionLedger } from "../features/curriculum/progression/progressionLedger";
import {
  reconcileReminderLifecycle,
  updateReminderSettings,
} from "../features/habits/notifications/reminderLifecycle";
import {
  HABIT_PREFERENCES_SCHEMA_VERSION,
  createDefaultHabitPreferences,
  persistHabitPreferences,
  readHabitPreferences,
} from "../features/habits/storage/habitPreferencesStorage";
import { readPersistedOnboardingIntent } from "../features/onboarding/state/onboardingIntentStore";
import { readMistakeLedger } from "../features/personalization/storage/mistakeLedgerStorage";
import { useSession } from "../features/session/providers/SessionProvider";
import { readSpeakingAttemptEvents } from "../features/speaking/storage/speakingAttemptStorage";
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
      updatedAt: updatedAt ?? "2026-03-10T06:00:00.000Z",
    })),
  };
});

jest.mock("../features/habits/notifications/reminderLifecycle", () => ({
  reconcileReminderLifecycle: jest.fn(),
  updateReminderSettings: jest.fn(),
}));

jest.mock("../features/onboarding/state/onboardingIntentStore", () => ({
  readPersistedOnboardingIntent: jest.fn(async () => null),
}));

jest.mock("../features/speaking/storage/speakingAttemptStorage", () => {
  const actual = jest.requireActual("../features/speaking/storage/speakingAttemptStorage");

  return {
    ...actual,
    readSpeakingAttemptEvents: jest.fn(async () => []),
  };
});

jest.mock("../features/personalization/storage/mistakeLedgerStorage", () => {
  const actual = jest.requireActual("../features/personalization/storage/mistakeLedgerStorage");

  return {
    ...actual,
    readMistakeLedger: jest.fn(async () => ({})),
  };
});

jest.mock("../features/sync/orchestration/syncOrchestrator", () => ({
  triggerAuthenticatedSync: jest.fn(async () => ({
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
const mockedReadProgressionLedger = readProgressionLedger as jest.MockedFunction<
  typeof readProgressionLedger
>;
const mockedReadHabitPreferences = readHabitPreferences as jest.MockedFunction<
  typeof readHabitPreferences
>;
const mockedPersistHabitPreferences = persistHabitPreferences as jest.MockedFunction<
  typeof persistHabitPreferences
>;
const mockedReconcileReminderLifecycle = reconcileReminderLifecycle as jest.MockedFunction<
  typeof reconcileReminderLifecycle
>;
const mockedUpdateReminderSettings = updateReminderSettings as jest.MockedFunction<
  typeof updateReminderSettings
>;
const mockedReadPersistedOnboardingIntent = readPersistedOnboardingIntent as jest.MockedFunction<
  typeof readPersistedOnboardingIntent
>;
const mockedReadSpeakingAttemptEvents = readSpeakingAttemptEvents as jest.MockedFunction<
  typeof readSpeakingAttemptEvents
>;
const mockedReadMistakeLedger = readMistakeLedger as jest.MockedFunction<typeof readMistakeLedger>;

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

const REQUIRED_RECOMMENDATION_KEYS = [
  "home.recommendationTitle",
  "home.recommendationEmpty",
  "home.recommendationReasonMistake",
  "home.recommendationReasonSpeaking",
  "home.recommendationReasonIntent",
  "home.recommendationReasonProgress",
];

const createHomeProps = () => {
  return {
    navigation: {
      navigate: jest.fn(),
    },
    route: {
      key: "home-recommendations-test-key",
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

describe("PERS-01/PERS-02 home recommendations", () => {
  beforeAll(async () => {
    await initializeI18n();
    await i18n.changeLanguage("mn");
  });

  beforeEach(() => {
    mockedUseSession.mockReset();
    mockedReadProgressionLedger.mockReset();
    mockedReadHabitPreferences.mockReset();
    mockedPersistHabitPreferences.mockReset();
    mockedReconcileReminderLifecycle.mockReset();
    mockedUpdateReminderSettings.mockReset();
    mockedReadPersistedOnboardingIntent.mockReset();
    mockedReadSpeakingAttemptEvents.mockReset();
    mockedReadMistakeLedger.mockReset();

    mockedUseSession.mockReturnValue(createGuestSessionContext());
    mockedReadProgressionLedger.mockResolvedValue({});
    mockedReadHabitPreferences.mockResolvedValue(createDefaultHabitPreferences());
    mockedPersistHabitPreferences.mockImplementation(async (input: any) => ({
      ...input,
      version: HABIT_PREFERENCES_SCHEMA_VERSION,
      updatedAt: "2026-03-10T06:01:00.000Z",
    }));
    mockedReconcileReminderLifecycle.mockResolvedValue({
      preferences: createDefaultHabitPreferences(),
      permissionState: "undetermined",
      status: "skipped",
    });
    mockedUpdateReminderSettings.mockImplementation(async () => ({
      preferences: createDefaultHabitPreferences(),
      permissionState: "undetermined",
      status: "skipped",
    }));
    mockedReadPersistedOnboardingIntent.mockResolvedValue(null);
    mockedReadSpeakingAttemptEvents.mockResolvedValue([]);
    mockedReadMistakeLedger.mockResolvedValue({});
  });

  it("registers Mongolian recommendation rationale keys", () => {
    const progressLocale = mnProgress as Record<string, LocaleValue>;
    const missingKeys = REQUIRED_RECOMMENDATION_KEYS.filter((key) => !hasPath(progressLocale, key));

    expect(missingKeys).toEqual([]);
    expect(i18n.t("home.recommendationTitle", { ns: "progress" })).toBe("Давтахад санал болгох хичээл");
  });

  it("renders deterministic recommendation ordering with Mongolian rationale", async () => {
    mockedReadProgressionLedger.mockResolvedValue({
      "lesson-greetings-hello": {
        attempts: 2,
        bestAccuracy: 0.62,
        passed: false,
        completedAt: "2026-03-10T05:00:00.000Z",
      },
    });
    mockedReadPersistedOnboardingIntent.mockResolvedValue({
      selected_intents: ["daily_conversation", "travel"],
      intent_skipped: false,
      captured_at: "2026-03-10T05:01:00.000Z",
    });
    mockedReadMistakeLedger.mockResolvedValue({
      "lesson-greetings-hello": {
        lessonId: "lesson-greetings-hello",
        totalMistakes: 4,
        lastMistakeAt: "2026-03-10T05:02:00.000Z",
        byExerciseType: {
          multiple_choice: 2,
          speak_repeat: 2,
        },
        recentHintKeys: ["feedback.explanations.selection.wrongChoice"],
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

    expect(tree!.root.findByProps({ testID: "home-recommendation-lesson-0" }).props.children).toBe(
      i18n.t("curriculum.lessons.greetingsHello.title", { ns: "curriculum" })
    );
    expect(tree!.root.findByProps({ testID: "home-recommendation-reason-0" }).props.children).toBe(
      i18n.t("home.recommendationReasonMistake", { ns: "progress" })
    );
    expect(tree!.root.findAllByProps({ testID: "home-recommendation-lesson-1" })).toHaveLength(0);

    act(() => {
      tree!.root.findByProps({ testID: "home-recommendation-disclosure-toggle" }).props.onPress();
    });

    expect(tree!.root.findByProps({ testID: "home-recommendation-lesson-1" }).props.children).toBe(
      i18n.t("curriculum.lessons.routineReview.title", { ns: "curriculum" })
    );
    expect(tree!.root.findByProps({ testID: "home-recommendation-reason-1" }).props.children).toBe(
      i18n.t("home.recommendationReasonIntent", { ns: "progress" })
    );

    act(() => {
      tree!.unmount();
    });
  });

  it("falls back to progress rationale when intent and mistake signals are missing", async () => {
    mockedReadProgressionLedger.mockResolvedValue({
      "lesson-greetings-hello": {
        attempts: 1,
        bestAccuracy: 0.9,
        passed: true,
        completedAt: "2026-03-10T05:10:00.000Z",
      },
    });
    mockedReadPersistedOnboardingIntent.mockResolvedValue({
      selected_intents: [],
      intent_skipped: true,
      captured_at: "2026-03-10T05:11:00.000Z",
    });
    mockedReadMistakeLedger.mockResolvedValue({});
    mockedReadSpeakingAttemptEvents.mockResolvedValue([]);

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

    expect(tree!.root.findByProps({ testID: "home-recommendation-lesson-0" }).props.children).toBe(
      i18n.t("curriculum.lessons.greetingsQuestions.title", { ns: "curriculum" })
    );
    expect(tree!.root.findByProps({ testID: "home-recommendation-reason-0" }).props.children).toBe(
      i18n.t("home.recommendationReasonProgress", { ns: "progress" })
    );
    act(() => {
      tree!.root.findByProps({ testID: "home-recommendation-disclosure-toggle" }).props.onPress();
    });
    expect(tree!.root.findByProps({ testID: "home-recommendation-reason-1" }).props.children).toBe(
      i18n.t("home.recommendationReasonProgress", { ns: "progress" })
    );
    expect(tree!.root.findByProps({ testID: "home-recommendation-reason-2" }).props.children).toBe(
      i18n.t("home.recommendationReasonProgress", { ns: "progress" })
    );

    act(() => {
      tree!.unmount();
    });
  });
});
