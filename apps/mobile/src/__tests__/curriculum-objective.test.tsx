import React from "react";
import renderer, { act } from "react-test-renderer";
import { LessonObjectiveScreen } from "../features/curriculum/screens/LessonObjectiveScreen";
import { i18n, initializeI18n } from "../i18n";
import { renderWithTheme } from "./renderWithTheme";

jest.mock("expo-linear-gradient", () => {
  const React = require("react");
  const { View } = require("react-native");

  return {
    LinearGradient: ({ children, ...props }: any) => <View {...props}>{children}</View>,
  };
});

const createProps = (lessonId: string) => {
  return {
    navigation: {},
    route: {
      key: "LessonObjective-test-key",
      name: "LessonObjective",
      params: { lessonId },
    },
  } as any;
};

describe("CURR-02 objective-first lesson entry", () => {
  beforeAll(async () => {
    await initializeI18n();
    await i18n.changeLanguage("mn");
  });

  it("renders lesson objective copy in Mongolian before start", () => {
    const props = createProps("lesson-greetings-hello");
    let tree: renderer.ReactTestRenderer;

    act(() => {
      tree = renderWithTheme(<LessonObjectiveScreen {...props} />);
    });
    const objectiveText = tree!.root.findByProps({ testID: "lesson-objective-body" });
    expect(tree!.root.findByProps({ testID: "lesson-objective-screen" })).toBeDefined();

    expect(objectiveText.props.children).toBe(
      i18n.t("curriculum.objectives.greetingsHello", { ns: "curriculum" })
    );

    act(() => {
      tree!.unmount();
    });
  });

  it("resolves English to Mongolian lesson objectives by lesson id", () => {
    const props = createProps("lesson-mn-greetings-hello");
    let tree: renderer.ReactTestRenderer;

    act(() => {
      tree = renderWithTheme(<LessonObjectiveScreen {...props} />);
    });

    const objectiveText = tree!.root.findByProps({ testID: "lesson-objective-body" });
    expect(objectiveText.props.children).toBe(
      i18n.t("curriculum.objectives.mnGreetingsHello", { ns: "curriculum" })
    );

    act(() => {
      tree!.unmount();
    });
  });


  it("shows explicit start acknowledgement only after the user taps start", () => {
    const props = createProps("lesson-greetings-hello");
    let tree: renderer.ReactTestRenderer;

    act(() => {
      tree = renderWithTheme(<LessonObjectiveScreen {...props} />);
    });
    const startButton = tree!.root.findByProps({ testID: "lesson-objective-start" });

    expect(tree!.root.findAllByProps({ testID: "lesson-objective-started-note" })).toHaveLength(0);

    act(() => {
      startButton.props.onPress();
    });

    const startedNoteNodes = tree!.root.findAllByProps({ testID: "lesson-objective-started-note" });
    expect(startedNoteNodes.length).toBeGreaterThan(0);
    expect(startedNoteNodes[0]?.props.children).toBe(
      i18n.t("lessonObjective.startedNotice", { ns: "curriculum" })
    );

    act(() => {
      tree!.unmount();
    });
  });

  it("handles unknown lessons safely", () => {
    const props = createProps("missing-lesson");
    let tree: renderer.ReactTestRenderer;

    act(() => {
      tree = renderWithTheme(<LessonObjectiveScreen {...props} />);
    });
    const errorText = tree!.root.findByProps({ testID: "lesson-objective-missing" });

    expect(errorText.props.children).toBe(i18n.t("lessonObjective.missingLesson", { ns: "curriculum" }));

    act(() => {
      tree!.unmount();
    });
  });
});
