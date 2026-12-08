import React from "react";
import { Audio } from "expo-av";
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
      key: "LessonSession-speaking-fallback-integration-test-key",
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

const moveToSpeakStep = (tree: renderer.ReactTestRenderer) => {
  for (let step = 0; step < 12 && String(tree.root.findByProps({ testID: "lesson-current-type" }).props.children) !== "speak_repeat"; step += 1) {
    submitCurrentExercise(tree);
    continueAfterFeedback(tree);
  }
};

describe("SPKG-04 speaking fallback integration", () => {
  const audioModule = Audio as unknown as {
    getPermissionsAsync: jest.Mock;
    requestPermissionsAsync: jest.Mock;
  };

  beforeAll(async () => {
    await initializeI18n();
    await i18n.changeLanguage("mn");
  });

  beforeEach(() => {
    audioModule.getPermissionsAsync.mockResolvedValue({
      status: "granted",
      granted: true,
      canAskAgain: true,
      expires: "never",
    });
    audioModule.requestPermissionsAsync.mockResolvedValue({
      status: "granted",
      granted: true,
      canAskAgain: true,
      expires: "never",
    });
  });

  it("keeps continue path available when microphone permission is denied", async () => {
    audioModule.getPermissionsAsync.mockResolvedValue({
      status: "denied",
      granted: false,
      canAskAgain: true,
      expires: "never",
    });
    audioModule.requestPermissionsAsync.mockResolvedValue({
      status: "denied",
      granted: false,
      canAskAgain: false,
      expires: "never",
    });

    let tree: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderWithTheme(<LessonSessionScreen {...createProps()} />);
    });

    moveToSpeakStep(tree!);

    const requestPermission = getPressableByTestId(tree!, "exercise-speak-request-permission");
    await act(async () => {
      requestPermission?.props.onPress();
      await Promise.resolve();
    });

    const continueWithoutMic = getPressableByTestId(tree!, "exercise-speak-continue-without-mic");
    act(() => {
      continueWithoutMic?.props.onPress();
    });

    const fallbackNotice = tree!.root.findByProps({ testID: "lesson-session-speaking-fallback-notice" });
    expect(fallbackNotice.props.children).toBe(i18n.t("speaking.permission.denied", { ns: "lesson" }));

    continueAfterFeedback(tree!);
    expect(tree!.root.findByProps({ testID: "lesson-current-type" }).props.children).toBe("tap_order");

    await act(async () => {
      tree!.unmount();
    });
  });

  it("keeps continue path available when speaking scoring falls back to unavailable", async () => {
    let tree: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderWithTheme(<LessonSessionScreen {...createProps()} />);
    });

    moveToSpeakStep(tree!);

    const continueWithoutMic = getPressableByTestId(tree!, "exercise-speak-continue-without-mic");
    act(() => {
      continueWithoutMic?.props.onPress();
    });

    const fallbackNotice = tree!.root.findByProps({ testID: "lesson-session-speaking-fallback-notice" });
    expect(fallbackNotice.props.children).toBe(i18n.t("speaking.permission.unavailable", { ns: "lesson" }));

    continueAfterFeedback(tree!);
    expect(tree!.root.findByProps({ testID: "lesson-current-type" }).props.children).toBe("tap_order");

    await act(async () => {
      tree!.unmount();
    });
  });
});
