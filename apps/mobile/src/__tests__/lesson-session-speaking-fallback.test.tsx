import React from "react";
import renderer, { act } from "react-test-renderer";
import { LessonSessionScreen } from "../features/lesson/screens/LessonSessionScreen";
import { i18n, initializeI18n } from "../i18n";
import { renderWithTheme } from "./renderWithTheme";

const createProps = (lessonId = "lesson-greetings-hello") => {
  return {
    navigation: {
      navigate: jest.fn(),
    },
    route: {
      key: "LessonSession-speaking-fallback-test-key",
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

const submitCurrentExercise = (tree: renderer.ReactTestRenderer) => {
  const exerciseType = String(tree.root.findByProps({ testID: "lesson-current-type" }).props.children);

  if (exerciseType === "grammar_tip" || exerciseType === "multiple_choice" || exerciseType === "listen_select") {
    const choiceButton = tree.root.findAll((node: renderer.ReactTestInstance) => {
      return (
        typeof node.props.testID === "string" &&
        node.props.testID.startsWith("exercise-choice-") &&
        typeof node.props.onPress === "function"
      );
    })[0];

    act(() => {
      choiceButton?.props.onPress();
    });
  } else if (exerciseType === "tap_order") {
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
  } else if (exerciseType === "short_text") {
    const input = tree.root.findByProps({ testID: "exercise-short-text-input" });
    act(() => {
      input.props.onChangeText("hello");
    });
  } else if (exerciseType === "listen_type") {
    const input = tree.root.findByProps({ testID: "exercise-listen-type-input" });
    act(() => {
      input.props.onChangeText("hello");
    });
  } else if (exerciseType === "guided_writing") {
    const input = tree.root.findByProps({ testID: "exercise-guided-writing-input" });
    act(() => {
      input.props.onChangeText("I need water.");
    });
  } else if (exerciseType === "conversation_reply") {
    const input = tree.root.findByProps({ testID: "exercise-conversation-reply-input" });
    act(() => {
      input.props.onChangeText("I need help.");
    });
  }

  const submitButton = getPressableByTestId(tree, "exercise-submit");
  act(() => {
    submitButton?.props.onPress();
  });
};

const continueAfterFeedback = (tree: renderer.ReactTestRenderer) => {
  const continueButton = getPressableByTestId(tree, "lesson-feedback-continue");
  act(() => {
    continueButton?.props.onPress();
  });
};

const moveToSpeakRepeatStep = (tree: renderer.ReactTestRenderer) => {
  for (let step = 0; step < 12 && String(tree.root.findByProps({ testID: "lesson-current-type" }).props.children) !== "speak_repeat"; step += 1) {
    submitCurrentExercise(tree);
    continueAfterFeedback(tree);
  }
};

describe("SPKG-04 speaking permission fallback", () => {
  beforeAll(async () => {
    await initializeI18n();
    await i18n.changeLanguage("mn");
  });

  it("keeps lesson progression available when user continues without microphone", () => {
    const props = createProps();
    let tree: renderer.ReactTestRenderer;

    act(() => {
      tree = renderWithTheme(<LessonSessionScreen {...props} />);
    });

    moveToSpeakRepeatStep(tree!);

    const currentType = tree!.root.findByProps({ testID: "lesson-current-type" });
    expect(currentType.props.children).toBe("speak_repeat");

    const continueWithoutMic = getPressableByTestId(tree!, "exercise-speak-continue-without-mic");
    act(() => {
      continueWithoutMic?.props.onPress();
    });

    const fallbackNotice = tree!.root.findByProps({
      testID: "lesson-session-speaking-fallback-notice",
    });
    expect(fallbackNotice.props.children).toBe(i18n.t("speaking.permission.unavailable", { ns: "lesson" }));

    continueAfterFeedback(tree!);

    const nextType = tree!.root.findByProps({ testID: "lesson-current-type" });
    expect(nextType.props.children).toBe("tap_order");

    act(() => {
      tree!.unmount();
    });
  });
});
