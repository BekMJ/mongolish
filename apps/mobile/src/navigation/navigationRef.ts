import {
  createNavigationContainerRef,
  type InitialState,
} from "@react-navigation/native";
import type { RootStackParamList } from "./RootNavigator";

export const navigationRef = createNavigationContainerRef<RootStackParamList>();

export type RootNavigationTarget =
  | { route: "home" }
  | { route: "auth" }
  | { route: "signUp" }
  | { route: "onboarding" }
  | { route: "curriculum" }
  | { route: "lessonObjective"; lessonId: string }
  | { route: "lessonSession"; lessonId: string };

export const buildRootNavigationState = (
  target: RootNavigationTarget
): InitialState => {
  switch (target.route) {
    case "home":
    case "auth":
    case "signUp":
    case "onboarding":
    case "curriculum":
      return {
        index: 0,
        routes: [{ name: target.route }],
      };
    case "lessonObjective":
      return {
        index: 0,
        routes: [
          {
            name: "curriculum",
            state: {
              index: 1,
              routes: [
                {
                  name: "CoursePath",
                },
                {
                  name: "LessonObjective",
                  params: {
                    lessonId: target.lessonId,
                  },
                },
              ],
            },
          },
        ],
      };
    case "lessonSession":
      return {
        index: 0,
        routes: [
          {
            name: "curriculum",
            state: {
              index: 2,
              routes: [
                {
                  name: "CoursePath",
                },
                {
                  name: "LessonObjective",
                  params: {
                    lessonId: target.lessonId,
                  },
                },
                {
                  name: "LessonSession",
                  params: {
                    lessonId: target.lessonId,
                  },
                },
              ],
            },
          },
        ],
      };
  }
};
