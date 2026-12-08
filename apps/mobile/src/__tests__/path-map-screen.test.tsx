import React from "react";
import { act } from "react-test-renderer";
import { CoursePathScreen } from "../features/curriculum/screens/CoursePathScreen";
import { readProgressionLedger } from "../features/curriculum/progression/progressionLedger";
import { readPersistedOnboardingPlacement } from "../features/onboarding/state/onboardingPlacementStore";
import { readOfflinePackRecords } from "../features/offline/storage/offlinePackStorage";
import { useSession } from "../features/session/providers/SessionProvider";
import { readLatestSyncHealthDiagnostic } from "../features/sync/diagnostics/syncHealthDiagnostics";
import { readAccountSyncState } from "../features/sync/storage/syncStateStorage";
import { i18n, initializeI18n } from "../i18n";
import { renderWithTheme } from "./renderWithTheme";

jest.mock("expo-linear-gradient", () => {
  const React = require("react");
  const { View } = require("react-native");

  return {
    LinearGradient: ({ children, ...props }: any) => <View {...props}>{children}</View>,
  };
});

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

jest.mock("../features/curriculum/progression/progressionLedger", () => {
  const actual = jest.requireActual("../features/curriculum/progression/progressionLedger");

  return {
    ...actual,
    readProgressionLedger: jest.fn(async () => ({})),
  };
});

jest.mock("../features/offline/storage/offlinePackStorage", () => {
  const actual = jest.requireActual("../features/offline/storage/offlinePackStorage");

  return {
    ...actual,
    readOfflinePackRecords: jest.fn(async () => ({})),
  };
});

jest.mock("../features/onboarding/state/onboardingPlacementStore", () => ({
  readPersistedOnboardingPlacement: jest.fn(async () => null),
}));

jest.mock("../features/session/providers/SessionProvider", () => ({
  useSession: jest.fn(),
}));

jest.mock("../features/sync/storage/syncStateStorage", () => {
  const actual = jest.requireActual("../features/sync/storage/syncStateStorage");

  return {
    ...actual,
    readAccountSyncState: jest.fn(async () => actual.createDefaultAccountSyncState()),
  };
});

jest.mock("../features/sync/diagnostics/syncHealthDiagnostics", () => ({
  ...jest.requireActual("../features/sync/diagnostics/syncHealthDiagnostics"),
  readLatestSyncHealthDiagnostic: jest.fn(() => null),
}));

const mockedReadProgressionLedger = readProgressionLedger as jest.MockedFunction<typeof readProgressionLedger>;
const mockedReadOfflinePackRecords =
  readOfflinePackRecords as jest.MockedFunction<typeof readOfflinePackRecords>;
const mockedReadPersistedOnboardingPlacement =
  readPersistedOnboardingPlacement as jest.MockedFunction<
    typeof readPersistedOnboardingPlacement
  >;
const mockedUseSession = useSession as jest.MockedFunction<typeof useSession>;
const mockedReadAccountSyncState =
  readAccountSyncState as jest.MockedFunction<typeof readAccountSyncState>;
const mockedReadLatestSyncHealthDiagnostic =
  readLatestSyncHealthDiagnostic as jest.MockedFunction<typeof readLatestSyncHealthDiagnostic>;

describe("PATH-01/PATH-02 path map screen", () => {
  beforeAll(async () => {
    await initializeI18n();
    await i18n.changeLanguage("mn");
  });

  beforeEach(() => {
    mockedReadProgressionLedger.mockReset();
    mockedReadOfflinePackRecords.mockReset();
    mockedReadPersistedOnboardingPlacement.mockReset();
    mockedUseSession.mockReset();
    mockedReadAccountSyncState.mockReset();
    mockedReadLatestSyncHealthDiagnostic.mockReset();
    mockedReadProgressionLedger.mockResolvedValue({});
    mockedReadOfflinePackRecords.mockResolvedValue({});
    mockedReadPersistedOnboardingPlacement.mockResolvedValue(null);
    mockedUseSession.mockReturnValue({
      state: {
        status: "authenticated",
        guestId: "guest-001",
        onboardingCompleted: true,
        authSession: {
          accessToken: "token",
          refreshToken: "refresh",
          userId: "user-1",
          email: "learner@example.com",
          issuedAt: "2026-04-08T12:00:00.000Z",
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
    } as ReturnType<typeof useSession>);
    mockedReadAccountSyncState.mockResolvedValue({
      ...(jest.requireActual("../features/sync/storage/syncStateStorage").createDefaultAccountSyncState()),
      lastSyncStatus: "pending",
      pending: {
        reason: "Push transport failed",
        trigger: "manual-retry",
        firstQueuedAt: "2026-04-08T12:00:00.000Z",
        lastQueuedAt: "2026-04-08T12:01:00.000Z",
        retryCount: 2,
      },
    });
    mockedReadLatestSyncHealthDiagnostic.mockReturnValue({
      userId: "user-1",
      trigger: "manual-retry",
      status: "pending",
      resultStatus: "pending",
      skipReason: null,
      transportEnabled: true,
      revision: null,
      observedAt: "2026-04-08T12:01:00.000Z",
      lastSyncAttemptedAt: "2026-04-08T12:00:00.000Z",
      lastSuccessfulSyncAt: null,
      pendingReason: "Push transport failed",
      pendingTrigger: "manual-retry",
      pendingRetryCount: 2,
      retryAttemptCount: 0,
      didPull: true,
      didPush: false,
      conflictCount: 0,
      lastConflictAt: null,
      replayStatus: "noop",
      replayAttempted: 0,
      replayApplied: 0,
      replayFailed: 0,
      replayPending: 0,
      replayFailedOperationType: null,
      replayFailedOperationId: null,
    });
  });

  it("renders stage-backed journey sections, sync recovery, and future milestone previews", async () => {
    const props = {
      navigation: {
        navigate: jest.fn(),
      },
      route: {
        key: "CoursePath-test-key",
        name: "CoursePath",
        params: undefined,
      },
    } as any;
    let tree: ReturnType<typeof renderWithTheme>;

    await act(async () => {
      tree = renderWithTheme(<CoursePathScreen {...props} />);
    });
    await act(async () => {});

    expect(tree!.root.findByProps({ testID: "journey-stage-survival_basics" })).toBeTruthy();
    expect(tree!.root.findByProps({ testID: "journey-sync-status" })).toBeTruthy();
    expect(tree!.root.findByProps({ testID: "journey-stage-basic_conversation" })).toBeTruthy();
    expect(tree!.root.findByProps({ testID: "journey-milestone-rail" })).toBeTruthy();
    expect(tree!.root.findByProps({ testID: "journey-stage-chip-basic_conversation" })).toBeTruthy();

    act(() => {
      tree!.unmount();
    });
  });
});
