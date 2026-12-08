import { NavigationContainer, NavigatorScreenParams } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { DevAutomationBridge } from "../dev/automation/DevAutomationBridge";
import { AccountSettingsScreen } from "../features/account/screens/AccountSettingsScreen";
import { PrivacyPolicyScreen } from "../features/account/screens/PrivacyPolicyScreen";
import { SignInScreen } from "../features/auth/screens/SignInScreen";
import { SignUpScreen } from "../features/auth/screens/SignUpScreen";
import { readPersistedLearningDirection } from "../features/curriculum/state/learningDirectionStore";
import { getInterfaceLanguageForDirection } from "../features/curriculum/types/learningDirection";
import { CurriculumStack } from "../features/curriculum/navigation/CurriculumStack";
import { HomeScreen } from "../features/home/screens/HomeScreen";
import { OnboardingStack } from "../features/onboarding/navigation/OnboardingStack";
import { SessionProvider, useSession } from "../features/session/providers/SessionProvider";
import { useMotionPreferences } from "../ui/motion/useMotionPreferences";
import { useAppTheme } from "../ui/theme/ThemeProvider";
import { buildAppStackScreenOptions } from "../ui/navigation/AppStackHeader";
import { buildNavigationTheme } from "../ui/theme/navigationTheme";
import { navigationRef } from "./navigationRef";

export type RootStackParamList = {
  loading: undefined;
  onboarding: NavigatorScreenParams<import("../features/onboarding/navigation/OnboardingStack").OnboardingStackParamList> | undefined;
  auth: undefined;
  signUp: undefined;
  home: undefined;
  account: undefined;
  privacyPolicy: undefined;
  curriculum: NavigatorScreenParams<import("../features/curriculum/navigation/CurriculumStack").CurriculumStackParamList> | undefined;
};

const RootStack = createNativeStackNavigator<RootStackParamList>();

type ScreenContentProps = {
  routeKey: "loading" | "onboarding" | "auth" | "home";
};

function ScreenContent({ routeKey }: ScreenContentProps) {
  const { t } = useTranslation();
  const theme = useAppTheme();
  const styles = createStyles(theme);

  return (
    <View style={styles.screen}>
      <View style={styles.panel} testID={`shell-panel-${routeKey}`}>
        <View style={styles.panelAccent} />
        <Text style={styles.title}>{t(`shell.routes.${routeKey}`)}</Text>
        <Text style={styles.body}>{t(`shell.content.${routeKey}`)}</Text>
      </View>
    </View>
  );
}

function LoadingScreen() {
  return <ScreenContent routeKey="loading" />;
}

function LoadingGateScreen() {
  return <ScreenContent routeKey="loading" />;
}

function RootStackShell() {
  const { route } = useSession();
  const { i18n, t } = useTranslation();
  const theme = useAppTheme();
  const motion = useMotionPreferences();
  const navigationTheme = buildNavigationTheme(theme);
  const styles = createStyles(theme);

  useEffect(() => {
    if (route === "loading") {
      return;
    }

    let isActive = true;

    void readPersistedLearningDirection()
      .then((directionId) => {
        if (!isActive) {
          return;
        }

        void i18n.changeLanguage(getInterfaceLanguageForDirection(directionId));
      })
      .catch(() => undefined);

    return () => {
      isActive = false;
    };
  }, [i18n, route]);

  if (route === "loading") {
    return <LoadingGateScreen />;
  }

  return (
    <NavigationContainer ref={navigationRef} theme={navigationTheme}>
      <RootStack.Navigator
        initialRouteName={route}
        screenOptions={buildAppStackScreenOptions(theme, motion)}
      >
        <RootStack.Screen
          component={OnboardingStack}
          name="onboarding"
          options={{ headerShown: false, title: t("shell.routes.onboarding") }}
        />
        <RootStack.Screen
          component={SignInScreen}
          name="auth"
          options={{ title: t("signIn.title", { ns: "auth" }) }}
        />
        <RootStack.Screen
          component={SignUpScreen}
          name="signUp"
          options={{ title: t("signUp.title", { ns: "auth" }) }}
        />
        <RootStack.Screen
          component={HomeScreen}
          name="home"
          options={{ title: t("shell.routes.home") }}
        />
        <RootStack.Screen
          component={AccountSettingsScreen}
          name="account"
          options={{ title: t("shell.routes.account") }}
        />
        <RootStack.Screen
          component={PrivacyPolicyScreen}
          name="privacyPolicy"
          options={{ title: t("shell.routes.privacyPolicy") }}
        />
        <RootStack.Screen
          component={CurriculumStack}
          name="curriculum"
          options={{ headerShown: false, title: t("coursePath.navTitle", { ns: "curriculum" }) }}
        />
        <RootStack.Screen
          component={LoadingScreen}
          name="loading"
          options={{ title: t("shell.routes.loading") }}
        />
      </RootStack.Navigator>
      {__DEV__ ? <DevAutomationBridge /> : null}
    </NavigationContainer>
  );
}

export function RootNavigator() {
  return (
    <SessionProvider>
      <RootStackShell />
    </SessionProvider>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: theme.spacing.xl,
      backgroundColor: theme.colors.background.app,
    },
    panel: {
      width: "100%",
      maxWidth: theme.layout.contentMaxWidth,
      borderRadius: theme.radius.xl,
      borderWidth: 1,
      borderColor: theme.colors.border.subtle,
      backgroundColor: theme.colors.surface.primary,
      paddingHorizontal: theme.spacing.xxl,
      paddingVertical: theme.spacing.xxl,
      alignItems: "center",
      ...theme.shadows.floating,
    },
    panelAccent: {
      width: 56,
      height: 6,
      borderRadius: theme.radius.pill,
      marginBottom: theme.spacing.lg,
      backgroundColor: theme.colors.action.primary,
    },
    title: {
      textAlign: "center",
      marginBottom: theme.spacing.sm,
      color: theme.colors.text.accent,
      ...theme.typography.title,
    },
    body: {
      textAlign: "center",
      color: theme.colors.text.secondary,
      ...theme.typography.body,
    },
  });
