import React from "react";
import renderer, { act } from "react-test-renderer";
import {
  EXERCISE_RENDERER_TYPES,
  ExerciseRenderer,
} from "../features/lesson/components/ExerciseRenderer";
import {
  buildMongolianScriptSeedLessonPayload,
  buildSeedLessonPayload,
} from "../features/lesson/content/seedLessonCatalog";
import { i18n, initializeI18n } from "../i18n";
import { ThemeProvider } from "../ui/theme/ThemeProvider";

const payload = buildSeedLessonPayload({
  lessonId: "renderer-contract-lesson",
  titleKey: "curriculum.lessons.greetingsHello.title",
  objectiveKey: "curriculum.objectives.greetingsHello",
});

const getExerciseByType = (type: string, index = 0) => {
  const matches = payload.exercises.filter((exercise) => exercise.type === type);
  const match = matches[index];
  if (!match) {
    throw new Error(`Missing exercise type in test payload: ${type}`);
  }
  return match;
};

const scriptPayload = buildMongolianScriptSeedLessonPayload({
  lessonId: "renderer-script-contract-lesson",
  titleKey: "curriculum.lessons.greetingsHello.title",
  objectiveKey: "curriculum.objectives.greetingsHello",
});

const getScriptExerciseByType = (type: string, index = 0) => {
  const matches = scriptPayload.exercises.filter((exercise) => exercise.type === type);
  const match = matches[index];
  if (!match) {
    throw new Error(`Missing script exercise type in test payload: ${type}`);
  }
  return match;
};

describe("LESS-01 exercise renderer dispatch", () => {
  beforeAll(async () => {
    await initializeI18n();
    await i18n.changeLanguage("mn");
  });

  it("keeps renderer map parity with all required exercise types", () => {
    expect(EXERCISE_RENDERER_TYPES).toEqual([
      "conversation_reply",
      "grammar_tip",
      "guided_writing",
      "listen_select",
      "listen_type",
      "multiple_choice",
      "short_text",
      "speak_repeat",
      "tap_order",
    ]);
  });

  it("renders multiple choice and submits selected answer", () => {
    const submit = jest.fn();
    const exercise = getExerciseByType("multiple_choice");
    let tree: renderer.ReactTestRenderer;

    act(() => {
      tree = renderer.create(
        <ExerciseRenderer
          attemptCount={0}
          exercise={exercise}
          onSubmit={submit}
        />
      );
    });

    const choiceButton = tree!.root
      .findAllByProps({ testID: "exercise-choice-choice-hello" })
      .find((node: renderer.ReactTestInstance) => typeof node.props.onPress === "function");

    act(() => {
      choiceButton?.props.onPress();
    });

    const submitButton = tree!.root
      .findAllByProps({ testID: "exercise-submit" })
      .find((node: renderer.ReactTestInstance) => typeof node.props.onPress === "function");

    act(() => {
      submitButton?.props.onPress();
    });

    expect(submit).toHaveBeenCalledWith("choice-hello");

    act(() => {
      tree!.unmount();
    });
  });

  it("renders tap order and submits selected token order", () => {
    const submit = jest.fn();
    const exercise = getExerciseByType("tap_order");
    let tree: renderer.ReactTestRenderer;

    act(() => {
      tree = renderer.create(
        <ExerciseRenderer
          attemptCount={0}
          exercise={exercise}
          onSubmit={submit}
        />
      );
    });

    const tokenButtons = tree!.root.findAll((node: renderer.ReactTestInstance) => {
      return (
        typeof node.props.testID === "string" &&
        node.props.testID.startsWith("exercise-token-") &&
        typeof node.props.onPress === "function"
      );
    });

    act(() => {
      tokenButtons.forEach((button) => button.props.onPress());
    });

    const submitButton = tree!.root
      .findAllByProps({ testID: "exercise-submit" })
      .find((node: renderer.ReactTestInstance) => typeof node.props.onPress === "function");

    act(() => {
      submitButton?.props.onPress();
    });

    expect(submit).toHaveBeenCalledWith(["token-hello", "token-how", "token-are-you"]);

    act(() => {
      tree!.unmount();
    });
  });

  it("renders short text and submits typed input", () => {
    const submit = jest.fn();
    const exercise = getExerciseByType("short_text");
    let tree: renderer.ReactTestRenderer;

    act(() => {
      tree = renderer.create(
        <ExerciseRenderer
          attemptCount={0}
          exercise={exercise}
          onSubmit={submit}
        />
      );
    });

    const input = tree!.root.findByProps({ testID: "exercise-short-text-input" });

    act(() => {
      input.props.onChangeText("hello");
    });

    const submitButton = tree!.root
      .findAllByProps({ testID: "exercise-submit" })
      .find((node: renderer.ReactTestInstance) => typeof node.props.onPress === "function");

    act(() => {
      submitButton?.props.onPress();
    });

    expect(submit).toHaveBeenCalledWith("hello");

    act(() => {
      tree!.unmount();
    });
  });

  it("renders listen-select and submits selected answer", () => {
    const submit = jest.fn();
    const exercise = getExerciseByType("listen_select");
    let tree: renderer.ReactTestRenderer;

    act(() => {
      tree = renderer.create(
        <ExerciseRenderer
          attemptCount={1}
          exercise={exercise}
          onSubmit={submit}
          showTranscript
        />
      );
    });

    const choiceButton = tree!.root
      .findAllByProps({ testID: "exercise-choice-choice-hello-there" })
      .find((node: renderer.ReactTestInstance) => typeof node.props.onPress === "function");
    const transcriptNodes = tree!.root.findAllByProps({ testID: "exercise-listen-transcript" });

    expect(transcriptNodes.length).toBeGreaterThan(0);

    act(() => {
      choiceButton?.props.onPress();
    });

    const submitButton = tree!.root
      .findAllByProps({ testID: "exercise-submit" })
      .find((node: renderer.ReactTestInstance) => typeof node.props.onPress === "function");

    act(() => {
      submitButton?.props.onPress();
    });

    expect(submit).toHaveBeenCalledWith("choice-hello-there");

    act(() => {
      tree!.unmount();
    });
  });

  it("renders speak-repeat and submits fallback status when microphone is unavailable", () => {
    const submit = jest.fn();
    const exercise = getExerciseByType("speak_repeat");
    let tree: renderer.ReactTestRenderer;

    act(() => {
      tree = renderer.create(
        <ExerciseRenderer
          attemptCount={1}
          exercise={exercise}
          onSubmit={submit}
          speakingPermissionState="unavailable"
        />
      );
    });

    const continueWithoutMic = tree!.root
      .findAllByProps({ testID: "exercise-speak-continue-without-mic" })
      .find((node: renderer.ReactTestInstance) => typeof node.props.onPress === "function");

    act(() => {
      continueWithoutMic?.props.onPress();
    });

    expect(submit).toHaveBeenCalledWith({
      status: "unavailable",
      attemptIndex: 2,
      recordingUri: null,
      durationMs: null,
    });

    act(() => {
      tree!.unmount();
    });
  });

  it("renders dual-script Mongolian prompts, choices, transcripts, and references", () => {
    const submit = jest.fn();
    const multipleChoice = getScriptExerciseByType("multiple_choice");
    const listenSelect = getScriptExerciseByType("listen_select");
    const speakRepeat = getScriptExerciseByType("speak_repeat");
    let choiceTree: renderer.ReactTestRenderer;
    let listenTree: renderer.ReactTestRenderer;
    let speakTree: renderer.ReactTestRenderer;

    act(() => {
      choiceTree = renderer.create(
        <ThemeProvider>
          <ExerciseRenderer
            attemptCount={0}
            exercise={multipleChoice}
            mongolianScriptMode="dual_script"
            onSubmit={submit}
          />
        </ThemeProvider>
      );
    });

    expect(choiceTree!.root.findByProps({ testID: "exercise-prompt-script-cyrillic" }).props.children).toBe(
      "Сайн уу?"
    );
    expect(choiceTree!.root.findByProps({ testID: "exercise-choice-choice-sain-uu-script-romanized" }).props.children).toBe(
      "Sain uu"
    );

    act(() => {
      listenTree = renderer.create(
        <ThemeProvider>
          <ExerciseRenderer
            attemptCount={1}
            exercise={listenSelect}
            mongolianScriptMode="dual_script"
            onSubmit={submit}
            showTranscript
          />
        </ThemeProvider>
      );
    });

    expect(listenTree!.root.findByProps({ testID: "exercise-listen-transcript-cyrillic" }).props.children).toBe(
      "Сайн байна уу?"
    );

    act(() => {
      speakTree = renderer.create(
        <ThemeProvider>
          <ExerciseRenderer
            attemptCount={0}
            exercise={speakRepeat}
            mongolianScriptMode="dual_script"
            onSubmit={submit}
            speakingPermissionState="unavailable"
          />
        </ThemeProvider>
      );
    });

    expect(speakTree!.root.findByProps({ testID: "exercise-speak-reference-script-romanized" }).props.children).toBe(
      "Sain baina uu?"
    );

    act(() => {
      choiceTree!.unmount();
      listenTree!.unmount();
      speakTree!.unmount();
    });
  });
});
