import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useTranslation } from "react-i18next";
import { useMotionPreferences } from "../../../ui/motion/useMotionPreferences";
import { buildAppStackScreenOptions } from "../../../ui/navigation/AppStackHeader";
import { useAppTheme } from "../../../ui/theme/ThemeProvider";
import { useSession } from "../../session/providers/SessionProvider";
import { OnboardingCompleteScreen } from "../screens/OnboardingCompleteScreen";
import { AccountAccessScreen } from "../screens/AccountAccessScreen";
import { LanguageDirectionScreen } from "../screens/LanguageDirectionScreen";
import { PlacementProfileScreen } from "../screens/PlacementProfileScreen";
import { PlacementQuizScreen } from "../screens/PlacementQuizScreen";
import { PurposeSelectionScreen } from "../screens/PurposeSelectionScreen";
import { WelcomeScreen } from "../screens/WelcomeScreen";

export type OnboardingStackParamList = {
  Welcome: undefined;
  LanguageDirection: undefined;
  AccountAccess: undefined;
  PurposeSelection: undefined;
  PlacementProfile: undefined;
  PlacementQuiz: undefined;
  Complete: undefined;
};

const Stack = createNativeStackNavigator<OnboardingStackParamList>();

export function OnboardingStack() {
  const { t } = useTranslation("onboarding");
  const theme = useAppTheme();
  const motion = useMotionPreferences();
  const { state } = useSession();
  const initialRouteName = state.status === "authenticated" ? "LanguageDirection" : "Welcome";

  return (
    <Stack.Navigator initialRouteName={initialRouteName} screenOptions={buildAppStackScreenOptions(theme, motion)}>
      <Stack.Screen
        component={WelcomeScreen}
        name="Welcome"
        options={{ title: t("welcome.navTitle") }}
      />
      <Stack.Screen
        component={LanguageDirectionScreen}
        name="LanguageDirection"
        options={{ title: t("direction.navTitle") }}
      />
      <Stack.Screen
        component={AccountAccessScreen}
        name="AccountAccess"
        options={{ title: t("accountAccess.navTitle") }}
      />
      <Stack.Screen
        component={PurposeSelectionScreen}
        name="PurposeSelection"
        options={{ title: t("purpose.navTitle") }}
      />
      <Stack.Screen
        component={PlacementProfileScreen}
        name="PlacementProfile"
        options={{ title: t("assessment.navTitle") }}
      />
      <Stack.Screen
        component={PlacementQuizScreen}
        name="PlacementQuiz"
        options={{ title: t("placementQuiz.navTitle") }}
      />
      <Stack.Screen
        component={OnboardingCompleteScreen}
        name="Complete"
        options={{ headerLeft: () => null, gestureEnabled: false, title: t("complete.navTitle") }}
      />
    </Stack.Navigator>
  );
}
