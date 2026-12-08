import { NativeStackNavigationProp, NativeStackScreenProps } from "@react-navigation/native-stack";
import { StyleSheet } from "react-native";
import { useTranslation } from "react-i18next";
import type { RootStackParamList } from "../../../navigation/RootNavigator";
import { AppButton } from "../../../ui/components/AppButton";
import { AppScreenShell } from "../../../ui/components/AppScreenShell";
import { SectionHeading } from "../../../ui/components/SectionHeading";
import { SurfaceCard } from "../../../ui/components/SurfaceCard";
import { MascotCoachCard } from "../../../ui/mascot";
import { useAppTheme } from "../../../ui/theme/ThemeProvider";
import { OnboardingStackParamList } from "../navigation/OnboardingStack";

type Props = NativeStackScreenProps<OnboardingStackParamList, "AccountAccess">;

export function AccountAccessScreen({ navigation }: Props) {
  const { t } = useTranslation("onboarding");
  const theme = useAppTheme();
  const styles = createStyles(theme);
  const rootNavigation = navigation.getParent<NativeStackNavigationProp<RootStackParamList>>();

  return (
    <AppScreenShell contentContainerStyle={styles.content} testID="account-access-screen" variant="centered">
      <MascotCoachCard
        body={t("accountAccess.coachBody")}
        eyebrow={t("accountAccess.coachEyebrow")}
        intensity="low"
        role="guide"
        surface="onboarding"
        testID="account-access-coach-card"
        title={t("accountAccess.coachTitle")}
      />
      <SurfaceCard depth="floating" style={styles.card}>
        <SectionHeading
          description={t("accountAccess.subtitle")}
          style={styles.heading}
          title={t("accountAccess.title")}
        />
        <AppButton
          label={t("accountAccess.signUpCta")}
          onPress={() => rootNavigation?.navigate("signUp")}
          testID="account-access-signup"
        />
        <AppButton
          label={t("accountAccess.signInCta")}
          onPress={() => rootNavigation?.navigate("auth")}
          testID="account-access-signin"
          variant="secondary"
        />
        <AppButton
          label={t("accountAccess.guestCta")}
          onPress={() => navigation.navigate("PurposeSelection")}
          testID="account-access-guest"
          variant="ghost"
        />
      </SurfaceCard>
    </AppScreenShell>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  StyleSheet.create({
    content: {
      width: "100%",
      gap: theme.spacing.lg,
    },
    card: {
      gap: theme.spacing.md,
    },
    heading: {
      gap: theme.spacing.xs,
    },
  });
