import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { AppButton } from "../../../ui/components/AppButton";
import { AppScreenShell } from "../../../ui/components/AppScreenShell";
import { SectionHeading } from "../../../ui/components/SectionHeading";
import { SurfaceCard } from "../../../ui/components/SurfaceCard";
import { MascotCoachCard } from "../../../ui/mascot";
import { useAppTheme } from "../../../ui/theme/ThemeProvider";
import { readPersistedLearningDirection } from "../../curriculum/state/learningDirectionStore";
import type { LearningDirectionId } from "../../curriculum/types/learningDirection";
import {
  getAdaptivePlacementQuizQuestions,
  scoreAdaptivePlacementQuestions,
} from "../placement/placementQuestionBank";
import {
  persistOnboardingPlacement,
  readPersistedOnboardingPlacement,
} from "../state/onboardingPlacementStore";
import { OnboardingStackParamList } from "../navigation/OnboardingStack";

type Props = NativeStackScreenProps<OnboardingStackParamList, "PlacementQuiz">;

export function PlacementQuizScreen({ navigation }: Props) {
  const { t } = useTranslation("onboarding");
  const theme = useAppTheme();
  const styles = createStyles(theme);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [placementContext, setPlacementContext] = useState<{
    exposure: Parameters<typeof persistOnboardingPlacement>[0]["exposure"];
    selfAssessment: Parameters<typeof persistOnboardingPlacement>[0]["selfAssessment"];
  } | null>(null);
  const [learningDirectionId, setLearningDirectionId] = useState<LearningDirectionId>("mn_to_en");

  useEffect(() => {
    let isActive = true;

    void Promise.all([readPersistedOnboardingPlacement(), readPersistedLearningDirection()])
      .then(([payload, directionId]) => {
        if (!isActive) {
          return;
        }

        setLearningDirectionId(directionId);

        if (!payload) {
          setLoadError(t("placementQuiz.missingProfile"));
          return;
        }

        if (!payload.quiz_required) {
          navigation.replace("Complete");
          return;
        }

        setPlacementContext({
          exposure: payload.exposure,
          selfAssessment: payload.self_assessment,
        });
      })
      .catch(() => {
        if (isActive) {
          setLoadError(t("placementQuiz.missingProfile"));
        }
      });

    return () => {
      isActive = false;
    };
  }, [navigation, t]);

  const questions = useMemo(
    () =>
      placementContext
        ? getAdaptivePlacementQuizQuestions({
            learningDirectionId,
            selfAssessment: placementContext.selfAssessment,
          })
        : [],
    [learningDirectionId, placementContext]
  );

  const isComplete = useMemo(() => {
    return questions.every((question) => typeof answers[question.id] === "string");
  }, [answers, questions]);

  const handleSubmit = async () => {
    if (!placementContext || !isComplete || isSaving) {
      return;
    }

    setIsSaving(true);
    setLoadError(null);

    try {
      const adaptiveResult = scoreAdaptivePlacementQuestions(questions, answers);

      await persistOnboardingPlacement({
        exposure: placementContext.exposure,
        selfAssessment: placementContext.selfAssessment,
        quizRequired: true,
        quizScore: adaptiveResult.quizScore,
        skillBands: adaptiveResult.skillBands,
        confidence: adaptiveResult.confidence,
        answeredQuestionIds: adaptiveResult.answeredQuestionIds,
      });

      navigation.replace("Complete");
    } catch (_error) {
      setLoadError(t("placementQuiz.persistError"));
    } finally {
      setIsSaving(false);
    }
  };

  if (loadError && !placementContext) {
    return (
      <AppScreenShell backdropVariant="lesson" scroll={false} variant="centered">
        <SurfaceCard depth="floating" variant="accent">
          <Text style={styles.errorText} testID="placement-quiz-error">
            {loadError}
          </Text>
        </SurfaceCard>
      </AppScreenShell>
    );
  }

  return (
    <AppScreenShell contentContainerStyle={styles.content} testID="placement-quiz-screen" variant="dense">
      <SurfaceCard depth="floating" style={styles.headerCard} variant="accent">
        <SectionHeading
          description={t("placementQuiz.subtitle")}
          style={styles.headerHeading}
          title={t("placementQuiz.title")}
        />
      </SurfaceCard>
      <MascotCoachCard
        body={t("placementQuiz.coachBody")}
        eyebrow={t("placementQuiz.coachEyebrow")}
        intensity="medium"
        role="guide"
        surface="onboarding"
        testID="placement-quiz-coach-card"
        title={t("placementQuiz.coachTitle")}
      />
      <SurfaceCard depth="floating" style={styles.quizCard}>
        {questions.map((question, questionIndex) => (
          <View key={question.id} style={styles.questionBlock}>
            <Text style={styles.questionLabel}>
              {t("placementQuiz.questionLabel", {
                current: questionIndex + 1,
                total: questions.length,
              })}
            </Text>
            <Text style={styles.questionPrompt}>{question.prompt}</Text>
            <View style={styles.choiceList}>
              {question.choices.map((choice) => {
                const isSelected = answers[question.id] === choice.id;

                return (
                  <Pressable
                    accessibilityRole="radio"
                    accessibilityState={{ selected: isSelected, disabled: isSaving }}
                    disabled={isSaving}
                    key={choice.id}
                    onPress={() =>
                      setAnswers((current) => ({
                        ...current,
                        [question.id]: choice.id,
                      }))
                    }
                    style={({ pressed }) => [
                      styles.choiceCard,
                      isSelected && styles.choiceCardSelected,
                      pressed && !isSaving && styles.choiceCardPressed,
                    ]}
                    testID={`placement-quiz-choice-${question.id}-${choice.id}`}
                  >
                    <Text style={styles.choiceLabel}>{choice.label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ))}

        {loadError ? <Text style={styles.errorText}>{loadError}</Text> : null}

        <AppButton
          disabled={!isComplete || isSaving}
          label={t("placementQuiz.continueCta")}
          onPress={handleSubmit}
          testID="placement-quiz-submit"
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
    quizCard: {
      gap: theme.spacing.lg,
    },
    questionBlock: {
      gap: theme.spacing.sm,
    },
    questionLabel: {
      color: theme.colors.text.accent,
      ...theme.typography.eyebrow,
    },
    questionPrompt: {
      color: theme.colors.text.primary,
      ...theme.typography.bodyStrong,
    },
    choiceList: {
      gap: theme.spacing.sm,
    },
    choiceCard: {
      borderRadius: theme.radius.lg,
      borderWidth: 1,
      borderColor: theme.colors.border.subtle,
      backgroundColor: theme.colors.surface.primary,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
    },
    choiceCardSelected: {
      borderColor: theme.colors.border.emphasis,
      backgroundColor: theme.colors.surface.accentSoft,
      ...theme.shadows.card,
    },
    choiceCardPressed: {
      borderColor: theme.colors.border.strong,
      backgroundColor: theme.colors.background.canvas,
      transform: [{ translateY: 1 }],
      ...theme.shadows.pressed,
    },
    choiceLabel: {
      color: theme.colors.text.primary,
      ...theme.typography.bodyStrong,
    },
    errorText: {
      color: theme.colors.status.danger,
      ...theme.typography.caption,
    },
  });
