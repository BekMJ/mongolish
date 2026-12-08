import React from "react";
import renderer, { act } from "react-test-renderer";
import { HomeScreen } from "../features/home/screens/HomeScreen";
import { beginnerCourse } from "../features/curriculum/content/beginnerCourse";
import { buildRecommendationSignals } from "../features/personalization/signals/recommendationSignals";
import {
  buildSharedPersonalizationState,
  buildUnsyncedSharedPersonalizationState,
} from "../features/personalization/storage/sharedPersonalizationState";
import { mergeSharedPersonalizationPayloads } from "../features/sync/merge/mergeResolvers";
import { createDefaultAccountSyncState, readAccountSyncState } from "../features/sync/storage/syncStateStorage";
import { useSession } from "../features/session/providers/SessionProvider";
import { ThemeProvider } from "../ui/theme/ThemeProvider";
import { i18n, initializeI18n } from "../i18n";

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

jest.mock("../features/curriculum/progression/progressionLedger", () => ({
  ...jest.requireActual("../features/curriculum/progression/progressionLedger"),
  readProgressionLedger: jest.fn(async () => ({})),
}));

jest.mock("../features/habits/storage/habitPreferencesStorage", () => {
  const actual = jest.requireActual("../features/habits/storage/habitPreferencesStorage");

  return {
    ...actual,
    readHabitPreferences: jest.fn(async () => actual.createDefaultHabitPreferences()),
    persistHabitPreferences: jest.fn(async (input: any, _storage?: any, updatedAt?: string) => ({
      ...input,
      version: actual.HABIT_PREFERENCES_SCHEMA_VERSION,
      updatedAt: updatedAt ?? "2026-04-08T09:00:00.000Z",
    })),
  };
});

jest.mock("../features/habits/notifications/reminderLifecycle", () => ({
  reconcileReminderLifecycle: jest.fn(async () => ({
    preferences: null,
    permissionState: "undetermined",
    status: "skipped",
  })),
  updateReminderSettings: jest.fn(async () => ({
    preferences: null,
    permissionState: "undetermined",
    status: "skipped",
  })),
}));

jest.mock("../features/onboarding/state/onboardingIntentStore", () => ({
  readPersistedOnboardingIntent: jest.fn(async () => null),
}));

jest.mock("../features/onboarding/state/onboardingPlacementStore", () => ({
  readPersistedOnboardingPlacement: jest.fn(async () => null),
}));

jest.mock("../features/curriculum/state/learningDirectionStore", () => ({
  readPersistedLearningDirection: jest.fn(async () => "mn_to_en"),
}));

jest.mock("../features/personalization/storage/mistakeLedgerStorage", () => ({
  ...jest.requireActual("../features/personalization/storage/mistakeLedgerStorage"),
  readMistakeLedger: jest.fn(async () => ({})),
}));

jest.mock("../features/speaking/storage/speakingAttemptStorage", () => ({
  ...jest.requireActual("../features/speaking/storage/speakingAttemptStorage"),
  readSpeakingAttemptEvents: jest.fn(async () => []),
}));

jest.mock("../features/sync/storage/syncStateStorage", () => {
  const actual = jest.requireActual("../features/sync/storage/syncStateStorage");

  return {
    ...actual,
    readAccountSyncState: jest.fn(async () => actual.createDefaultAccountSyncState()),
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
      reduceMotionEnabled: true,
      allowsMotion: false,
      durations: {
        instant: 0,
        quick: 0,
        standard: 0,
        emphasis: 0,
        transition: 0,
      },
      distances: {
        pressLift: 0,
        entrance: 0,
        emphasis: 0,
      },
      scales: {
        press: 1,
        emphasis: 1,
      },
      navigation: {
        animation: "none",
        animationDuration: 0,
      },
    }),
  };
});

const mockedUseSession = useSession as jest.MockedFunction<typeof useSession>;
const mockedReadAccountSyncState = readAccountSyncState as jest.MockedFunction<
  typeof readAccountSyncState
>;

const createAuthenticatedSessionContext = () =>
  ({
    state: {
      status: "authenticated",
      guestId: "guest-001",
      onboardingCompleted: true,
      authSession: {
        accessToken: "token",
        refreshToken: "refresh",
        userId: "user-sync",
        email: "user-sync@example.com",
        issuedAt: "2026-04-08T08:00:00.000Z",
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

const createHomeProps = () =>
  ({
    navigation: {
      navigate: jest.fn(),
    },
    route: {
      key: "home-sync-parity",
      name: "home",
      params: undefined,
    },
  }) as any;

describe("SYNC-01 recommendation sync parity", () => {
  beforeAll(async () => {
    await initializeI18n();
    await i18n.changeLanguage("mn");
  });

  beforeEach(() => {
    mockedUseSession.mockReset();
    mockedReadAccountSyncState.mockReset();
    mockedUseSession.mockReturnValue(createAuthenticatedSessionContext());
    mockedReadAccountSyncState.mockResolvedValue(createDefaultAccountSyncState());
  });

  it("surfaces synced account personalization on authenticated Home without local raw history", async () => {
    mockedReadAccountSyncState.mockResolvedValue({
      ...createDefaultAccountSyncState(),
      personalization: {
        version: 1,
        updatedAt: "2026-04-08T08:00:00.000Z",
        lessons: {
          "lesson-greetings-hello": {
            lessonId: "lesson-greetings-hello",
            learningDirectionId: "mn_to_en" as const,
            totalMistakes: 3,
            lastMistakeAt: "2026-04-08T08:00:00.000Z",
            byExerciseType: {
              multiple_choice: 3,
            },
            recentHintKeys: ["feedback.explanations.selection.wrongChoice"],
            needsWorkSpeakingAttempts: 0,
            lastNeedsWorkAt: null,
          },
        },
      },
    });

    let tree!: renderer.ReactTestRenderer;

    await act(async () => {
      tree = renderer.create(
        <ThemeProvider>
          <HomeScreen {...createHomeProps()} />
        </ThemeProvider>
      );
    });
    await act(async () => undefined);

    expect(tree.root.findByProps({ testID: "home-recommendation-lesson-0" }).props.children).toBe(
      i18n.t("curriculum.lessons.greetingsHello.title", { ns: "curriculum" })
    );
    expect(tree.root.findByProps({ testID: "home-recommendation-reason-0" }).props.children).toBe(
      i18n.t("home.recommendationReasonMistake", { ns: "progress" })
    );

    act(() => {
      tree.unmount();
    });
  });

  it("subtracts already-confirmed local history before recomputing recommendation scores", () => {
    const confirmedState = {
      version: 1 as const,
      updatedAt: "2026-04-08T08:00:00.000Z",
      lessons: {
        "lesson-greetings-hello": {
          lessonId: "lesson-greetings-hello",
          learningDirectionId: "mn_to_en" as const,
          totalMistakes: 3,
          lastMistakeAt: "2026-04-08T08:00:00.000Z",
          byExerciseType: {
            multiple_choice: 3,
          },
          recentHintKeys: ["feedback.explanations.selection.wrongChoice"],
          needsWorkSpeakingAttempts: 1,
          lastNeedsWorkAt: "2026-04-08T08:05:00.000Z",
        },
      },
    };
    const localPersonalization = buildSharedPersonalizationState({
      mistakeLedger: {
        "lesson-greetings-hello": {
          lessonId: "lesson-greetings-hello",
          totalMistakes: 4,
          lastMistakeAt: "2026-04-08T08:10:00.000Z",
          byExerciseType: {
            multiple_choice: 3,
            speak_repeat: 1,
          },
          recentHintKeys: ["feedback.explanations.speaking.clarity"],
        },
      },
      speakingAttempts: [
        {
          attemptId: "attempt-1",
          lessonId: "lesson-greetings-hello",
          promptId: "prompt-1",
          exerciseId: "exercise-1",
          attempt: 1,
          status: "recorded",
          band: "needs_work",
          hintCategory: "clarity",
          reliability: "medium",
          source: "heuristic",
          numericScore: 40,
          hintPolicyKey: "speaking.hints.clarity",
          recordingUri: null,
          durationMs: 1200,
          capturedAt: "2026-04-08T08:05:00.000Z",
        },
        {
          attemptId: "attempt-2",
          lessonId: "lesson-greetings-hello",
          promptId: "prompt-1",
          exerciseId: "exercise-1",
          attempt: 2,
          status: "recorded",
          band: "needs_work",
          hintCategory: "rhythm",
          reliability: "medium",
          source: "heuristic",
          numericScore: 32,
          hintPolicyKey: "speaking.hints.rhythm",
          recordingUri: null,
          durationMs: 1250,
          capturedAt: "2026-04-08T08:10:00.000Z",
        },
      ],
    });

    const mergedState = mergeSharedPersonalizationPayloads(
      confirmedState,
      buildUnsyncedSharedPersonalizationState(localPersonalization, confirmedState)
    );
    const helloSignal = buildRecommendationSignals({
      course: beginnerCourse,
      progressionLedger: {},
      onboardingIntent: null,
      personalizationState: mergedState,
    }).find((signal) => signal.lessonId === "lesson-greetings-hello");

    expect(helloSignal).toMatchObject({
      mistakeScore: 40,
      speakingScore: 6,
      totalScore: 50,
    });
  });
});
