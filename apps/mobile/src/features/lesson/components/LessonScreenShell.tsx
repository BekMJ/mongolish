import { ReactNode } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { AppScreenShell } from "../../../ui/components/AppScreenShell";
import { SectionHeading } from "../../../ui/components/SectionHeading";
import { SurfaceCard } from "../../../ui/components/SurfaceCard";
import { MascotInlineFrame } from "../../../ui/mascot";
import type { MascotLearningState } from "../../../ui/mascot";
import { useEntranceMotion } from "../../../ui/motion/useEntranceMotion";
import { useProgressAnimation } from "../../../ui/motion/useProgressAnimation";
import { useAppTheme } from "../../../ui/theme/ThemeProvider";
import { LessonSessionStatus, LessonStepFeedback } from "../runtime/lessonEngine";
import type { LessonSequenceEntry } from "../sequencing/lessonSequence";
import { InlineFeedbackCard } from "./InlineFeedbackCard";

type Props = {
  title: string;
  objective: string;
  completedSteps: number;
  totalSteps: number;
  score: number;
  status: LessonSessionStatus;
  feedback: LessonStepFeedback | null;
  sequenceEntry?: LessonSequenceEntry | null;
  onRetry: () => void;
  onContinue: () => void;
  children: ReactNode;
};

export function LessonScreenShell({
  title,
  objective,
  completedSteps,
  totalSteps,
  score,
  status,
  feedback,
  sequenceEntry,
  onRetry,
  onContinue,
  children,
}: Props) {
  const { t } = useTranslation("lesson");
  const theme = useAppTheme();
  const styles = createStyles(theme);
  const progressStep = Math.min(completedSteps, totalSteps);
  const remainingSteps = Math.max(totalSteps - progressStep, 0);
  const progressRatio = totalSteps > 0 ? progressStep / totalSteps : 0;
  const progressWidth = useProgressAnimation(progressRatio);
  const statusLabel =
    status === "completed"
      ? t("progress.completedLabel")
      : feedback?.isCorrect
        ? t("feedback.correctTitle")
        : feedback
          ? t("feedback.incorrectTitle")
          : t("progress.lessonLabel");
  const nextActionLabel = feedback ? (feedback.isCorrect ? t("actions.continue") : t("actions.retry")) : t("actions.submit");
  const exerciseCardMotion = useEntranceMotion({ delay: theme.motion.duration.quick, scaleFrom: 0.992 });
  const progressFillStyle =
    status === "completed"
      ? styles.progressFillCompleted
      : feedback?.isCorrect
        ? styles.progressFillCorrect
        : feedback
          ? styles.progressFillIncorrect
          : styles.progressFillIdle;
  const headerMascotRole =
    status === "completed" ? "celebrate" : feedback?.isCorrect ? "celebrate" : feedback ? "caution" : "guide";
  const headerMascotLearningState = resolveLessonMascotLearningState(status, feedback, sequenceEntry);

  return (
    <AppScreenShell contentContainerStyle={styles.content} testID="lesson-screen-shell" variant="lesson">
      <SurfaceCard depth="floating" style={styles.headerCard} variant="secondary">
        <View style={styles.headerTopRow}>
          <View style={styles.badgeRow}>
            <Text style={[styles.statusLabel, feedback && styles.statusLabelFeedback]} testID="lesson-status-label">
              {statusLabel}
            </Text>
            <Text style={styles.progressLabel} testID="lesson-progress-label">
              {t("progress.step", {
                current: progressStep,
                total: totalSteps,
              })}
            </Text>
            <Text style={styles.scoreLabel} testID="lesson-score-label">
              {t("progress.score", { score })}
            </Text>
          </View>
          <MascotInlineFrame
            intensity={status === "completed" || feedback ? "medium" : "low"}
            learningState={headerMascotLearningState}
            placement="feedback"
            role={headerMascotRole}
            size="sm"
            surface="lesson"
            testID="lesson-shell-mascot"
          />
        </View>
        <View style={styles.progressTrack} testID="lesson-progress-track">
          <Animated.View
            style={[styles.progressFill, progressFillStyle, { width: progressWidth }]}
            testID="lesson-progress-fill"
          />
        </View>
        <View style={styles.progressMetaRow}>
          <Text style={styles.progressMetaLabel} testID="lesson-progress-remaining">
            {t("progress.remaining", {
              remaining: remainingSteps,
              total: totalSteps,
              defaultValue: "Үлдсэн: {{remaining}}/{{total}}",
            })}
          </Text>
          <Text style={styles.progressMetaLabel} testID="lesson-progress-next-action">
            {t("progress.nextAction", {
              action: nextActionLabel,
              defaultValue: "Дараагийн алхам: {{action}}",
            })}
          </Text>
        </View>
        <SectionHeading
          description={objective}
          eyebrow={status === "completed" ? t("progress.completedLabel") : t("progress.lessonLabel")}
          testID="lesson-shell-heading"
          title={title}
        />
        {sequenceEntry ? (
          <View style={styles.sequencePanel} testID="lesson-sequence-stage">
            <View style={styles.sequenceTitleRow}>
              <Text style={styles.sequenceBadge} testID="lesson-sequence-stage-label">
                {t(sequenceEntry.labelKey)}
              </Text>
              <Text style={styles.sequenceProgress} testID="lesson-sequence-stage-progress">
                {t("sequence.progress", {
                  current: sequenceEntry.stepNumber,
                  total: sequenceEntry.totalSteps,
                })}
              </Text>
            </View>
            <Text style={styles.sequenceDescription} testID="lesson-sequence-stage-description">
              {t(sequenceEntry.descriptionKey)}
            </Text>
          </View>
        ) : null}
      </SurfaceCard>
      <Animated.View style={exerciseCardMotion}>
        <SurfaceCard depth="floating" style={styles.exerciseCard} variant="primary">
          {children}
        </SurfaceCard>
      </Animated.View>
      {feedback ? (
        <InlineFeedbackCard feedback={feedback} onContinue={onContinue} onRetry={onRetry} />
      ) : null}
    </AppScreenShell>
  );
}

export function resolveLessonMascotLearningState(
  status: LessonSessionStatus,
  feedback: LessonStepFeedback | null,
  sequenceEntry?: LessonSequenceEntry | null
): MascotLearningState {
  if (status === "completed") {
    return "celebration";
  }

  if (feedback?.isCorrect) {
    return "proud";
  }

  if (feedback) {
    return "confused";
  }

  if (sequenceEntry?.stageId === "listen") {
    return "listening";
  }

  if (sequenceEntry?.stageId === "speak" || sequenceEntry?.stageId === "conversation") {
    return "speaking";
  }

  return "idle";
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  StyleSheet.create({
    content: {
      gap: theme.spacing.md,
    },
    headerCard: {
      gap: theme.spacing.sm,
      paddingVertical: theme.spacing.md,
    },
    headerTopRow: {
      flexDirection: "row",
      alignItems: "flex-start",
      justifyContent: "space-between",
      gap: theme.spacing.sm,
    },
    badgeRow: {
      flex: 1,
      flexDirection: "row",
      flexWrap: "wrap",
      gap: theme.spacing.sm,
    },
    statusLabel: {
      alignSelf: "flex-start",
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.surface.primary,
      color: theme.colors.text.accent,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: theme.spacing.xxs,
      textTransform: "uppercase",
      ...theme.typography.caption,
    },
    statusLabelFeedback: {
      backgroundColor: theme.colors.surface.accentSoft,
      color: theme.colors.text.primary,
    },
    progressTrack: {
      height: 10,
      borderRadius: theme.radius.pill,
      overflow: "hidden",
      backgroundColor: theme.colors.background.chrome,
      borderWidth: 1,
      borderColor: theme.colors.border.subtle,
    },
    progressMetaRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      justifyContent: "space-between",
      gap: theme.spacing.xs,
    },
    progressMetaLabel: {
      color: theme.colors.text.secondary,
      ...theme.typography.caption,
    },
    progressFill: {
      height: "100%",
      borderRadius: theme.radius.pill,
    },
    progressFillIdle: {
      backgroundColor: theme.colors.reward.gem,
    },
    progressFillCorrect: {
      backgroundColor: theme.colors.status.success,
    },
    progressFillIncorrect: {
      backgroundColor: theme.colors.status.warning,
    },
    progressFillCompleted: {
      backgroundColor: theme.colors.reward.xp,
    },
    progressLabel: {
      alignSelf: "flex-start",
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.surface.secondary,
      color: theme.colors.text.accent,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: theme.spacing.xxs,
      ...theme.typography.caption,
    },
    scoreLabel: {
      alignSelf: "flex-start",
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.surface.accentSoft,
      color: theme.colors.text.accent,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: theme.spacing.xxs,
      ...theme.typography.caption,
    },
    sequencePanel: {
      gap: theme.spacing.xs,
      borderRadius: theme.radius.lg,
      borderWidth: 1,
      borderColor: theme.colors.border.subtle,
      backgroundColor: theme.colors.surface.primary,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
    },
    sequenceTitleRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: theme.spacing.sm,
    },
    sequenceBadge: {
      flexShrink: 1,
      color: theme.colors.text.accent,
      textTransform: "uppercase",
      ...theme.typography.caption,
    },
    sequenceProgress: {
      color: theme.colors.text.secondary,
      ...theme.typography.caption,
    },
    sequenceDescription: {
      color: theme.colors.text.secondary,
      ...theme.typography.caption,
    },
    exerciseCard: {
      gap: theme.spacing.md,
    },
  });
