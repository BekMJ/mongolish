import { createNativeStackNavigator, NativeStackNavigationOptions } from "@react-navigation/native-stack";
import { useTranslation } from "react-i18next";
import { useMotionPreferences } from "../../../ui/motion/useMotionPreferences";
import { AppBackButton } from "../../../ui/navigation/AppBackButton";
import { buildAppStackScreenOptions } from "../../../ui/navigation/AppStackHeader";
import { useAppTheme } from "../../../ui/theme/ThemeProvider";
import { LessonSessionScreen } from "../../lesson/screens/LessonSessionScreen";
import { CoursePathScreen } from "../screens/CoursePathScreen";
import { LessonObjectiveScreen } from "../screens/LessonObjectiveScreen";

export type CurriculumStackParamList = {
  CoursePath: undefined;
  LessonObjective: {
    lessonId: string;
  };
  LessonSession: {
    lessonId: string;
  };
};

const Stack = createNativeStackNavigator<CurriculumStackParamList>();

type CoursePathScreenOptionsInput = {
  canExitToHome: boolean;
  onExitToHome: () => void;
  title: string;
};

export const buildCoursePathScreenOptions = ({
  canExitToHome,
  onExitToHome,
  title,
}: CoursePathScreenOptionsInput): NativeStackNavigationOptions => ({
  title,
  headerLeft: () =>
    canExitToHome ? (
      <AppBackButton canGoBack onPress={onExitToHome} testID="course-path-back-home" />
    ) : null,
});

export function CurriculumStack() {
  const { t } = useTranslation("curriculum");
  const theme = useAppTheme();
  const motion = useMotionPreferences();

  return (
    <Stack.Navigator initialRouteName="CoursePath" screenOptions={buildAppStackScreenOptions(theme, motion)}>
      <Stack.Screen
        component={CoursePathScreen}
        name="CoursePath"
        options={({ navigation }) =>
          buildCoursePathScreenOptions({
            canExitToHome: navigation.getParent()?.canGoBack() ?? false,
            onExitToHome: () => navigation.getParent()?.goBack(),
            title: t("coursePath.navTitle"),
          })
        }
      />
      <Stack.Screen
        component={LessonObjectiveScreen}
        name="LessonObjective"
        options={{ title: t("lessonObjective.navTitle") }}
      />
      <Stack.Screen
        component={LessonSessionScreen}
        name="LessonSession"
        options={{ title: t("lessonSession.navTitle", { ns: "lesson" }) }}
      />
    </Stack.Navigator>
  );
}
