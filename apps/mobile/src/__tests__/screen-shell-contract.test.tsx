import React from "react";
import renderer, { act } from "react-test-renderer";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { ThemeProvider } from "../ui/theme/ThemeProvider";
import { AppScreenShell } from "../ui/components/AppScreenShell";
import {
  LessonScreenShell,
  resolveLessonMascotLearningState,
} from "../features/lesson/components/LessonScreenShell";

jest.mock("expo-linear-gradient", () => {
  const React = require("react");
  const { View } = require("react-native");

  return {
    LinearGradient: ({ children, ...props }: any) => <View {...props}>{children}</View>,
  };
});

jest.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) => {
      if (key === "progress.step") {
        return `Step ${options?.current}/${options?.total}`;
      }

      if (key === "progress.score") {
        return `Score ${options?.score}`;
      }

      if (key === "progress.completedLabel") {
        return "Completed";
      }

      if (key === "progress.lessonLabel") {
        return "Lesson";
      }

      if (key === "sequence.progress") {
        return `Sequence ${options?.current}/${options?.total}`;
      }

      if (key === "sequence.stages.build.label") {
        return "Build";
      }

      if (key === "sequence.stages.build.description") {
        return "Put the words in order.";
      }

      return key;
    },
  }),
}));

describe("Phase 14 screen shell contract", () => {
  it("renders a reusable backdrop and centered frame", async () => {
    let tree: renderer.ReactTestRenderer;

    await act(async () => {
      tree = renderer.create(
        <ThemeProvider>
          <AppScreenShell scroll={false} testID="custom-shell" variant="centered">
            <Text testID="shell-child">Content</Text>
          </AppScreenShell>
        </ThemeProvider>
      );
    });

    expect(tree!.root.findByProps({ testID: "custom-shell" })).toBeDefined();
    expect(tree!.root.findByProps({ testID: "app-screen-shell-backdrop" })).toBeDefined();
    expect(tree!.root.findByProps({ testID: "app-screen-shell-frame" })).toBeDefined();
    expect(tree!.root.findByProps({ testID: "shell-child" }).props.children).toBe("Content");

    act(() => {
      tree!.unmount();
    });
  });

  it("can wrap content in a keyboard-aware container for auth forms", async () => {
    let tree: renderer.ReactTestRenderer;

    await act(async () => {
      tree = renderer.create(
        <ThemeProvider>
          <AppScreenShell keyboardAware testID="keyboard-shell" variant="centered">
            <Text testID="keyboard-shell-child">Form</Text>
          </AppScreenShell>
        </ThemeProvider>
      );
    });

    expect(tree!.root.findByProps({ testID: "keyboard-shell" })).toBeDefined();
    expect(tree!.root.findByProps({ testID: "app-screen-shell-keyboard-aware" })).toBeDefined();
    expect(tree!.root.findByProps({ testID: "keyboard-shell-child" }).props.children).toBe("Form");
    const scrollView = tree!.root.findByType(ScrollView);
    const contentStyle = StyleSheet.flatten(scrollView.props.contentContainerStyle);
    expect(contentStyle.paddingTop).toBe(76);
    expect(contentStyle.paddingBottom).toBe(66);

    act(() => {
      tree!.unmount();
    });
  });

  it("lets LessonScreenShell render through the shared shell and surface primitives", async () => {
    let tree: renderer.ReactTestRenderer;

    await act(async () => {
      tree = renderer.create(
        <ThemeProvider>
          <LessonScreenShell
            children={<Text testID="exercise-content">Exercise</Text>}
            completedSteps={1}
            feedback={null}
            objective="Practice sentence order"
            onContinue={jest.fn()}
            onRetry={jest.fn()}
            score={92}
            sequenceEntry={{
              descriptionKey: "sequence.stages.build.description",
              exerciseId: "exercise-1",
              exerciseType: "tap_order",
              labelKey: "sequence.stages.build.label",
              stageId: "build",
              stageOccurrence: 1,
              stageTotal: 1,
              stepNumber: 2,
              totalSteps: 4,
            }}
            status="in_progress"
            title="Travel basics"
            totalSteps={4}
          />
        </ThemeProvider>
      );
    });

    expect(tree!.root.findByProps({ testID: "lesson-screen-shell" })).toBeDefined();
    expect(tree!.root.findByProps({ testID: "lesson-shell-heading" })).toBeDefined();
    expect(tree!.root.findByProps({ testID: "lesson-sequence-stage-label" }).props.children).toBe("Build");
    expect(tree!.root.findByProps({ testID: "lesson-sequence-stage-progress" }).props.children).toBe(
      "Sequence 2/4"
    );
    expect(tree!.root.findByProps({ testID: "exercise-content" }).props.children).toBe("Exercise");
    expect(tree!.root.findAllByType(View).length).toBeGreaterThan(0);

    act(() => {
      tree!.unmount();
    });
  });

  it("maps lesson feedback and audio stages to contextual mascot states", () => {
    const listenEntry = {
      descriptionKey: "sequence.stages.listen.description",
      exerciseId: "exercise-1",
      exerciseType: "listen_select" as const,
      labelKey: "sequence.stages.listen.label",
      stageId: "listen" as const,
      stageOccurrence: 1,
      stageTotal: 1,
      stepNumber: 1,
      totalSteps: 4,
    };
    const speakEntry = {
      ...listenEntry,
      exerciseType: "speak_repeat" as const,
      stageId: "speak" as const,
    };

    expect(resolveLessonMascotLearningState("in_progress", null, listenEntry)).toBe("listening");
    expect(resolveLessonMascotLearningState("in_progress", null, speakEntry)).toBe("speaking");
    expect(
      resolveLessonMascotLearningState(
        "feedback",
        {
          attempt: 1,
          exerciseId: "exercise-1",
          hintKey: null,
          isCorrect: true,
          reinforcementKey: null,
          scoreDelta: 10,
          submittedAnswer: "hello",
        },
        listenEntry
      )
    ).toBe("proud");
    expect(
      resolveLessonMascotLearningState(
        "feedback",
        {
          attempt: 1,
          exerciseId: "exercise-2",
          hintKey: null,
          isCorrect: false,
          reinforcementKey: null,
          scoreDelta: 0,
          submittedAnswer: "helo",
        },
        speakEntry
      )
    ).toBe("confused");
    expect(resolveLessonMascotLearningState("completed", null, listenEntry)).toBe("celebration");
  });
});
