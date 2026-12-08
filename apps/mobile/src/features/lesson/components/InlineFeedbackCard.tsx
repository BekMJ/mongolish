import { Animated, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { AppButton } from "../../../ui/components/AppButton";
import { MascotReactionSurface } from "../../../ui/mascot/MascotReactionSurface";
import { useEntranceMotion } from "../../../ui/motion/useEntranceMotion";
import { useMotionPreset } from "../../../ui/motion/useMotionPreset";
import { useAppTheme } from "../../../ui/theme/ThemeProvider";
import { LessonStepFeedback } from "../runtime/lessonEngine";

type Props = {
  feedback: LessonStepFeedback;
  onRetry: () => void;
  onContinue: () => void;
};

export function InlineFeedbackCard({ feedback, onRetry, onContinue }: Props) {
  const { t } = useTranslation("lesson");
  const theme = useAppTheme();
  const styles = createStyles(theme);
  const nextActionLabel = feedback.isCorrect ? t("actions.continue") : t("actions.retry");
  const feedbackMotion = useEntranceMotion({
    delay: theme.motion.duration.quick,
    distance: theme.motion.distance.emphasis,
    scaleFrom: 0.985,
  });
  const resultMotion = useMotionPreset(feedback.isCorrect ? "correctPop" : "incorrectShake");

  return (
    <Animated.View
      style={[
        styles.feedbackCard,
        feedback.isCorrect ? styles.feedbackCardCorrect : styles.feedbackCardIncorrect,
        feedbackMotion,
        resultMotion,
      ]}
      testID="lesson-feedback-card"
    >
      <View
        style={[
          styles.feedbackAccentRail,
          feedback.isCorrect ? styles.feedbackAccentRailCorrect : styles.feedbackAccentRailIncorrect,
        ]}
      />
      <View style={styles.feedbackHeader}>
        <Text style={styles.feedbackTitle}>
          {feedback.isCorrect ? t("feedback.correctTitle") : t("feedback.incorrectTitle")}
        </Text>
        <View style={styles.nextActionPill} testID="lesson-feedback-next-action">
          <Text style={styles.nextActionPillText}>
            {t("feedback.nextAction", {
              action: nextActionLabel,
              defaultValue: "Дараагийн алхам: {{action}}",
            })}
          </Text>
        </View>
      </View>
      <Text style={styles.attemptLabel} testID="lesson-feedback-attempt">
        {t("feedback.attempt", {
          attempt: feedback.attempt,
          defaultValue: "{{attempt}} дахь оролдлого",
        })}
      </Text>
      <MascotReactionSurface
        badge={
          feedback.isCorrect
            ? t("reaction.correctBadge", {
                defaultValue: "Амжилттай",
              })
            : t("reaction.retryBadge", {
                defaultValue: "Дахин оролд",
              })
        }
        body={
          feedback.reinforcementKey
            ? t(feedback.reinforcementKey)
            : feedback.isCorrect
              ? t("reaction.correctBody", {
                  defaultValue: "Дараагийн алхам руу итгэлтэй шилжихэд бэлэн байна.",
                })
              : t("reaction.retryBody", {
                  defaultValue: "Алдааг жижиг хэсэг болгож хараад дахин оролдоорой.",
                })
        }
        intensity={feedback.isCorrect ? "low" : "medium"}
        role={feedback.isCorrect ? "celebrate" : "caution"}
        style={styles.reactionSurface}
        surface="lesson"
        testID="lesson-feedback-reaction"
        title={
          feedback.isCorrect
            ? t("reaction.correctTitle", {
                defaultValue: "Сайн хийлээ",
              })
            : t("reaction.retryTitle", {
                defaultValue: "Нэг алхам засъя",
              })
        }
      />
      {!feedback.isCorrect && feedback.explanationKey ? (
        <Text style={styles.feedbackText} testID="lesson-feedback-explanation">
          {t(feedback.explanationKey)}
        </Text>
      ) : null}
      {!feedback.isCorrect && feedback.reinforcementKey ? (
        <Text style={styles.feedbackText}>{t(feedback.reinforcementKey)}</Text>
      ) : null}
      {feedback.hintKey ? <Text style={styles.feedbackText}>{t(feedback.hintKey)}</Text> : null}
      <View style={styles.feedbackActions}>
        {!feedback.isCorrect ? (
          <AppButton
            block={false}
            label={t("actions.retry")}
            onPress={onRetry}
            style={styles.retryButton}
            testID="lesson-feedback-retry"
            variant="secondary"
          />
        ) : null}
        <AppButton
          block={false}
          label={t("actions.continue")}
          onPress={onContinue}
          style={styles.continueButton}
          testID="lesson-feedback-continue"
          variant={feedback.isCorrect ? "primary" : "ghost"}
        />
      </View>
    </Animated.View>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  StyleSheet.create({
    feedbackCard: {
      position: "relative",
      overflow: "hidden",
      borderRadius: theme.radius.lg,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.md,
      gap: theme.spacing.sm,
      borderWidth: 1,
    },
    feedbackCardCorrect: {
      backgroundColor: theme.colors.background.canvas,
      borderColor: "rgba(47, 165, 114, 0.24)",
    },
    feedbackCardIncorrect: {
      backgroundColor: theme.colors.surface.accentSoft,
      borderColor: "rgba(213, 84, 116, 0.2)",
    },
    feedbackAccentRail: {
      position: "absolute",
      top: 0,
      left: 0,
      bottom: 0,
      width: 6,
      opacity: 0.7,
    },
    feedbackAccentRailCorrect: {
      backgroundColor: theme.colors.status.success,
    },
    feedbackAccentRailIncorrect: {
      backgroundColor: theme.colors.status.danger,
    },
    feedbackTitle: {
      color: theme.colors.text.primary,
      marginLeft: theme.spacing.xs,
      ...theme.typography.sectionTitle,
    },
    feedbackHeader: {
      flexDirection: "row",
      flexWrap: "wrap",
      alignItems: "center",
      justifyContent: "space-between",
      gap: theme.spacing.xs,
      marginLeft: theme.spacing.xs,
    },
    nextActionPill: {
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.background.chrome,
      borderWidth: 1,
      borderColor: theme.colors.border.subtle,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: theme.spacing.xxs,
    },
    nextActionPillText: {
      color: theme.colors.text.secondary,
      ...theme.typography.caption,
    },
    attemptLabel: {
      color: theme.colors.text.tertiary,
      marginLeft: theme.spacing.xs,
      ...theme.typography.caption,
    },
    feedbackText: {
      color: theme.colors.text.secondary,
      marginLeft: theme.spacing.xs,
      ...theme.typography.body,
    },
    reactionSurface: {
      marginLeft: theme.spacing.xs,
    },
    feedbackActions: {
      flexDirection: "row",
      gap: theme.spacing.sm,
      marginTop: theme.spacing.xs,
    },
    retryButton: {
      flex: 1,
    },
    continueButton: {
      flex: 1,
    },
  });
