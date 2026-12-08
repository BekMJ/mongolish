import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { AppButton } from "../../../ui/components/AppButton";
import { AppScreenShell } from "../../../ui/components/AppScreenShell";
import { SectionHeading } from "../../../ui/components/SectionHeading";
import { SurfaceCard } from "../../../ui/components/SurfaceCard";
import { MascotCoachCard } from "../../../ui/mascot";
import { useAppTheme } from "../../../ui/theme/ThemeProvider";
import { shouldRequirePlacementQuiz } from "../placement/placementRecommendation";
import { persistOnboardingPlacement } from "../state/onboardingPlacementStore";
import {
  ENGLISH_EXPOSURE_VALUES,
  ENGLISH_SELF_ASSESSMENT_VALUES,
  EnglishExposureValue,
  EnglishSelfAssessmentValue,
} from "../types/onboardingPlacement";
import { OnboardingStackParamList } from "../navigation/OnboardingStack";

type Props = NativeStackScreenProps<OnboardingStackParamList, "PlacementProfile">;

export function PlacementProfileScreen({ navigation }: Props) {
  const { t } = useTranslation("onboarding");
  const theme = useAppTheme();
  const styles = createStyles(theme);
  const [exposure, setExposure] = useState<EnglishExposureValue | null>(null);
  const [selfAssessment, setSelfAssessment] = useState<EnglishSelfAssessmentValue | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const quizRequired = useMemo(() => {
    if (!exposure || !selfAssessment) {
      return false;
    }

    return shouldRequirePlacementQuiz(exposure, selfAssessment);
  }, [exposure, selfAssessment]);

  const canContinue = exposure !== null && selfAssessment !== null && !isSaving;

  const handleContinue = async () => {
    if (!exposure || !selfAssessment || isSaving) {
      return;
    }

    setSaveError(null);
    setIsSaving(true);

    try {
      await persistOnboardingPlacement({
        exposure,
        selfAssessment,
        quizRequired,
        quizScore: null,
      });

      navigation.navigate(quizRequired ? "PlacementQuiz" : "Complete");
    } catch (_error) {
      setSaveError(t("assessment.persistError"));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AppScreenShell contentContainerStyle={styles.content} testID="placement-profile-screen" variant="dense">
      <SurfaceCard depth="floating" style={styles.headerCard} variant="accent">
        <SectionHeading
          description={t("assessment.subtitle")}
          style={styles.headerHeading}
          title={t("assessment.title")}
        />
      </SurfaceCard>
      <MascotCoachCard
        body={t("assessment.coachBody")}
        eyebrow={t("assessment.coachEyebrow")}
        intensity="medium"
        role="guide"
        surface="onboarding"
        testID="placement-profile-coach-card"
        title={t("assessment.coachTitle")}
      />
      <SurfaceCard depth="floating" style={styles.contentCard}>
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>{t("assessment.exposureLabel")}</Text>
          {ENGLISH_EXPOSURE_VALUES.map((value) => {
            const isSelected = exposure === value;

            return (
              <Pressable
                accessibilityRole="radio"
                accessibilityState={{ selected: isSelected, disabled: isSaving }}
                disabled={isSaving}
                key={value}
                onPress={() => setExposure(value)}
                style={({ pressed }) => [
                  styles.optionCard,
                  isSelected && styles.optionCardSelected,
                  pressed && !isSaving && styles.optionCardPressed,
                  isSaving && styles.optionCardDisabled,
                ]}
                testID={`placement-exposure-${value}`}
              >
                <View style={styles.optionHeader}>
                  <Text style={styles.optionLabel}>{t(`assessment.exposure.${value}.label`)}</Text>
                  <View style={[styles.optionIndicator, isSelected && styles.optionIndicatorSelected]}>
                    {isSelected ? <View style={styles.optionIndicatorFill} /> : null}
                  </View>
                </View>
                <Text style={styles.optionDescription}>
                  {t(`assessment.exposure.${value}.description`)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>{t("assessment.selfAssessmentLabel")}</Text>
          {ENGLISH_SELF_ASSESSMENT_VALUES.map((value) => {
            const isSelected = selfAssessment === value;

            return (
              <Pressable
                accessibilityRole="radio"
                accessibilityState={{ selected: isSelected, disabled: isSaving }}
                disabled={isSaving}
                key={value}
                onPress={() => setSelfAssessment(value)}
                style={({ pressed }) => [
                  styles.optionCard,
                  isSelected && styles.optionCardSelected,
                  pressed && !isSaving && styles.optionCardPressed,
                  isSaving && styles.optionCardDisabled,
                ]}
                testID={`placement-self-${value}`}
              >
                <View style={styles.optionHeader}>
                  <Text style={styles.optionLabel}>
                    {t(`assessment.selfAssessment.${value}.label`)}
                  </Text>
                  <View style={[styles.optionIndicator, isSelected && styles.optionIndicatorSelected]}>
                    {isSelected ? <View style={styles.optionIndicatorFill} /> : null}
                  </View>
                </View>
                <Text style={styles.optionDescription}>
                  {t(`assessment.selfAssessment.${value}.description`)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {exposure && selfAssessment ? (
          <SurfaceCard
            depth="flat"
            style={styles.summaryCard}
            testID="placement-quiz-decision"
            variant="secondary"
          >
            <Text style={styles.summaryLabel}>{t("assessment.decisionLabel")}</Text>
            <Text style={styles.summaryCopy}>
              {t(quizRequired ? "assessment.quizRequiredHint" : "assessment.quizSkippedHint")}
            </Text>
          </SurfaceCard>
        ) : null}

        {saveError ? <Text style={styles.errorText}>{saveError}</Text> : null}

        <AppButton
          disabled={!canContinue}
          label={t("assessment.continueCta")}
          onPress={handleContinue}
          testID="placement-profile-continue"
        />
      </SurfaceCard>
    </AppScreenShell>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  StyleSheet.create({
    content: {
      gap: theme.spacing.lg,
    },
    headerCard: {
      gap: theme.spacing.md,
    },
    headerHeading: {
      gap: theme.spacing.xs,
    },
    contentCard: {
      gap: theme.spacing.lg,
    },
    section: {
      gap: theme.spacing.sm,
    },
    sectionLabel: {
      color: theme.colors.text.accent,
      ...theme.typography.eyebrow,
    },
    optionCard: {
      borderRadius: theme.radius.lg,
      borderWidth: 1,
      borderColor: theme.colors.border.subtle,
      backgroundColor: theme.colors.surface.primary,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
      gap: theme.spacing.xs,
    },
    optionCardSelected: {
      borderColor: theme.colors.border.emphasis,
      backgroundColor: theme.colors.surface.accentSoft,
      ...theme.shadows.card,
    },
    optionCardPressed: {
      borderColor: theme.colors.border.strong,
      backgroundColor: theme.colors.background.canvas,
      transform: [{ translateY: 1 }],
      ...theme.shadows.pressed,
    },
    optionCardDisabled: {
      opacity: 0.72,
    },
    optionHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: theme.spacing.md,
    },
    optionLabel: {
      flex: 1,
      color: theme.colors.text.primary,
      ...theme.typography.bodyStrong,
    },
    optionDescription: {
      color: theme.colors.text.secondary,
      ...theme.typography.body,
    },
    optionIndicator: {
      width: 22,
      height: 22,
      borderRadius: theme.radius.round,
      borderWidth: 1,
      borderColor: theme.colors.border.strong,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme.colors.background.canvas,
    },
    optionIndicatorSelected: {
      borderColor: theme.colors.action.primary,
    },
    optionIndicatorFill: {
      width: 10,
      height: 10,
      borderRadius: theme.radius.round,
      backgroundColor: theme.colors.action.primary,
    },
    summaryCard: {
      gap: theme.spacing.xs,
    },
    summaryLabel: {
      color: theme.colors.text.accent,
      ...theme.typography.eyebrow,
    },
    summaryCopy: {
      color: theme.colors.text.secondary,
      ...theme.typography.body,
    },
    errorText: {
      color: theme.colors.status.danger,
      ...theme.typography.caption,
    },
  });
