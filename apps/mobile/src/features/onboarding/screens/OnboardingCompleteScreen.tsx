import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useEffect, useState } from "react";
import { StyleSheet, Text } from "react-native";
import { useTranslation } from "react-i18next";
import { PHASE_ONE_GLOSSARY_KEYS } from "../../../i18n/glossary";
import { AppButton } from "../../../ui/components/AppButton";
import { AppScreenShell } from "../../../ui/components/AppScreenShell";
import { SectionHeading } from "../../../ui/components/SectionHeading";
import { SurfaceCard } from "../../../ui/components/SurfaceCard";
import { MascotCoachCard } from "../../../ui/mascot";
import { useAppTheme } from "../../../ui/theme/ThemeProvider";
import {
  getLearningStageDefinition,
} from "../../curriculum/config/learningProgression";
import { readPersistedLearningDirection } from "../../curriculum/state/learningDirectionStore";
import { getLearningDirection, type LearningDirectionId } from "../../curriculum/types/learningDirection";
import { useSession } from "../../session/providers/SessionProvider";
import { OnboardingStackParamList } from "../navigation/OnboardingStack";
import { readPersistedOnboardingIntent } from "../state/onboardingIntentStore";
import { readPersistedOnboardingPlacement } from "../state/onboardingPlacementStore";
import { OnboardingIntentPayload } from "../types/onboardingIntent";
import { OnboardingPlacementPayload } from "../types/onboardingPlacement";

type Props = NativeStackScreenProps<OnboardingStackParamList, "Complete">;

export function OnboardingCompleteScreen({ navigation }: Props) {
  const { t } = useTranslation(["onboarding", "common", "curriculum"]);
  const theme = useAppTheme();
  const styles = createStyles(theme);
  const { completeOnboarding } = useSession();
  const [intentPayload, setIntentPayload] = useState<OnboardingIntentPayload | null>(null);
  const [placementPayload, setPlacementPayload] = useState<OnboardingPlacementPayload | null>(null);
  const [learningDirectionId, setLearningDirectionId] = useState<LearningDirectionId>("mn_to_en");
  const [isContinuing, setIsContinuing] = useState(false);
  const [continueError, setContinueError] = useState<string | null>(null);

  useEffect(() => {
    let isActive = true;

    Promise.all([
      readPersistedOnboardingIntent(),
      readPersistedOnboardingPlacement(),
      readPersistedLearningDirection(),
    ])
      .then(([intent, placement, directionId]) => {
        if (isActive) {
          setIntentPayload(intent);
          setPlacementPayload(placement);
          setLearningDirectionId(directionId);
        }
      })
      .catch(() => {
        if (isActive) {
          setIntentPayload(null);
          setPlacementPayload(null);
          setLearningDirectionId("mn_to_en");
        }
      });

    return () => {
      isActive = false;
    };
  }, []);

  const handlePrimaryAction = async () => {
    if (isContinuing) {
      return;
    }

    setContinueError(null);
    setIsContinuing(true);

    try {
      await completeOnboarding();

      const parentNavigation = navigation.getParent();

      if (parentNavigation) {
        parentNavigation.reset({
          index: 0,
          routes: [{ name: "home" as never }],
        });
        return;
      }

      navigation.popToTop();
    } catch (_error) {
      setContinueError(t("complete.guestPersistError", { ns: "onboarding" }));
    } finally {
      setIsContinuing(false);
    }
  };

  const summaryText = (() => {
    if (!intentPayload) {
      return t("complete.fallbackSummary", { ns: "onboarding" });
    }

    if (intentPayload.intent_skipped) {
      return t("complete.skippedSummary", { ns: "onboarding" });
    }

    return t("complete.selectedSummary", {
      ns: "onboarding",
      count: intentPayload.selected_intents.length,
    });
  })();

  const placementStage = placementPayload
    ? getLearningStageDefinition(placementPayload.recommended_stage)
    : null;
  const learningDirection = getLearningDirection(learningDirectionId);
  const placementHoursLabel =
    placementStage === null
      ? null
      : placementStage.targetHoursMax === null
        ? t("complete.placementHoursOpen", {
            ns: "onboarding",
            min: placementStage.targetHoursMin,
          })
        : t("complete.placementHoursRange", {
            ns: "onboarding",
            min: placementStage.targetHoursMin,
            max: placementStage.targetHoursMax,
          });

  return (
    <AppScreenShell contentContainerStyle={styles.content} testID="onboarding-complete-screen" variant="dense">
      <SurfaceCard depth="floating" style={styles.heroCard} variant="emphasis">
        <SectionHeading
          description={t("complete.subtitle", {
            ns: "onboarding",
            lessonTerm: t(PHASE_ONE_GLOSSARY_KEYS.lesson, { ns: "common" }),
            goalTerm: t(PHASE_ONE_GLOSSARY_KEYS.goal, { ns: "common" }),
          })}
          style={styles.heading}
          title={t("complete.title", { ns: "onboarding" })}
          tone="inverse"
        />
        <MascotCoachCard
          body={t("complete.coachBody", { ns: "onboarding" })}
          eyebrow={t("complete.coachEyebrow", { ns: "onboarding" })}
          intensity="medium"
          role="guide"
          surface="onboarding"
          testID="complete-coach-card"
          title={t("complete.coachTitle", { ns: "onboarding" })}
        />
        <SurfaceCard depth="flat" style={styles.summaryCard} variant="accent">
          <Text style={styles.supportText}>{summaryText}</Text>
        </SurfaceCard>
        <SurfaceCard depth="flat" style={styles.summaryCard} testID="complete-direction-summary" variant="secondary">
          <Text style={styles.summaryEyebrow}>{t("direction.navTitle", { ns: "onboarding" })}</Text>
          <Text style={styles.supportTitle}>{t(learningDirection.titleKey, { ns: "onboarding" })}</Text>
          <Text style={styles.supportText}>{t(learningDirection.descriptionKey, { ns: "onboarding" })}</Text>
        </SurfaceCard>
        {placementStage ? (
          <SurfaceCard depth="flat" style={styles.summaryCard} testID="complete-placement-summary" variant="secondary">
            <Text style={styles.summaryEyebrow}>{t("complete.placementLabel", { ns: "onboarding" })}</Text>
            <Text style={styles.supportTitle}>
              {t(placementStage.titleKey, { ns: "curriculum" })}
            </Text>
            <Text style={styles.supportText}>
              {t(placementStage.summaryKey, { ns: "curriculum" })}
            </Text>
            {placementHoursLabel ? <Text style={styles.metaText}>{placementHoursLabel}</Text> : null}
            <Text style={styles.metaText}>
              {t(
                placementPayload?.placement_source === "self_assessment_plus_quiz"
                  ? "complete.placementFromQuiz"
                  : "complete.placementFromSelfAssessment",
                { ns: "onboarding" }
              )}
            </Text>
          </SurfaceCard>
        ) : null}
        {continueError ? <Text style={styles.errorText}>{continueError}</Text> : null}
        <AppButton
          disabled={isContinuing}
          label={t("complete.primaryCta", { ns: "onboarding" })}
          onPress={handlePrimaryAction}
          testID="complete-primary-cta"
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
    summaryCard: {
      backgroundColor: theme.colors.surface.accentSoft,
      gap: 0,
    },
    supportText: {
      color: theme.colors.text.primary,
      ...theme.typography.body,
    },
    summaryEyebrow: {
      color: theme.colors.text.accent,
      ...theme.typography.eyebrow,
    },
    supportTitle: {
      color: theme.colors.text.primary,
      ...theme.typography.bodyStrong,
    },
    metaText: {
      color: theme.colors.text.tertiary,
      ...theme.typography.caption,
    },
    errorText: {
      color: theme.colors.status.danger,
      ...theme.typography.caption,
    },
  });
