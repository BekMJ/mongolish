import React from "react";
import { Audio } from "expo-av";
import * as Speech from "expo-speech";
import renderer, { act } from "react-test-renderer";
import { LessonSessionScreen } from "../features/lesson/screens/LessonSessionScreen";
import {
  getLessonLatencyTracker,
  resetSharedLessonLatencyTrackerForTests,
} from "../features/lesson/performance/lessonLatencyTracker";
import { i18n, initializeI18n } from "../i18n";
import { renderWithTheme } from "./renderWithTheme";

const createProps = (lessonId = "lesson-greetings-hello") => {
  return {
    navigation: {
      navigate: jest.fn(),
    },
    route: {
      key: "LessonSession-audio-test-key",
      name: "LessonSession",
      params: { lessonId },
    },
  } as any;
};

type MockSound = {
  playFromPositionAsync: jest.Mock<Promise<void>, [number]>;
  setRateAsync: jest.Mock<Promise<void>, [number, boolean]>;
  unloadAsync: jest.Mock<Promise<void>, []>;
};

const createMockSound = (): MockSound => {
  return {
    playFromPositionAsync: jest.fn(async (_positionMillis: number) => undefined),
    setRateAsync: jest.fn(async (_rate: number, _shouldCorrectPitch: boolean) => undefined),
    unloadAsync: jest.fn(async () => undefined),
  };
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

const submitCurrentExercise = async (tree: renderer.ReactTestRenderer) => {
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
  } else if (exerciseType === "speak_repeat") {
    const continueWithoutMic = getPressableByTestId(tree, "exercise-speak-continue-without-mic");
    await act(async () => {
      continueWithoutMic?.props.onPress();
    });
    return;
  }

  const submitButton = getPressableByTestId(tree, "exercise-submit");
  await act(async () => {
    submitButton?.props.onPress();
  });
};

const continueAfterFeedback = async (tree: renderer.ReactTestRenderer) => {
  const continueButton = getPressableByTestId(tree, "lesson-feedback-continue");
  await act(async () => {
    continueButton?.props.onPress();
  });
};

const advanceOneStep = async (tree: renderer.ReactTestRenderer) => {
  await submitCurrentExercise(tree);
  await continueAfterFeedback(tree);
};

const moveToFirstListenStep = async (tree: renderer.ReactTestRenderer) => {
  for (let step = 0; step < 12 && getCurrentExerciseType(tree) !== "listen_select"; step += 1) {
    await advanceOneStep(tree);
  }
};

describe("LIST-01 lesson audio runtime behavior", () => {
  const createAsyncMock = (Audio as any).Sound.createAsync as jest.Mock;
  const speakMock = Speech.speak as jest.Mock;
  const stopMock = Speech.stop as jest.Mock;

  beforeAll(async () => {
    await initializeI18n();
    await i18n.changeLanguage("mn");
  });

  beforeEach(() => {
    createAsyncMock.mockReset();
    speakMock.mockReset();
    stopMock.mockReset();
    resetSharedLessonLatencyTrackerForTests();
  });

  it("uses generated TTS once per listen step, allows replay, toggles speed, and stops on transitions", async () => {
    const soundInstances: MockSound[] = [];

    createAsyncMock.mockImplementation(async () => {
      const sound = createMockSound();
      soundInstances.push(sound);
      return { sound };
    });

    let tree: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderWithTheme(<LessonSessionScreen {...createProps()} />);
    });

    await moveToFirstListenStep(tree!);

    expect(getCurrentExerciseType(tree!)).toBe("listen_select");
    expect(createAsyncMock).not.toHaveBeenCalled();
    expect(speakMock).toHaveBeenCalledTimes(1);
    expect(speakMock).toHaveBeenLastCalledWith(
      expect.any(String),
      expect.objectContaining({ language: "en-US", rate: 1 })
    );

    const firstSound = soundInstances[0];
    expect(firstSound).toBeUndefined();

    const replayButton = getPressableByTestId(tree!, "exercise-listen-replay");
    await act(async () => {
      replayButton?.props.onPress();
      replayButton?.props.onPress();
    });
    expect(speakMock).toHaveBeenCalledTimes(3);

    const speedButton = getPressableByTestId(tree!, "exercise-listen-speed");
    await act(async () => {
      speedButton?.props.onPress();
    });
    await act(async () => {
      replayButton?.props.onPress();
    });
    expect(speakMock).toHaveBeenLastCalledWith(
      expect.any(String),
      expect.objectContaining({ language: "en-US", rate: 0.82 })
    );
    await act(async () => {
      speedButton?.props.onPress();
    });
    await act(async () => {
      replayButton?.props.onPress();
    });
    expect(speakMock).toHaveBeenLastCalledWith(
      expect.any(String),
      expect.objectContaining({ language: "en-US", rate: 1 })
    );

    await advanceOneStep(tree!);
    expect(stopMock).toHaveBeenCalled();
    expect(getCurrentExerciseType(tree!)).toBe("listen_type");

    for (let step = 0; step < 12 && getCurrentExerciseType(tree!) !== "listen_select"; step += 1) {
      await advanceOneStep(tree!);
    }

    expect(getCurrentExerciseType(tree!)).toBe("listen_select");
    expect(createAsyncMock).not.toHaveBeenCalled();
    expect(speakMock).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ language: "en-US" })
    );

    const latencySnapshot = getLessonLatencyTracker().getSnapshot();
    expect(latencySnapshot.nextExerciseReadyMs.sampleCount).toBeGreaterThanOrEqual(7);
    expect(latencySnapshot.listenAudioReadyMs.sampleCount).toBeGreaterThanOrEqual(2);
    expect(latencySnapshot.listenAudioReadyMs.p95Ms).not.toBeNull();

    await act(async () => {
      tree!.unmount();
    });
    expect(stopMock).toHaveBeenCalled();
  });

  it("ends listen-audio ready boundary with localized fallback when TTS cannot initialize", async () => {
    speakMock.mockImplementation(() => {
      throw new Error("TTS init failed");
    });

    let tree: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderWithTheme(<LessonSessionScreen {...createProps()} />);
    });

    await moveToFirstListenStep(tree!);

    const errorNode = tree!.root.findByProps({ testID: "exercise-listen-audio-error" });
    expect(errorNode.props.children).toBe(
      i18n.t("audio.errors.playbackUnavailable", { ns: "lesson" })
    );

    const latencySnapshot = getLessonLatencyTracker().getSnapshot();
    expect(latencySnapshot.nextExerciseReadyMs.sampleCount).toBeGreaterThanOrEqual(4);
    expect(latencySnapshot.listenAudioReadyMs.sampleCount).toBe(1);
    expect(latencySnapshot.listenAudioReadyMs.latestMs).not.toBeNull();

    await act(async () => {
      await continueAfterFeedback(tree!);
    });

    expect(getCurrentExerciseType(tree!)).toBe("listen_select");

    await act(async () => {
      await submitCurrentExercise(tree!);
    });

    await act(async () => {
      tree!.unmount();
    });
  });

  it("keeps exercise rendering ready while generated audio initializes", async () => {
    createAsyncMock.mockImplementation(
      async () =>
        await new Promise(() => {
          // Intentionally unresolved to simulate delayed optional audio readiness.
        })
    );

    let tree: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderWithTheme(<LessonSessionScreen {...createProps()} />);
    });

    await moveToFirstListenStep(tree!);

    expect(getCurrentExerciseType(tree!)).toBe("listen_select");
    const choiceButtons = getPressablesByPrefix(tree!, "exercise-choice-");
    expect(choiceButtons.length).toBeGreaterThan(0);

    const latencySnapshot = getLessonLatencyTracker().getSnapshot();
    expect(latencySnapshot.nextExerciseReadyMs.sampleCount).toBeGreaterThanOrEqual(4);
    expect(latencySnapshot.listenAudioReadyMs.sampleCount).toBe(1);

    await act(async () => {
      tree!.unmount();
    });
  });
});
