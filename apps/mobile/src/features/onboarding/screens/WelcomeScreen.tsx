import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { StyleSheet, Text } from "react-native";
import { useTranslation } from "react-i18next";
import { PHASE_ONE_GLOSSARY_KEYS } from "../../../i18n/glossary";
import { AppButton } from "../../../ui/components/AppButton";
import { AppScreenShell } from "../../../ui/components/AppScreenShell";
import { SectionHeading } from "../../../ui/components/SectionHeading";
import { SurfaceCard } from "../../../ui/components/SurfaceCard";
import { MascotCoachCard } from "../../../ui/mascot";
import { useAppTheme } from "../../../ui/theme/ThemeProvider";
import { OnboardingStackParamList } from "../navigation/OnboardingStack";

type Props = NativeStackScreenProps<OnboardingStackParamList, "Welcome">;

export function WelcomeScreen({ navigation }: Props) {
  const { t } = useTranslation(["onboarding", "common"]);
  const theme = useAppTheme();
  const styles = createStyles(theme);

  return (
    <AppScreenShell contentContainerStyle={styles.content} variant="centered">
      <SurfaceCard depth="floating" style={styles.heroCard} variant="emphasis">
        <SectionHeading
          description={t("welcome.subtitle", { ns: "onboarding" })}
          style={styles.heading}
          title={t("welcome.title", { ns: "onboarding" })}
          tone="inverse"
        />
        <Text style={styles.context}>
          {t("welcome.context", {
            ns: "onboarding",
            lessonTerm: t(PHASE_ONE_GLOSSARY_KEYS.lesson, { ns: "common" }),
            unitTerm: t(PHASE_ONE_GLOSSARY_KEYS.unit, { ns: "common" }),
            streakTerm: t(PHASE_ONE_GLOSSARY_KEYS.streak, { ns: "common" }),
            goalTerm: t(PHASE_ONE_GLOSSARY_KEYS.goal, { ns: "common" }),
          })}
        </Text>
        <MascotCoachCard
          body={t("welcome.coachBody", { ns: "onboarding" })}
          eyebrow={t("welcome.coachEyebrow", { ns: "onboarding" })}
          intensity="medium"
          role="guide"
          surface="onboarding"
          testID="welcome-coach-card"
          title={t("welcome.coachTitle", { ns: "onboarding" })}
        />
        <AppButton
          label={t("welcome.primaryCta", { ns: "onboarding" })}
          onPress={() => navigation.navigate("LanguageDirection")}
          testID="welcome-language-cta"
        />
      </SurfaceCard>
    </AppScreenShell>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  StyleSheet.create({
    content: {
      width: "100%",
    },
    heroCard: {
      gap: theme.spacing.lg,
    },
    heading: {
      gap: theme.spacing.xs,
    },
    context: {
      color: theme.colors.surface.accentSoft,
      ...theme.typography.body,
    },
  });
