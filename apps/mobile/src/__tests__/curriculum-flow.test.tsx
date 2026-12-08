import React from "react";
import renderer, { act } from "react-test-renderer";
import { CoursePathScreen } from "../features/curriculum/screens/CoursePathScreen";
import {
  ProgressionLedger,
  readProgressionLedger,
} from "../features/curriculum/progression/progressionLedger";
import { readPersistedOnboardingPlacement } from "../features/onboarding/state/onboardingPlacementStore";
import { readPersistedLearningDirection } from "../features/curriculum/state/learningDirectionStore";
import type { LearningDirectionId } from "../features/curriculum/types/learningDirection";
import { readOfflinePackRecords } from "../features/offline/storage/offlinePackStorage";
import { beginnerCourse } from "../features/curriculum/content/beginnerCourse";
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
  useSession: () => ({
    state: {
      status: "guest",
      guestId: "test-guest",
    },
  }),
}));

jest.mock("../features/curriculum/state/learningDirectionStore", () => ({
  readPersistedLearningDirection: jest.fn(async () => "mn_to_en"),
}));

const mockedReadProgressionLedger = readProgressionLedger as jest.MockedFunction<typeof readProgressionLedger>;
const mockedReadOfflinePackRecords =
  readOfflinePackRecords as jest.MockedFunction<typeof readOfflinePackRecords>;
const mockedReadPersistedOnboardingPlacement =
  readPersistedOnboardingPlacement as jest.MockedFunction<
    typeof readPersistedOnboardingPlacement
  >;
const mockedReadPersistedLearningDirection =
  readPersistedLearningDirection as jest.MockedFunction<typeof readPersistedLearningDirection>;

const createProps = () => {
  return {
    navigation: {
      navigate: jest.fn(),
    },
    route: {
      key: "CoursePath-test-key",
      name: "CoursePath",
      params: undefined,
    },
  } as any;
};

const renderCoursePath = async ({
  placementStage = null,
  progression = {},
  learningDirectionId = "mn_to_en",
}: {
  placementStage?:
    | "orientation"
    | "survival_basics"
    | "basic_conversation"
    | "functional_independence"
    | "confident_interaction"
    | "advanced_fluency"
    | null;
  progression?: ProgressionLedger;
  learningDirectionId?: LearningDirectionId;
} = {}) => {
  mockedReadProgressionLedger.mockResolvedValue(progression);
  mockedReadOfflinePackRecords.mockResolvedValue({});
  mockedReadPersistedLearningDirection.mockResolvedValue(learningDirectionId);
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

  return { tree: tree!, props };
};

describe("CURR-01/CURR-03 curriculum flow from course path", () => {
  beforeAll(async () => {
    await initializeI18n();
    await i18n.changeLanguage("mn");
  });

  beforeEach(() => {
    mockedReadProgressionLedger.mockReset();
    mockedReadOfflinePackRecords.mockReset();
    mockedReadPersistedOnboardingPlacement.mockReset();
    mockedReadPersistedLearningDirection.mockReset();
  });

  it("renders journey nodes in deterministic curriculum order", async () => {
    const { tree } = await renderCoursePath();

    const lessonCards = tree.root.findAll((node: renderer.ReactTestInstance) => {
      return typeof node.props.testID === "string" && node.props.testID.startsWith("journey-node-lesson-");
    });
    const lessonIds = Array.from(
      new Set(
        lessonCards.map((node: renderer.ReactTestInstance) =>
          node.props.testID.replace("journey-node-", "")
        )
      )
    ).filter((lessonId) => !lessonId.endsWith("-index"));

    expect(lessonIds).toEqual(beginnerCourse.lessons.map((lesson) => lesson.id));
    expect(tree.root.findAllByProps({ children: "Мэндчилгээний эхлэл" }).length).toBeGreaterThan(0);

    act(() => {
      tree.unmount();
    });
  });

  it("navigates only unlocked lessons to the objective screen by default", async () => {
    const { tree, props } = await renderCoursePath();

    const firstLessonCard = tree.root.findByProps({
      testID: "journey-node-lesson-greetings-hello",
    });
    const lockedLessonCard = tree.root.findByProps({
      testID: "journey-node-lesson-greetings-questions",
    });

    act(() => {
      firstLessonCard.props.onPress();
    });
    act(() => {
      lockedLessonCard.props.onPress();
    });

    expect(props.navigation.navigate).toHaveBeenCalledTimes(1);
    expect(props.navigation.navigate).toHaveBeenCalledWith("LessonObjective", {
      lessonId: "lesson-greetings-hello",
    });

    act(() => {
      tree.unmount();
    });
  });

  it("renders English to Mongolian starter nodes when that direction is selected", async () => {
    const { tree, props } = await renderCoursePath({
      learningDirectionId: "en_to_mn",
    });

    expect(
      tree.root.findByProps({
        testID: "journey-node-lesson-mn-sounds-vowels",
      })
    ).toBeTruthy();
    expect(
      tree.root.findAllByProps({
        testID: "journey-node-lesson-greetings-hello",
      })
    ).toHaveLength(0);

    const firstLessonCard = tree.root.findByProps({
      testID: "journey-node-lesson-mn-sounds-vowels",
    });

    act(() => {
      firstLessonCard.props.onPress();
    });

    expect(props.navigation.navigate).toHaveBeenCalledWith("LessonObjective", {
      lessonId: "lesson-mn-sounds-vowels",
    });

    act(() => {
      tree.unmount();
    });
  });

  it("keeps the next lesson locked when prerequisite completion is below pass threshold", async () => {
    const { tree, props } = await renderCoursePath({
      progression: {
        "lesson-greetings-hello": {
          attempts: 8,
          bestAccuracy: 0.79,
          passed: false,
          completedAt: "2026-03-06T03:10:00.000Z",
        },
      },
    });

    const secondLessonCard = tree.root.findByProps({
      testID: "journey-node-lesson-greetings-questions",
    });

    act(() => {
      secondLessonCard.props.onPress();
    });
    expect(props.navigation.navigate).not.toHaveBeenCalled();

    act(() => {
      tree.unmount();
    });
  });

  it("unlocks the next lesson when prerequisite is passed at threshold", async () => {
    const { tree, props } = await renderCoursePath({
      progression: {
        "lesson-greetings-hello": {
          attempts: 8,
          bestAccuracy: 0.8,
          passed: true,
          completedAt: "2026-03-06T03:15:00.000Z",
        },
      },
    });

    const secondLessonCard = tree.root.findByProps({
      testID: "journey-node-lesson-greetings-questions",
    });

    act(() => {
      secondLessonCard.props.onPress();
    });
    expect(props.navigation.navigate).toHaveBeenCalledWith("LessonObjective", {
      lessonId: "lesson-greetings-questions",
    });

    act(() => {
      tree.unmount();
    });
  });

  it("surfaces the placement-aligned stage as the current journey entry point", async () => {
    const { tree } = await renderCoursePath({
      placementStage: "basic_conversation",
    });

    expect(
      tree.root.findByProps({
        testID: "journey-current-stage",
      }).props.children
    ).toContain("Энгийн ярианы шат");
    expect(
      tree.root.findByProps({
        testID: "journey-node-lesson-en-classroom-language-input",
      })
    ).toBeTruthy();

    act(() => {
      tree.unmount();
    });
  });
});
