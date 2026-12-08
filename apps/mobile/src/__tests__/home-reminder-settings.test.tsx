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
import { useSession } from "../features/session/providers/SessionProvider";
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
      updatedAt: updatedAt ?? "2026-03-06T06:10:00.000Z",
    })),
  };
});

jest.mock("../features/habits/notifications/reminderLifecycle", () => ({
  reconcileReminderLifecycle: jest.fn(),
  updateReminderSettings: jest.fn(),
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

const createHomeProps = () => {
  return {
    navigation: {
      navigate: jest.fn(),
    },
    route: {
      key: "home-reminder-settings-test-key",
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

describe("PROG-05 home reminder settings surface", () => {
  let storedPreferences = createDefaultHabitPreferences();
  let reminderPermissionState: "granted" | "denied" | "undetermined" = "undetermined";

  beforeAll(async () => {
    await initializeI18n();
    await i18n.changeLanguage("mn");
  });

  beforeEach(() => {
    reminderPermissionState = "undetermined";
    storedPreferences = {
      ...createDefaultHabitPreferences(),
      reminder: {
        enabled: false,
        localTime: "19:00",
        timezone: "UTC",
        lastScheduledNotificationId: null,
      },
      updatedAt: "2026-03-06T06:00:00.000Z",
    };

    mockedUseSession.mockReset();
    mockedReadProgressionLedger.mockReset();
    mockedReadHabitPreferences.mockReset();
    mockedPersistHabitPreferences.mockReset();
    mockedReconcileReminderLifecycle.mockReset();
    mockedUpdateReminderSettings.mockReset();

    mockedUseSession.mockReturnValue(createGuestSessionContext());
    mockedReadProgressionLedger.mockResolvedValue({});
    mockedReadHabitPreferences.mockImplementation(async () => storedPreferences);
    mockedPersistHabitPreferences.mockImplementation(async (input: any) => {
      storedPreferences = {
        ...input,
        version: HABIT_PREFERENCES_SCHEMA_VERSION,
        updatedAt: "2026-03-06T06:11:00.000Z",
      };
      return storedPreferences;
    });
    mockedReconcileReminderLifecycle.mockImplementation(async () => ({
      preferences: storedPreferences,
      permissionState: reminderPermissionState,
      status: "skipped",
    }));
    mockedUpdateReminderSettings.mockImplementation(async (settings) => {
      storedPreferences = {
        ...storedPreferences,
        reminder: {
          ...storedPreferences.reminder,
          enabled:
            typeof settings.enabled === "boolean"
              ? settings.enabled
              : storedPreferences.reminder.enabled,
          localTime: settings.localTime ?? storedPreferences.reminder.localTime,
          timezone: "UTC",
          lastScheduledNotificationId: reminderPermissionState === "granted" ? "notification-5" : null,
        },
        updatedAt: "2026-03-06T06:12:00.000Z",
      };

      return {
        preferences: storedPreferences,
        permissionState: reminderPermissionState,
        status: reminderPermissionState === "granted" ? "scheduled" : "skipped",
      };
    });
  });

  it("renders reminder toggle and time controls", async () => {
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

    expect(tree!.root.findByProps({ testID: "home-reminder-settings" })).toBeDefined();
    expect(tree!.root.findByProps({ testID: "home-reminder-toggle" })).toBeDefined();
    expect(tree!.root.findAllByProps({ testID: "home-reminder-time-label" })).toHaveLength(0);

    act(() => {
      tree!.root.findByProps({ testID: "home-reminder-disclosure-toggle" }).props.onPress();
    });

    expect(tree!.root.findByProps({ testID: "home-reminder-time-label" }).props.children).toBe(
      i18n.t("home.reminderTimeLabel", {
        ns: "progress",
        defaultValue: "Сануулах цаг",
      })
    );
    expect(tree!.root.findByProps({ testID: "home-reminder-time-option-19-00" })).toBeDefined();

    act(() => {
      tree!.unmount();
    });
  });

  it("keeps goal updates functional when reminder permission is denied", async () => {
    reminderPermissionState = "denied";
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

    const toggle = tree!.root.findByProps({ testID: "home-reminder-toggle" });
    act(() => {
      toggle.props.onPress();
    });
    await act(async () => undefined);

    expect(mockedUpdateReminderSettings).toHaveBeenCalledWith({ enabled: true });

    act(() => {
      tree!.root.findByProps({ testID: "home-reminder-disclosure-toggle" }).props.onPress();
    });

    expect(tree!.root.findByProps({ testID: "home-reminder-permission-status" }).props.children).toBe(
      i18n.t("home.reminderPermissionDenied", {
        ns: "progress",
        defaultValue:
          "Мэдэгдлийн зөвшөөрөл хаалттай байна. Зорилго, тасралтгүй өдөр хэвийн ажиллана.",
      })
    );

    const reminderTimeOption = tree!.root.findByProps({ testID: "home-reminder-time-option-20-00" });
    act(() => {
      reminderTimeOption.props.onPress();
    });
    await act(async () => undefined);

    expect(mockedUpdateReminderSettings).toHaveBeenCalledWith({ localTime: "20:00" });

    act(() => {
      tree!.root.findByProps({ testID: "home-goal-disclosure-toggle" }).props.onPress();
    });

    const goalOption = tree!.root.findByProps({ testID: "home-goal-option-3" });
    act(() => {
      goalOption.props.onPress();
    });
    await act(async () => undefined);

    const goalPersistCall = mockedPersistHabitPreferences.mock.calls.find(
      ([input]) => input.goal.pendingLessonsPerDay === 3
    );

    expect(goalPersistCall).toBeDefined();

    act(() => {
      tree!.unmount();
    });
  });
});
