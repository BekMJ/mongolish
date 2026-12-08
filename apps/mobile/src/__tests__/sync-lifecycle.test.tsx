import AsyncStorage from "@react-native-async-storage/async-storage";
import { AppState } from "react-native";
import React from "react";
import renderer, { act } from "react-test-renderer";
import * as SecureStore from "expo-secure-store";
import { HomeScreen } from "../features/home/screens/HomeScreen";
import { LessonSessionScreen } from "../features/lesson/screens/LessonSessionScreen";
import {
  persistLessonProgress,
  readProgressionLedger,
} from "../features/curriculum/progression/progressionLedger";
import {
  createDefaultHabitPreferences,
  persistHabitPreferences,
  readHabitPreferences,
} from "../features/habits/storage/habitPreferencesStorage";
import {
  reconcileReminderLifecycle,
  updateReminderSettings,
} from "../features/habits/notifications/reminderLifecycle";
import {
  clearPersistedLessonDraft,
  LESSON_DRAFT_SCHEMA_VERSION,
  persistLessonDraft,
  readPersistedLessonDraft,
} from "../features/lesson/storage/lessonDraftStorage";
import * as sessionProviderModule from "../features/session/providers/SessionProvider";
import {
  triggerAuthenticatedSync,
  triggerPersistedSessionSync,
} from "../features/sync/orchestration/syncOrchestrator";
import type { AuthSession } from "../features/session/state/sessionMachine";
import { i18n, initializeI18n } from "../i18n";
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

jest.mock("expo-secure-store", () => ({
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => undefined),
  deleteItemAsync: jest.fn(async () => undefined),
}));

jest.mock("../features/curriculum/progression/progressionLedger", () => {
  const actual = jest.requireActual("../features/curriculum/progression/progressionLedger");

  return {
    ...actual,
    readProgressionLedger: jest.fn(async () => ({})),
    persistLessonProgress: jest.fn(async () => ({
      attempts: 8,
      bestAccuracy: 1,
      passed: true,
      completedAt: "2026-03-06T12:10:00.000Z",
    })),
  };
});

jest.mock("../features/habits/storage/habitPreferencesStorage", () => {
  const actual = jest.requireActual("../features/habits/storage/habitPreferencesStorage");
  const defaultPreferences = actual.createDefaultHabitPreferences();

  return {
    ...actual,
    readHabitPreferences: jest.fn(async () => defaultPreferences),
    persistHabitPreferences: jest.fn(
      async (input: any, _storage: unknown, updatedAt = "2026-03-06T12:05:00.000Z") => ({
        ...input,
        version: actual.HABIT_PREFERENCES_SCHEMA_VERSION,
        updatedAt,
      })
    ),
  };
});

jest.mock("../features/habits/notifications/reminderLifecycle", () => {
  const actual = jest.requireActual("../features/habits/notifications/reminderLifecycle");
  const storage = jest.requireActual("../features/habits/storage/habitPreferencesStorage");

  return {
    ...actual,
    reconcileReminderLifecycle: jest.fn(async () => ({
      preferences: storage.createDefaultHabitPreferences(),
      permissionState: "granted",
      status: "scheduled",
    })),
    updateReminderSettings: jest.fn(async () => ({
      preferences: storage.createDefaultHabitPreferences(),
      permissionState: "granted",
      status: "scheduled",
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
      capturedAt: "2026-03-06T12:00:00.000Z",
    })),
    clearPersistedLessonDraft: jest.fn(async () => undefined),
  };
});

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
    status: "synced",
    revision: "mock-sync-rev-1",
    attempts: 1,
    didPull: true,
    didPush: true,
    conflictRetries: 0,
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

const mockedAsyncStorage = AsyncStorage as jest.Mocked<typeof AsyncStorage>;
const mockedSecureStore = SecureStore as jest.Mocked<typeof SecureStore>;
const mockedReadProgressionLedger = readProgressionLedger as jest.MockedFunction<typeof readProgressionLedger>;
const mockedPersistLessonProgress = persistLessonProgress as jest.MockedFunction<typeof persistLessonProgress>;
const mockedReadHabitPreferences = readHabitPreferences as jest.MockedFunction<typeof readHabitPreferences>;
const mockedPersistHabitPreferences = persistHabitPreferences as jest.MockedFunction<
  typeof persistHabitPreferences
>;
const mockedReconcileReminderLifecycle = reconcileReminderLifecycle as jest.MockedFunction<
  typeof reconcileReminderLifecycle
>;
const mockedUpdateReminderSettings = updateReminderSettings as jest.MockedFunction<
  typeof updateReminderSettings
>;
const mockedReadPersistedLessonDraft = readPersistedLessonDraft as jest.MockedFunction<
  typeof readPersistedLessonDraft
>;
const mockedPersistLessonDraft = persistLessonDraft as jest.MockedFunction<typeof persistLessonDraft>;
const mockedClearPersistedLessonDraft = clearPersistedLessonDraft as jest.MockedFunction<
  typeof clearPersistedLessonDraft
>;
const mockedTriggerAuthenticatedSync = triggerAuthenticatedSync as jest.MockedFunction<
  typeof triggerAuthenticatedSync
>;
const mockedTriggerPersistedSessionSync = triggerPersistedSessionSync as jest.MockedFunction<
  typeof triggerPersistedSessionSync
>;

type SessionContextSnapshot = ReturnType<typeof sessionProviderModule.useSession>;

const Probe = ({
  onChange,
}: {
  onChange: (session: SessionContextSnapshot) => void;
}) => {
  const session = sessionProviderModule.useSession();

  React.useEffect(() => {
    onChange(session);
  }, [onChange, session]);

  return null;
};

const createHomeProps = () =>
  ({
    navigation: {
      navigate: jest.fn(),
    },
    route: {
      key: "home-sync-lifecycle-test",
      name: "home",
      params: undefined,
    },
  }) as any;

const createLessonProps = (lessonId = "lesson-greetings-hello") =>
  ({
    navigation: {
      navigate: jest.fn(),
    },
    route: {
      key: "lesson-sync-lifecycle-test",
      name: "LessonSession",
      params: { lessonId },
    },
  }) as any;

const createAuthenticatedSessionContext = () =>
  ({
    state: {
      status: "authenticated",
      guestId: "guest-001",
      onboardingCompleted: true,
      authSession: {
        accessToken: "token",
        refreshToken: "refresh",
        userId: "user-home",
        email: "learner@example.com",
        issuedAt: "2026-03-06T12:00:00.000Z",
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
  }) as SessionContextSnapshot;

const buildAuthSession = (userId: string): AuthSession => ({
  accessToken: `access-${userId}`,
  refreshToken: `refresh-${userId}`,
  userId,
  email: `${userId}@example.com`,
  issuedAt: "2026-03-06T12:00:00.000Z",
  expiresAt: null,
});

const flushBootstrap = async () => {
  for (let index = 0; index < 4; index += 1) {
    await act(async () => {
      await Promise.resolve();
    });
  }
};

describe("RELY-02 sync lifecycle triggers", () => {
  const useSessionSpy = jest.spyOn(sessionProviderModule, "useSession");
  let appStateListeners: Array<(nextState: string) => void> = [];
  let addEventListenerSpy: jest.SpiedFunction<typeof AppState.addEventListener>;

  beforeAll(async () => {
    await initializeI18n();
    await i18n.changeLanguage("mn");
  });

  beforeEach(() => {
    jest.clearAllMocks();
    appStateListeners = [];
    mockedAsyncStorage.getItem.mockResolvedValue(null);
    mockedAsyncStorage.setItem.mockResolvedValue(undefined);
    mockedAsyncStorage.removeItem.mockResolvedValue(undefined);
    mockedReadProgressionLedger.mockResolvedValue({});
    mockedPersistLessonProgress.mockResolvedValue({
      attempts: 8,
      bestAccuracy: 1,
      passed: true,
      completedAt: "2026-03-06T12:10:00.000Z",
    });
    mockedReadHabitPreferences.mockResolvedValue(createDefaultHabitPreferences());
    mockedPersistHabitPreferences.mockImplementation(
      async (input: any, _storage: unknown, updatedAt = "2026-03-06T12:05:00.000Z") => ({
        ...input,
        version: createDefaultHabitPreferences().version,
        updatedAt,
      })
    );
    mockedReconcileReminderLifecycle.mockResolvedValue({
      preferences: createDefaultHabitPreferences(),
      permissionState: "granted",
      status: "scheduled",
    });
    mockedUpdateReminderSettings.mockResolvedValue({
      preferences: createDefaultHabitPreferences(),
      permissionState: "granted",
      status: "scheduled",
    });
    mockedReadPersistedLessonDraft.mockResolvedValue(null);
    mockedPersistLessonDraft.mockImplementation(async (input: any) => ({
      ...input,
      version: LESSON_DRAFT_SCHEMA_VERSION,
      capturedAt: "2026-03-06T12:00:00.000Z",
    }));
    mockedClearPersistedLessonDraft.mockResolvedValue(undefined);
    mockedTriggerAuthenticatedSync.mockResolvedValue({
      status: "synced",
      revision: "mock-sync-rev-1",
      attempts: 1,
      didPull: true,
      didPush: true,
      conflictRetries: 0,
    });
    mockedTriggerPersistedSessionSync.mockResolvedValue({
      status: "synced",
      revision: "mock-sync-rev-1",
      attempts: 1,
      didPull: true,
      didPush: true,
      conflictRetries: 0,
    });
    addEventListenerSpy = jest
      .spyOn(AppState, "addEventListener")
      .mockImplementation((_type, listener: any) => {
      appStateListeners.push(listener);

      return {
        remove: jest.fn(),
      } as any;
    });
  });

  afterEach(() => {
    useSessionSpy.mockReset();
    addEventListenerSpy?.mockRestore();
  });

  it("triggers authenticated bootstrap sync without blocking session hydration", async () => {
    mockedSecureStore.getItemAsync.mockResolvedValue(
      JSON.stringify({
        guest: {
          id: "guest-001",
          onboarding_completed: true,
        },
        auth: buildAuthSession("user-bootstrap"),
      })
    );

    let currentSession: SessionContextSnapshot | null = null;
    let tree!: renderer.ReactTestRenderer;

    await act(async () => {
      tree = renderer.create(
        <sessionProviderModule.SessionProvider>
          <Probe
            onChange={(session) => {
              currentSession = session;
            }}
          />
        </sessionProviderModule.SessionProvider>
      );
    });

    await flushBootstrap();

    expect((currentSession as any)?.state?.status).toBe("authenticated");
    expect(mockedTriggerAuthenticatedSync).toHaveBeenCalledWith({
      userId: "user-bootstrap",
      trigger: "bootstrap",
    });

    act(() => {
      tree.unmount();
    });
  });

  it("fires foreground and habit-preference sync triggers from Home without blocking interaction", async () => {
    useSessionSpy.mockReturnValue(createAuthenticatedSessionContext());
    let tree!: renderer.ReactTestRenderer;

    await act(async () => {
      tree = renderWithTheme(<HomeScreen {...createHomeProps()} />);
    });
    await act(async () => undefined);

    expect(mockedTriggerAuthenticatedSync).toHaveBeenCalledWith({
      userId: "user-home",
      trigger: "foreground",
    });

    await act(async () => {
      tree.root.findByProps({ testID: "home-goal-disclosure-toggle" }).props.onPress();
      await Promise.resolve();
    });

    await act(async () => {
      tree.root.findByProps({ testID: "home-goal-option-3" }).props.onPress();
      await Promise.resolve();
    });

    expect(mockedTriggerAuthenticatedSync).toHaveBeenCalledWith({
      userId: "user-home",
      trigger: "habit-preferences",
    });

    await act(async () => {
      appStateListeners[0]?.("active");
      await Promise.resolve();
    });

    expect(mockedTriggerAuthenticatedSync).toHaveBeenCalledWith({
      userId: "user-home",
      trigger: "foreground",
    });

    act(() => {
      tree.unmount();
    });
  });

  it("triggers lesson-progress sync after completion without blocking the completion UI", async () => {
    mockedTriggerPersistedSessionSync.mockRejectedValueOnce(new Error("offline"));
    let tree!: renderer.ReactTestRenderer;

    await act(async () => {
      tree = renderWithTheme(<LessonSessionScreen {...createLessonProps()} />);
    });
    await act(async () => undefined);

    const expectedTypes = [
      "grammar_tip",
      "multiple_choice",
      "tap_order",
      "short_text",
      "multiple_choice",
      "listen_select",
      "listen_type",
      "speak_repeat",
      "tap_order",
      "guided_writing",
      "conversation_reply",
      "listen_select",
    ];

    expectedTypes.forEach((expectedType, stepIndex) => {
      const typeNode = tree.root.findByProps({ testID: "lesson-current-type" });
      expect(typeNode.props.children).toBe(expectedType);

      if (expectedType === "grammar_tip" || expectedType === "multiple_choice" || expectedType === "listen_select") {
        const choiceButtons = tree.root.findAll((node: renderer.ReactTestInstance) => {
          return (
            typeof node.props.testID === "string" &&
            node.props.testID.startsWith("exercise-choice-") &&
            typeof node.props.onPress === "function"
          );
        });

        act(() => {
          choiceButtons[0]?.props.onPress();
        });
      }

      if (expectedType === "tap_order") {
        const tokenButtons = tree.root.findAll((node: renderer.ReactTestInstance) => {
          return (
            typeof node.props.testID === "string" &&
            node.props.testID.startsWith("exercise-token-") &&
            typeof node.props.onPress === "function"
          );
        });

        act(() => {
          tokenButtons.forEach((tokenButton) => tokenButton.props.onPress());
        });
      }

      if (expectedType === "short_text") {
        const input = tree.root.findByProps({ testID: "exercise-short-text-input" });

        act(() => {
          input.props.onChangeText(stepIndex === 5 ? "hello" : "hello");
        });
      }

      if (expectedType === "listen_type") {
        const input = tree.root.findByProps({ testID: "exercise-listen-type-input" });

        act(() => {
          input.props.onChangeText("hello");
        });
      }

      if (expectedType === "guided_writing") {
        const input = tree.root.findByProps({ testID: "exercise-guided-writing-input" });

        act(() => {
          input.props.onChangeText("I need water.");
        });
      }

      if (expectedType === "conversation_reply") {
        const input = tree.root.findByProps({ testID: "exercise-conversation-reply-input" });

        act(() => {
          input.props.onChangeText("I need help.");
        });
      }

      if (expectedType === "speak_repeat") {
        const continueWithoutMicButton = tree.root.findByProps({
          testID: "exercise-speak-continue-without-mic",
        });

        act(() => {
          continueWithoutMicButton.props.onPress();
        });
      } else {
        const submitButton = tree.root
          .findAllByProps({ testID: "exercise-submit" })
          .find((node: renderer.ReactTestInstance) => typeof node.props.onPress === "function");

        act(() => {
          submitButton?.props.onPress();
        });
      }

      act(() => {
        tree.root.findByProps({ testID: "lesson-feedback-continue" }).props.onPress();
      });
    });

    await act(async () => undefined);

    expect(tree.root.findAllByProps({ testID: "lesson-session-complete" }).length).toBeGreaterThan(0);
    expect(mockedTriggerPersistedSessionSync).toHaveBeenCalledWith("lesson-progress");

    act(() => {
      tree.unmount();
    });
  });
});
