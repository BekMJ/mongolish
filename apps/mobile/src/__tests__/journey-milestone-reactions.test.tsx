import React from "react";
import { act } from "react-test-renderer";
import { beginnerCourse } from "../features/curriculum/content/beginnerCourse";
import { CoursePathScreen } from "../features/curriculum/screens/CoursePathScreen";
import { readProgressionLedger } from "../features/curriculum/progression/progressionLedger";
import { readPersistedOnboardingPlacement } from "../features/onboarding/state/onboardingPlacementStore";
import { readOfflinePackRecords } from "../features/offline/storage/offlinePackStorage";
import { useSession } from "../features/session/providers/SessionProvider";
import { initializeI18n, i18n } from "../i18n";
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

const mockedReadProgressionLedger = readProgressionLedger as jest.MockedFunction<typeof readProgressionLedger>;
const mockedReadOfflinePackRecords =
  readOfflinePackRecords as jest.MockedFunction<typeof readOfflinePackRecords>;
const mockedReadPersistedOnboardingPlacement =
  readPersistedOnboardingPlacement as jest.MockedFunction<
    typeof readPersistedOnboardingPlacement
  >;
const mockedUseSession = useSession as jest.MockedFunction<typeof useSession>;

const countUniqueAccentIds = (tree: ReturnType<typeof renderWithTheme>, prefix: string) =>
  new Set(
    tree.root
      .findAll((node) => String(node.props.testID ?? "").startsWith(prefix))
      .map((node) => String(node.props.testID))
  ).size;

const createProps = () =>
  ({
    navigation: {
      navigate: jest.fn(),
    },
    route: {
      key: "CoursePath-milestone-reactions-test-key",
      name: "CoursePath",
      params: undefined,
    },
  }) as any;

describe("Phase 22 journey milestone reactions", () => {
  beforeAll(async () => {
    await initializeI18n();
    await i18n.changeLanguage("mn");
  });

  beforeEach(() => {
    mockedReadProgressionLedger.mockReset();
    mockedReadOfflinePackRecords.mockReset();
    mockedReadPersistedOnboardingPlacement.mockReset();
    mockedUseSession.mockReset();
    mockedReadProgressionLedger.mockResolvedValue({});
    mockedReadOfflinePackRecords.mockResolvedValue({});
    mockedReadPersistedOnboardingPlacement.mockResolvedValue(null);
    mockedUseSession.mockReturnValue({
      state: {
        status: "guest",
        guestId: "guest-milestone",
        onboardingCompleted: true,
        authSession: null,
        sessionErrorKey: null,
      },
      route: "home",
      completeOnboarding: jest.fn(async () => undefined),
      continueAsGuest: jest.fn(async () => undefined),
      deleteAccount: jest.fn(async () => ({ mode: "local_only", requestedAt: "2026-05-18T00:00:00.000Z" })),
      signIn: jest.fn(async () => undefined),
      signOut: jest.fn(async () => undefined),
      invalidateSession: jest.fn(async () => undefined),
      clearSessionError: jest.fn(),
    } as ReturnType<typeof useSession>);
  });

  it("keeps milestone stages visible in the rail before the learner reaches them", async () => {
    let tree!: ReturnType<typeof renderWithTheme>;

    await act(async () => {
      tree = renderWithTheme(<CoursePathScreen {...createProps()} />);
    });
    await act(async () => undefined);

    expect(tree.root.findByProps({ testID: "journey-stage-chip-basic_conversation" })).toBeDefined();
    expect(tree.root.findAllByProps({ testID: "journey-milestone-reaction" })).toHaveLength(0);

    act(() => {
      tree.unmount();
    });
  });

  it("switches to a celebrate state when the milestone stage becomes current", async () => {
    const completedA0Ledger = Object.fromEntries(
      beginnerCourse.lessons
        .filter((lesson) => lesson.unitOrder <= 4)
        .map((lesson) => [
          lesson.id,
          {
            attempts: 1,
            bestAccuracy: 0.9,
            passed: true,
            completedAt: "2026-04-07T00:00:00.000Z",
          },
        ])
    );

    mockedReadProgressionLedger.mockResolvedValue(completedA0Ledger);

    let tree!: ReturnType<typeof renderWithTheme>;

    await act(async () => {
      tree = renderWithTheme(<CoursePathScreen {...createProps()} />);
    });
    await act(async () => undefined);

    expect(tree.root.findByProps({ testID: "journey-milestone-reaction-title" }).props.children).toBe(
      i18n.t("coursePath.milestoneReachedReactionTitle", {
        ns: "curriculum",
        stage: i18n.t("progressionStages.basicConversation.title", { ns: "curriculum" }),
      })
    );
    expect(countUniqueAccentIds(tree, "journey-milestone-reaction-mascot-accent-")).toBe(2);

    act(() => {
      tree.unmount();
    });
  });
});
