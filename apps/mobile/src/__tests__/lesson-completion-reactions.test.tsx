import React from "react";
import renderer, { act } from "react-test-renderer";
import { LessonSessionScreen } from "../features/lesson/screens/LessonSessionScreen";
import { initializeI18n, i18n } from "../i18n";
import { triggerSemanticHaptic } from "../ui/feedback/haptics";
import { renderWithTheme } from "./renderWithTheme";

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

jest.mock("../ui/feedback/haptics", () => ({
  triggerSemanticHaptic: jest.fn(async () => true),
}));

const createProps = () =>
  ({
    navigation: {
      navigate: jest.fn(),
    },
    route: {
      key: "LessonSession-completion-reaction-test-key",
      name: "LessonSession",
      params: { lessonId: "lesson-greetings-hello" },
    },
  }) as any;

const getPressableByTestId = (tree: renderer.ReactTestRenderer, testID: string) =>
  tree.root
    .findAllByProps({ testID })
    .find((node: renderer.ReactTestInstance) => typeof node.props.onPress === "function");

const countUniqueAccentIds = (tree: renderer.ReactTestRenderer, prefix: string) =>
  new Set(
    tree.root
      .findAll((node) => String(node.props.testID ?? "").startsWith(prefix))
      .map((node) => String(node.props.testID))
  ).size;

const mockedTriggerSemanticHaptic = triggerSemanticHaptic as jest.MockedFunction<
  typeof triggerSemanticHaptic
>;

describe("Phase 22 lesson completion reactions", () => {
  beforeAll(async () => {
    await initializeI18n();
    await i18n.changeLanguage("mn");
  });

  beforeEach(() => {
    mockedTriggerSemanticHaptic.mockClear();
  });

  it("shows a mascot-backed completion reaction and keeps the finish action obvious", async () => {
    const props = createProps();
    let tree: renderer.ReactTestRenderer;

    act(() => {
      tree = renderWithTheme(<LessonSessionScreen {...props} />);
    });

    const endButton = getPressableByTestId(tree!, "lesson-session-end");
    act(() => {
      endButton?.props.onPress();
    });
    await act(async () => undefined);

    expect(tree!.root.findByProps({ testID: "lesson-session-complete" })).toBeDefined();
    expect(tree!.root.findByProps({ testID: "lesson-session-complete-reaction" })).toBeDefined();
    expect(
      tree!.root.findByProps({ testID: "lesson-session-complete-reaction-title" }).props.children
    ).toBe(i18n.t("reaction.completionTitle", { ns: "lesson" }));
    expect(
      countUniqueAccentIds(tree!, "lesson-session-complete-reaction-mascot-accent-")
    ).toBe(0);
    expect(tree!.root.findByProps({ testID: "lesson-session-finish" })).toBeDefined();
    expect(mockedTriggerSemanticHaptic).toHaveBeenCalledWith("lesson-complete");

    const finishButton = getPressableByTestId(tree!, "lesson-session-finish");
    act(() => {
      finishButton?.props.onPress();
    });

    expect(props.navigation.navigate).toHaveBeenCalledWith("CoursePath");

    act(() => {
      tree!.unmount();
    });
  });
});
