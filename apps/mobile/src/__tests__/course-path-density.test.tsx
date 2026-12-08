import React from "react";
import renderer, { act } from "react-test-renderer";
import { CoursePathScreen } from "../features/curriculum/screens/CoursePathScreen";
import { readProgressionLedger } from "../features/curriculum/progression/progressionLedger";
import { readPersistedOnboardingPlacement } from "../features/onboarding/state/onboardingPlacementStore";
import { readOfflinePackRecords } from "../features/offline/storage/offlinePackStorage";
import { useSession } from "../features/session/providers/SessionProvider";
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

jest.mock("../features/curriculum/progression/progressionLedger", () => ({
  ...jest.requireActual("../features/curriculum/progression/progressionLedger"),
  readProgressionLedger: jest.fn(async () => ({})),
}));

jest.mock("../features/offline/storage/offlinePackStorage", () => ({
  ...jest.requireActual("../features/offline/storage/offlinePackStorage"),
  readOfflinePackRecords: jest.fn(async () => ({})),
}));

jest.mock("../features/onboarding/state/onboardingPlacementStore", () => ({
  readPersistedOnboardingPlacement: jest.fn(async () => null),
}));

jest.mock("../features/session/providers/SessionProvider", () => ({
  useSession: jest.fn(),
}));

const mockedReadProgressionLedger = readProgressionLedger as jest.MockedFunction<
  typeof readProgressionLedger
>;
const mockedReadOfflinePackRecords = readOfflinePackRecords as jest.MockedFunction<
  typeof readOfflinePackRecords
>;
const mockedReadPersistedOnboardingPlacement =
  readPersistedOnboardingPlacement as jest.MockedFunction<
    typeof readPersistedOnboardingPlacement
  >;
const mockedUseSession = useSession as jest.MockedFunction<typeof useSession>;

const createProps = () =>
  ({
    navigation: {
      navigate: jest.fn(),
    },
    route: {
      key: "CoursePath-density-test-key",
      name: "CoursePath",
      params: undefined,
    },
  }) as any;

const renderCoursePath = async ({
  placementStage = null,
}: {
  placementStage?: "basic_conversation" | null;
} = {}) => {
  mockedReadProgressionLedger.mockResolvedValue({});
  mockedReadOfflinePackRecords.mockResolvedValue({});
  mockedReadPersistedOnboardingPlacement.mockResolvedValue(
    placementStage
      ? {
          target_language: "english",
          exposure: "self_study",
          self_assessment: "short_conversations",
          quiz_required: false,
          quiz_score: null,
          recommended_stage: placementStage,
          placement_source: "self_assessment_only",
          captured_at: "2026-04-01T12:00:00.000Z",
        }
      : null
  );

  const props = createProps();
  let tree: renderer.ReactTestRenderer;

  await act(async () => {
    tree = renderWithTheme(<CoursePathScreen {...props} />);
  });
  await act(async () => {});

  return { props, tree: tree! };
};

describe("INFO-01/INFO-02 course path density guard", () => {
  beforeAll(async () => {
    await initializeI18n();
    await i18n.changeLanguage("mn");
  });

  beforeEach(() => {
    mockedReadProgressionLedger.mockReset();
    mockedReadOfflinePackRecords.mockReset();
    mockedReadPersistedOnboardingPlacement.mockReset();
    mockedUseSession.mockReset();
    mockedUseSession.mockReturnValue({
      state: {
        status: "guest",
        guestId: "guest-density",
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

  it("keeps secondary unit detail collapsed by default so lessons do not compete equally", async () => {
    const { tree } = await renderCoursePath();

    expect(
      tree.root.findAllByProps({
        testID: "course-unit-detail-unit-daily-momentum",
      }).length
    ).toBe(0);
    expect(
      tree.root.findAllByProps({
        testID: "course-pack-unit-daily-momentum",
      }).length
    ).toBe(0);

    act(() => {
      tree.unmount();
    });
  });

  it("renders lesson nodes and offline pack controls inside the journey stage card", async () => {
    const { tree } = await renderCoursePath();

    expect(
      tree.root.findByProps({
        testID: "journey-stage-survival_basics-map",
      })
    ).toBeTruthy();
    expect(
      tree.root.findByProps({
        testID: "journey-stage-pack-survival_basics",
      })
    ).toBeTruthy();
    expect(
      tree.root.findByProps({
        testID: "journey-node-lesson-routine-start",
      })
    ).toBeTruthy();

    act(() => {
      tree.unmount();
    });
  });

  it("lets a placement-aligned learner continue from the recommended unit summary card", async () => {
    const { props, tree } = await renderCoursePath({
      placementStage: "basic_conversation",
    });

    const primaryAction = tree.root.findByProps({
      testID: "journey-stage-basic_conversation-primary-action",
    });

    act(() => {
      primaryAction.props.onPress();
    });

    expect(props.navigation.navigate).toHaveBeenCalledWith("LessonObjective", {
      lessonId: "lesson-en-classroom-language-input",
    });

    act(() => {
      tree.unmount();
    });
  });
});
