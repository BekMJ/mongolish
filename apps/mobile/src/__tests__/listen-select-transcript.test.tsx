import React from "react";
import renderer, { act } from "react-test-renderer";
import { ListenSelectExercise } from "../features/lesson/components/renderers/ListenSelectExercise";
import { LessonSessionScreen } from "../features/lesson/screens/LessonSessionScreen";
import { i18n, initializeI18n } from "../i18n";
import { renderWithTheme } from "./renderWithTheme";

const createProps = (lessonId = "lesson-greetings-hello") => {
  return {
    navigation: {
      navigate: jest.fn(),
    },
    route: {
      key: "LessonSession-transcript-test-key",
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

const getPressablesByPrefix = (tree: renderer.ReactTestRenderer, testIdPrefix: string) => {
  return tree.root.findAll((node: renderer.ReactTestInstance) => {
    return (
      typeof node.props.testID === "string" &&
      node.props.testID.startsWith(testIdPrefix) &&
      typeof node.props.onPress === "function"
    );
  });
};

const getCurrentExerciseType = (tree: renderer.ReactTestRenderer): string => {
  return String(tree.root.findByProps({ testID: "lesson-current-type" }).props.children);
};

const submitAndContinueCurrentStep = async (tree: renderer.ReactTestRenderer) => {
  const exerciseType = getCurrentExerciseType(tree);

  if (exerciseType === "grammar_tip" || exerciseType === "multiple_choice" || exerciseType === "listen_select") {
    const choiceButtons = getPressablesByPrefix(tree, "exercise-choice-");
    await act(async () => {
      choiceButtons[0]?.props.onPress();
    });
  } else if (exerciseType === "tap_order") {
    const tokenButtons = getPressablesByPrefix(tree, "exercise-token-");
    await act(async () => {
      tokenButtons.forEach((tokenButton) => tokenButton.props.onPress());
    });
  } else if (exerciseType === "short_text") {
    const input = tree.root.findByProps({ testID: "exercise-short-text-input" });
    await act(async () => {
      input.props.onChangeText("hello");
    });
  } else if (exerciseType === "listen_type") {
    const input = tree.root.findByProps({ testID: "exercise-listen-type-input" });
    await act(async () => {
      input.props.onChangeText("hello");
    });
  } else if (exerciseType === "guided_writing") {
    const input = tree.root.findByProps({ testID: "exercise-guided-writing-input" });
    await act(async () => {
      input.props.onChangeText("I need water.");
    });
  } else if (exerciseType === "conversation_reply") {
    const input = tree.root.findByProps({ testID: "exercise-conversation-reply-input" });
    await act(async () => {
      input.props.onChangeText("I need help.");
    });
  }

  const submitButton = getPressableByTestId(tree, "exercise-submit");
  await act(async () => {
    submitButton?.props.onPress();
  });

  const continueButton = getPressableByTestId(tree, "lesson-feedback-continue");
  await act(async () => {
    continueButton?.props.onPress();
  });
};

const moveToFirstListenStep = async (tree: renderer.ReactTestRenderer) => {
  for (let step = 0; step < 12 && getCurrentExerciseType(tree) !== "listen_select"; step += 1) {
    await submitAndContinueCurrentStep(tree);
  }
};

describe("LIST-01 listen-select transcript reveal contract", () => {
  beforeAll(async () => {
    await initializeI18n();
    await i18n.changeLanguage("mn");
  });

  it("hides transcript before first attempt and reveals it after first attempt while choices stay visible", async () => {
    let tree: renderer.ReactTestRenderer;

    await act(async () => {
      tree = renderWithTheme(<LessonSessionScreen {...createProps()} />);
    });

    await moveToFirstListenStep(tree!);

    expect(getCurrentExerciseType(tree!)).toBe("listen_select");
    expect(tree!.root.findAllByProps({ testID: "exercise-listen-transcript" })).toHaveLength(0);

    const choicesBeforeAttempt = getPressablesByPrefix(tree!, "exercise-choice-");
    expect(choicesBeforeAttempt.length).toBeGreaterThan(0);

    const listenSelectExercise = tree!.root.findByType(ListenSelectExercise).props.exercise;
    const correctChoiceTestID = `exercise-choice-${listenSelectExercise.correctChoiceId}`;
    const wrongChoice = choicesBeforeAttempt.find(
      (choice) => choice.props.testID !== correctChoiceTestID
    );
    const submitButton = getPressableByTestId(tree!, "exercise-submit");

    expect(wrongChoice).toBeTruthy();

    await act(async () => {
      wrongChoice?.props.onPress();
    });
    await act(async () => {
      submitButton?.props.onPress();
    });

    expect(tree!.root.findAllByProps({ testID: "exercise-listen-transcript" }).length).toBeGreaterThan(0);
    expect(tree!.root.findAllByProps({ testID: "exercise-listen-transcript-label" }).length).toBeGreaterThan(0);

    const retryButton = getPressableByTestId(tree!, "lesson-feedback-retry");
    await act(async () => {
      retryButton?.props.onPress();
    });

    expect(tree!.root.findAllByProps({ testID: "exercise-listen-transcript" }).length).toBeGreaterThan(0);
    expect(getPressablesByPrefix(tree!, "exercise-choice-").length).toBeGreaterThan(0);

    await act(async () => {
      tree!.unmount();
    });
  });
});
