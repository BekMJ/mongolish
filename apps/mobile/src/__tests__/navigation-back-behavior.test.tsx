import React from "react";
import renderer, { act } from "react-test-renderer";
import { buildCoursePathScreenOptions } from "../features/curriculum/navigation/CurriculumStack";
import { buildRootNavigationState } from "../navigation/navigationRef";
import { ThemeProvider } from "../ui/theme/ThemeProvider";

describe("Phase 13 navigation back behavior", () => {
  it("exposes a Home return affordance on course path only when the parent stack can go back", () => {
    const onExitToHome = jest.fn();
    const withExit = buildCoursePathScreenOptions({
      canExitToHome: true,
      onExitToHome,
      title: "Сургалтын зам",
    });
    const withoutExit = buildCoursePathScreenOptions({
      canExitToHome: false,
      onExitToHome,
      title: "Сургалтын зам",
    });
    let withExitTree!: renderer.ReactTestRenderer;
    let withoutExitTree!: renderer.ReactTestRenderer;

    act(() => {
      withExitTree = renderer.create(
        <ThemeProvider>
          {withExit.headerLeft?.({} as never) ?? null}
        </ThemeProvider>
      );
      withoutExitTree = renderer.create(
        <ThemeProvider>
          {withoutExit.headerLeft?.({} as never) ?? null}
        </ThemeProvider>
      );
    });

    const backButton = withExitTree.root.findByProps({ testID: "course-path-back-home" });
    act(() => {
      backButton.props.onPress();
    });

    expect(onExitToHome).toHaveBeenCalledTimes(1);
    expect(withoutExitTree.root.findAllByProps({ testID: "course-path-back-home" })).toHaveLength(0);

    act(() => {
      withExitTree.unmount();
      withoutExitTree.unmount();
    });
  });

  it("builds parent history for direct lesson objective and session targets", () => {
    const objectiveState = buildRootNavigationState({
      route: "lessonObjective",
      lessonId: "lesson-greetings-hello",
    });
    const sessionState = buildRootNavigationState({
      route: "lessonSession",
      lessonId: "lesson-greetings-hello",
    });

    expect(objectiveState.routes[0]).toMatchObject({
      name: "curriculum",
      state: {
        index: 1,
        routes: [
          { name: "CoursePath" },
          {
            name: "LessonObjective",
            params: {
              lessonId: "lesson-greetings-hello",
            },
          },
        ],
      },
    });
    expect(sessionState.routes[0]).toMatchObject({
      name: "curriculum",
      state: {
        index: 2,
        routes: [
          { name: "CoursePath" },
          {
            name: "LessonObjective",
            params: {
              lessonId: "lesson-greetings-hello",
            },
          },
          {
            name: "LessonSession",
            params: {
              lessonId: "lesson-greetings-hello",
            },
          },
        ],
      },
    });
  });
});
