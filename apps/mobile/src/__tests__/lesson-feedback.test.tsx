import React from "react";
import renderer, { act } from "react-test-renderer";
import { LessonSessionScreen } from "../features/lesson/screens/LessonSessionScreen";
import { i18n, initializeI18n } from "../i18n";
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

const createProps = (lessonId = "lesson-greetings-hello") => {
  return {
    navigation: {
      navigate: jest.fn(),
    },
    route: {
      key: "LessonSession-feedback-test-key",
      name: "LessonSession",
      params: { lessonId },
    },
  } as any;
};

const getPressableByTestId = (tree: renderer.ReactTestRenderer, testID: string) => {
  return tree.root
    .findAllByProps({ testID })
    .find((node: renderer.ReactTestInstance) => typeof node.props.onPress === "function");
};

const mockedTriggerSemanticHaptic = triggerSemanticHaptic as jest.MockedFunction<
  typeof triggerSemanticHaptic
>;

describe("LESS-02 lesson feedback UI progress/score/continue/retry behavior", () => {
  beforeAll(async () => {
    await initializeI18n();
    await i18n.changeLanguage("mn");
  });

  beforeEach(() => {
    mockedTriggerSemanticHaptic.mockClear();
  });

  it("shows immediate feedback with progress+score movement before continue on correct submit", async () => {
    const props = createProps();
    let tree: renderer.ReactTestRenderer;

    act(() => {
      tree = renderWithTheme(<LessonSessionScreen {...props} />);
    });

    const progressLabelBefore = tree!.root.findByProps({ testID: "lesson-progress-label" });
    const scoreLabelBefore = tree!.root.findByProps({ testID: "lesson-score-label" });
    expect(tree!.root.findByProps({ testID: "lesson-status-label" })).toBeDefined();
    expect(tree!.root.findByProps({ testID: "lesson-progress-remaining" })).toBeDefined();
    expect(tree!.root.findByProps({ testID: "lesson-progress-next-action" })).toBeDefined();
    expect(tree!.root.findByProps({ testID: "lesson-progress-track" })).toBeDefined();
    expect(tree!.root.findByProps({ testID: "lesson-progress-fill" })).toBeDefined();
    expect(progressLabelBefore.props.children).toBe(i18n.t("progress.step", { ns: "lesson", current: 0, total: 12 }));
    expect(scoreLabelBefore.props.children).toBe(i18n.t("progress.score", { ns: "lesson", score: 0 }));

    const firstTypeBefore = tree!.root.findByProps({ testID: "lesson-current-type" });
    expect(firstTypeBefore.props.children).toBe("grammar_tip");

    const correctChoiceButton = getPressableByTestId(tree!, "exercise-choice-choice-lesson-greetings-hello-grammar-correct");
    const submitButton = getPressableByTestId(tree!, "exercise-submit");

    act(() => {
      correctChoiceButton?.props.onPress();
    });
    act(() => {
      submitButton?.props.onPress();
    });
    await act(async () => undefined);

    const progressLabelAfter = tree!.root.findByProps({ testID: "lesson-progress-label" });
    const scoreLabelAfter = tree!.root.findByProps({ testID: "lesson-score-label" });
    expect(progressLabelAfter.props.children).toBe(i18n.t("progress.step", { ns: "lesson", current: 1, total: 12 }));
    expect(scoreLabelAfter.props.children).toBe(i18n.t("progress.score", { ns: "lesson", score: 1 }));
    expect(tree!.root.findAllByProps({ testID: "lesson-feedback-card" }).length).toBeGreaterThan(0);
    expect(tree!.root.findByProps({ testID: "lesson-feedback-reaction" })).toBeDefined();
    expect(tree!.root.findByProps({ testID: "lesson-feedback-reaction-title" }).props.children).toBe(
      i18n.t("reaction.correctTitle", { ns: "lesson" })
    );
    expect(tree!.root.findAllByProps({ testID: "lesson-feedback-explanation" })).toHaveLength(0);
    expect(tree!.root.findByProps({ testID: "lesson-feedback-next-action" })).toBeDefined();
    expect(tree!.root.findByProps({ testID: "lesson-feedback-attempt" })).toBeDefined();
    expect(tree!.root.findByProps({ testID: "lesson-feedback-continue" })).toBeDefined();
    expect(mockedTriggerSemanticHaptic).toHaveBeenCalledWith("correct-answer");

    const typeBeforeContinue = tree!.root.findByProps({ testID: "lesson-current-type" });
    expect(typeBeforeContinue.props.children).toBe("grammar_tip");

    const continueButton = getPressableByTestId(tree!, "lesson-feedback-continue");
    act(() => {
      continueButton?.props.onPress();
    });
    expect(mockedTriggerSemanticHaptic).toHaveBeenCalledWith("selection");

    const typeAfterContinue = tree!.root.findByProps({ testID: "lesson-current-type" });
    expect(typeAfterContinue.props.children).toBe("multiple_choice");

    act(() => {
      tree!.unmount();
    });
  });

  it("shows incorrect feedback and retry path without increasing progress or score", async () => {
    const props = createProps();
    let tree: renderer.ReactTestRenderer;

    act(() => {
      tree = renderWithTheme(<LessonSessionScreen {...props} />);
    });

    const wrongChoiceButton = getPressableByTestId(tree!, "exercise-choice-choice-lesson-greetings-hello-grammar-distractor-1");
    const submitButton = getPressableByTestId(tree!, "exercise-submit");

    act(() => {
      wrongChoiceButton?.props.onPress();
    });
    act(() => {
      submitButton?.props.onPress();
    });
    await act(async () => undefined);

    const progressLabel = tree!.root.findByProps({ testID: "lesson-progress-label" });
    const scoreLabel = tree!.root.findByProps({ testID: "lesson-score-label" });
    expect(progressLabel.props.children).toBe(i18n.t("progress.step", { ns: "lesson", current: 0, total: 12 }));
    expect(scoreLabel.props.children).toBe(i18n.t("progress.score", { ns: "lesson", score: 0 }));
    expect(tree!.root.findAllByProps({ testID: "lesson-feedback-retry" }).length).toBeGreaterThan(0);
    expect(tree!.root.findAllByProps({ testID: "lesson-feedback-card" }).length).toBeGreaterThan(0);
    expect(tree!.root.findAllByProps({ testID: "lesson-feedback-reaction" }).length).toBeGreaterThan(0);
    expect(tree!.root.findByProps({ testID: "lesson-feedback-reaction-mascot" })).toBeDefined();
    expect(tree!.root.findByProps({ testID: "lesson-feedback-next-action" })).toBeDefined();
    expect(tree!.root.findByProps({ testID: "lesson-feedback-attempt" })).toBeDefined();
    expect(tree!.root.findByProps({ testID: "lesson-feedback-continue" })).toBeDefined();
    expect(mockedTriggerSemanticHaptic).toHaveBeenCalledWith("incorrect-answer");
    const explanationFeedback = tree!.root.findByProps({ testID: "lesson-feedback-explanation" });
    expect(explanationFeedback.props.children).toBe(
      i18n.t("feedback.explanations.selection.wrongChoice", { ns: "lesson" })
    );

    const retryButton = getPressableByTestId(tree!, "lesson-feedback-retry");
    act(() => {
      retryButton?.props.onPress();
    });
    expect(mockedTriggerSemanticHaptic).toHaveBeenCalledWith("selection");

    expect(tree!.root.findAllByProps({ testID: "lesson-feedback-card" })).toHaveLength(0);
    const currentType = tree!.root.findByProps({ testID: "lesson-current-type" });
    expect(currentType.props.children).toBe("grammar_tip");

    act(() => {
      tree!.unmount();
    });
  });
});
