import { useEffect, useState } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { LESSON_GOAL_OPTIONS, HabitSummary } from "../../habits/selectors/habitSelectors";
import { ReminderPermissionState } from "../../habits/notifications/reminderScheduler";
import { HabitPreferencesPayload } from "../../habits/storage/habitPreferencesStorage";
import { PracticeRecommendation } from "../../personalization/selectors/recommendationSelectors";
import { useEntranceMotion } from "../../../ui/motion/useEntranceMotion";
import { useProgressAnimation } from "../../../ui/motion/useProgressAnimation";
import { StateChip } from "../../../ui/components/StateChip";
import { AppButton } from "../../../ui/components/AppButton";
import { ExpandableSurfaceSection } from "../../../ui/components/ExpandableSurfaceSection";
import { SyncStatusCard, type SyncStatusCardTone } from "../../../ui/components/SyncStatusCard";
import { MascotReactionSurface } from "../../../ui/mascot/MascotReactionSurface";
import { useAppTheme } from "../../../ui/theme/ThemeProvider";
import type {
  SyncStatusCopy,
  SyncStatusViewModel,
} from "../../sync/selectors/syncStatusViewModel";
import { HomeProgressReaction } from "../selectors/homeReactionSelectors";

const REMINDER_TIME_OPTIONS = ["18:00", "19:00", "20:00", "21:00"] as const;

type HomeSectionStackProps = {
  goalSavingValue: number | null;
  habitPreferences: HabitPreferencesPayload;
  habitSummary: HabitSummary;
  onPressAccountSettings?: () => void;
  onPressRecommendation: (lessonId: string) => void;
  onSelectGoal: (goalLessonsPerDay: number) => void;
  onSelectReminderTime: (localTime: string) => void;
  onToggleReminder: () => void;
  progressReaction: HomeProgressReaction | null;
  recommendations: PracticeRecommendation[];
  reminderPermissionState: ReminderPermissionState;
  reminderSavingField: "enabled" | "time" | null;
  selectedGoalValue: number;
  sessionMeta: string;
  sessionModeLabel: string;
  syncStatus?: SyncStatusViewModel | null;
  syncStatusCopy?: SyncStatusCopy | null;
  syncRetryInFlight?: boolean;
  onRetrySync?: () => void;
};

const resolveSyncStatusTone = (
  syncStatus: SyncStatusViewModel | null | undefined
): SyncStatusCardTone => {
  if (!syncStatus) {
    return "neutral";
  }

  if (syncStatus.kind === "healthy") {
    return "success";
  }

  if (syncStatus.kind === "attention") {
    return "danger";
  }

  if (syncStatus.kind === "pending") {
    return "warning";
  }

  return "neutral";
};

export function HomeSectionStack({
  goalSavingValue,
  habitPreferences,
  habitSummary,
  onPressAccountSettings = () => undefined,
  onPressRecommendation,
  onSelectGoal,
  onSelectReminderTime,
  onToggleReminder,
  progressReaction,
  recommendations,
  reminderPermissionState,
  reminderSavingField,
  selectedGoalValue,
  sessionMeta,
  sessionModeLabel,
  syncStatus = null,
  syncStatusCopy = null,
  syncRetryInFlight = false,
  onRetrySync,
}: HomeSectionStackProps) {
  const { t } = useTranslation(["curriculum", "progress"]);
  const theme = useAppTheme();
  const styles = createStyles(theme);
  const [dismissedReactionKey, setDismissedReactionKey] = useState<string | null>(null);

  const reminderToggleLabel = habitPreferences.reminder.enabled
    ? t("home.reminderEnabled", {
        ns: "progress",
        defaultValue: "Асаалттай",
      })
    : t("home.reminderDisabled", {
        ns: "progress",
        defaultValue: "Унтраалттай",
      });
  const goalHighlightLabel = `${habitSummary.streakDays} өдөр`;
  const recommendationHighlightLabel =
    recommendations.length > 0 ? `${recommendations.length} санал` : "Хүлээж байна";
  const reminderSummaryTime = habitPreferences.reminder.enabled
    ? habitPreferences.reminder.localTime
    : "Идэвхгүй";
  const goalSummaryMotion = useEntranceMotion({
    delay: theme.motion.duration.quick,
    scaleFrom: 0.99,
  });
  const reminderMotion = useEntranceMotion({
    delay: theme.motion.duration.standard,
    scaleFrom: 0.99,
  });
  const recommendationMotion = useEntranceMotion({
    delay: theme.motion.duration.emphasis,
    scaleFrom: 0.99,
  });
  const accountMotion = useEntranceMotion({
    delay: theme.motion.duration.transition,
    scaleFrom: 0.995,
  });
  const goalProgressRatio =
    habitSummary.goalLessonsPerDay > 0
      ? habitSummary.completedLessonsToday / habitSummary.goalLessonsPerDay
      : 0;
  const goalProgressWidth = useProgressAnimation(goalProgressRatio);
  const hasRecommendationOverflow = recommendations.length > 1;
  const visibleProgressReaction =
    progressReaction && dismissedReactionKey !== progressReaction.key ? progressReaction : null;

  useEffect(() => {
    if (!progressReaction) {
      setDismissedReactionKey(null);
      return;
    }

    setDismissedReactionKey((current) => (current === progressReaction.key ? current : null));
  }, [progressReaction]);

  return (
    <View style={styles.stack} testID="home-section-stack">
      <Animated.View style={goalSummaryMotion}>
        <ExpandableSurfaceSection
          badgeLabel={goalHighlightLabel}
          collapsedLabel={t("home.changeGoalCta", {
            ns: "progress",
            defaultValue: "Өдрийн тохиргоо",
          })}
          detailTestID="home-goal-details"
          eyebrow={t("home.goalSelectorLabel", {
            ns: "progress",
            defaultValue: "Өдрийн зорилго (хичээл/өдөр)",
          })}
          eyebrowTestID="home-goal-selector-label"
          expandedLabel={t("home.collapseDetailsCta", {
            ns: "progress",
            defaultValue: "Хураах",
          })}
          summary={
            <>
              <View style={styles.goalMetricsRow}>
                <View style={[styles.metricPanel, styles.goalMetricPanel]}>
                  <Text style={styles.metricPanelLabel}>Өнөөдөр</Text>
                  <Text style={styles.progressMetric} testID="home-goal-progress">
                    {t("home.goalProgress", {
                      ns: "progress",
                      completed: habitSummary.completedLessonsToday,
                      goal: habitSummary.goalLessonsPerDay,
                      defaultValue: "Өнөөдөр: {{completed}} / {{goal}} хичээл",
                    })}
                  </Text>
                </View>
                <View style={[styles.metricPanel, styles.goalMetricPanel]}>
                  <Text style={styles.metricPanelLabel}>Тасралтгүй</Text>
                  <Text style={styles.progressMetric} testID="home-streak-value">
                    {t("home.streakValue", {
                      ns: "progress",
                      streak: habitSummary.streakDays,
                      defaultValue: "Тасралтгүй өдөр: {{streak}}",
                    })}
                  </Text>
                </View>
              </View>
              <View style={styles.goalProgressTrack} testID="home-goal-progress-track">
                <Animated.View
                  style={[styles.goalProgressFill, { width: goalProgressWidth }]}
                  testID="home-goal-progress-fill"
                />
              </View>
              <Text style={styles.goalStatus} testID="home-goal-status">
                {habitSummary.achievedGoalToday
                  ? t("home.goalAchievedToday", {
                      ns: "progress",
                      defaultValue: "Өнөөдрийн зорилгод хүрлээ.",
                    })
                  : t("home.goalRemainingLessons", {
                      ns: "progress",
                      remaining: habitSummary.remainingLessonsToday,
                      defaultValue: "Зорилгод хүрэхэд {{remaining}} хичээл дутуу.",
                    })}
              </Text>
              {visibleProgressReaction ? (
                <MascotReactionSurface
                  badge={visibleProgressReaction.badge}
                  body={visibleProgressReaction.body}
                  footer={
                    <View style={styles.reactionActions}>
                      <AppButton
                        block={false}
                        label={t("home.reactionDismissCta", {
                          ns: "progress",
                          defaultValue: "Ойлголоо",
                        })}
                        onPress={() => setDismissedReactionKey(visibleProgressReaction.key)}
                        testID="home-streak-reaction-dismiss"
                        variant="ghost"
                      />
                    </View>
                  }
                  intensity={visibleProgressReaction.intensity}
                  role={visibleProgressReaction.role}
                  style={styles.reactionSurface}
                  surface="home"
                  testID="home-streak-reaction"
                  title={visibleProgressReaction.title}
                />
              ) : null}
            </>
          }
          style={styles.sectionCard}
          summaryTestID="home-goal-summary"
          testID="home-goal-streak-summary"
          title={t("home.goalStreakTitle", {
            ns: "progress",
            defaultValue: "Зорилго ба тасралтгүй өдөр",
          })}
          titleTestID="home-goal-streak-title"
          toggleTestID="home-goal-disclosure-toggle"
          variant="secondary"
        >
          <View style={styles.goalControlPanel}>
            <Text style={styles.goalControlLabel}>Өдрийн тохиргоо</Text>
            <View style={styles.goalOptionRow} testID="home-goal-options">
              {LESSON_GOAL_OPTIONS.map((goalOption) => (
                <StateChip
                  disabled={goalSavingValue !== null}
                  key={goalOption}
                  label={String(goalOption)}
                  onPress={() => onSelectGoal(goalOption)}
                  selected={selectedGoalValue === goalOption}
                  testID={`home-goal-option-${goalOption}`}
                />
              ))}
            </View>
          </View>
          {habitSummary.pendingGoalLessonsPerDay !== null &&
          habitSummary.pendingGoalEffectiveFromDayKey ? (
            <View style={styles.pendingGoalBanner}>
              <Text style={styles.pendingGoalStatus} testID="home-goal-next-day-message">
                {t("home.goalNextDayEffective", {
                  ns: "progress",
                  goal: habitSummary.pendingGoalLessonsPerDay,
                  day: habitSummary.pendingGoalEffectiveFromDayKey,
                  defaultValue: "Шинэ зорилго {{day}}-өөс: {{goal}} хичээл/өдөр",
                })}
              </Text>
            </View>
          ) : null}
        </ExpandableSurfaceSection>
      </Animated.View>

      <Animated.View style={reminderMotion}>
        <ExpandableSurfaceSection
          badgeLabel={reminderToggleLabel}
          collapsedLabel={t("home.manageReminderCta", {
            ns: "progress",
            defaultValue: "Сануулах цаг тохируулах",
          })}
          detailTestID="home-reminder-details"
          eyebrow={t("home.reminderToggleLabel", {
            ns: "progress",
            defaultValue: "Сануулга",
          })}
          eyebrowTestID="home-reminder-toggle-label"
          expandedLabel={t("home.collapseDetailsCta", {
            ns: "progress",
            defaultValue: "Хураах",
          })}
          headerAccessory={
            <Text style={styles.summaryMetaLabel} testID="home-reminder-summary-time">
              {t("home.reminderSummaryTime", {
                ns: "progress",
                defaultValue: "Цаг: {{time}}",
                time: reminderSummaryTime,
              })}
            </Text>
          }
          summary={
            <View style={styles.reminderSummaryRow}>
              <View style={[styles.metricPanel, styles.reminderSummaryPanel]}>
                <Text style={styles.metricPanelLabel}>Төлөв</Text>
                <Text style={styles.progressMetric} testID="home-reminder-summary-status">
                  {reminderToggleLabel}
                </Text>
              </View>
              <AppButton
                block={false}
                disabled={reminderSavingField !== null}
                label={reminderToggleLabel}
                onPress={onToggleReminder}
                style={styles.reminderToggleButton}
                testID="home-reminder-toggle"
                variant={habitPreferences.reminder.enabled ? "secondary" : "ghost"}
              />
            </View>
          }
          style={styles.sectionCard}
          summaryTestID="home-reminder-summary"
          testID="home-reminder-settings"
          title={t("home.reminderTitle", {
            ns: "progress",
            defaultValue: "Өдөр тутмын сануулга",
          })}
          titleTestID="home-reminder-title"
          toggleTestID="home-reminder-disclosure-toggle"
          variant="accent"
        >
          <View style={styles.reminderTimePanel}>
            <Text style={styles.goalPickerLabel} testID="home-reminder-time-label">
              {t("home.reminderTimeLabel", {
                ns: "progress",
                defaultValue: "Сануулах цаг",
              })}
            </Text>
            <View style={styles.goalOptionRow} testID="home-reminder-time-options">
              {REMINDER_TIME_OPTIONS.map((timeOption) => (
                <StateChip
                  disabled={reminderSavingField !== null}
                  key={timeOption}
                  label={timeOption}
                  onPress={() => onSelectReminderTime(timeOption)}
                  selected={habitPreferences.reminder.localTime === timeOption}
                  testID={`home-reminder-time-option-${timeOption.replace(":", "-")}`}
                />
              ))}
            </View>
          </View>
          {reminderPermissionState === "denied" ? (
            <View style={styles.reminderAlertBanner}>
              <Text style={styles.reminderPermissionStatus} testID="home-reminder-permission-status">
                {t("home.reminderPermissionDenied", {
                  ns: "progress",
                  defaultValue:
                    "Мэдэгдлийн зөвшөөрөл хаалттай байна. Зорилго, тасралтгүй өдөр хэвийн ажиллана.",
                })}
              </Text>
            </View>
          ) : null}
        </ExpandableSurfaceSection>
      </Animated.View>

      <Animated.View style={recommendationMotion}>
        <ExpandableSurfaceSection
          badgeLabel={recommendationHighlightLabel}
          collapsedLabel={t("home.moreRecommendationsCta", {
            ns: "progress",
            defaultValue: "Бусад санал",
          })}
          detailTestID="home-recommendation-details"
          disabled={!hasRecommendationOverflow}
          eyebrow="Давтлага"
          eyebrowTestID="home-recommendation-eyebrow"
          expandedLabel={t("home.collapseDetailsCta", {
            ns: "progress",
            defaultValue: "Хураах",
          })}
          summary={
            recommendations.length === 0 ? (
              <View style={styles.recommendationEmptyPanel}>
                <Text style={styles.recommendationEmpty} testID="home-recommendation-empty">
                  {t("home.recommendationEmpty", {
                    ns: "progress",
                    defaultValue:
                      "Одоогоор санал болгох дасгал алга. Дараагийн хичээлээ үргэлжлүүлээрэй.",
                  })}
                </Text>
              </View>
            ) : (
              <View style={styles.recommendationStack}>
                <RecommendationRow
                  index={0}
                  onPressRecommendation={onPressRecommendation}
                  recommendation={recommendations[0]}
                />
              </View>
            )
          }
          style={styles.sectionCard}
          summaryTestID="home-recommendation-summary"
          testID="home-practice-recommendations"
          title={t("home.recommendationTitle", {
            ns: "progress",
            defaultValue: "Давтахад санал болгох хичээл",
          })}
          titleTestID="home-recommendation-title"
          toggleTestID="home-recommendation-disclosure-toggle"
        >
          {hasRecommendationOverflow ? (
            <View style={styles.recommendationStack}>
              {recommendations.slice(1).map((recommendation, index) => (
                <RecommendationRow
                  index={index + 1}
                  key={recommendation.lessonId}
                  onPressRecommendation={onPressRecommendation}
                  recommendation={recommendation}
                />
              ))}
            </View>
          ) : null}
        </ExpandableSurfaceSection>
      </Animated.View>

      {syncStatus && syncStatusCopy ? (
        <Animated.View style={accountMotion}>
          <SyncStatusCard
            actionDisabled={syncRetryInFlight}
            actionLabel={
              syncStatusCopy.actionLabelKey
                ? t(syncStatusCopy.actionLabelKey, {
                    ns: "progress",
                    defaultValue: syncStatusCopy.actionLabelFallback ?? "",
                  })
                : null
            }
            badgeLabel={t(syncStatusCopy.badgeKey, {
              ns: "progress",
              defaultValue: syncStatusCopy.badgeFallback,
            })}
            body={t(syncStatusCopy.bodyKey, {
              ns: "progress",
              defaultValue: syncStatusCopy.bodyFallback,
            })}
            eyebrow={t("home.syncStatusEyebrow", {
              ns: "progress",
              defaultValue: "Бүртгэлийн шинэчлэлт",
            })}
            meta={
              syncStatusCopy.metaKey
                ? t(syncStatusCopy.metaKey, {
                    ns: "progress",
                    defaultValue: syncStatusCopy.metaFallback ?? "",
                    ...(syncStatusCopy.metaParams ?? {}),
                  })
                : null
            }
            onPressAction={syncStatus.retryAvailable ? onRetrySync : undefined}
            testID="home-sync-status"
            title={t(syncStatusCopy.titleKey, {
              ns: "progress",
              defaultValue: syncStatusCopy.titleFallback,
            })}
            tone={resolveSyncStatusTone(syncStatus)}
          />
        </Animated.View>
      ) : null}

      <Animated.View style={[styles.accountBar, accountMotion]} testID="home-account-bar">
        <View style={styles.accountCopy}>
          <Text style={styles.modeBadge} testID="home-session-mode">
            {sessionModeLabel}
          </Text>
          <Text style={styles.sessionMeta} testID="home-session-meta">
            {sessionMeta}
          </Text>
        </View>
        <AppButton
          block={false}
          label={t("home.accountPrivacyCta", {
            ns: "progress",
            defaultValue: "Бүртгэл ба нууцлал",
          })}
          onPress={onPressAccountSettings}
          testID="home-open-account-settings"
          variant="ghost"
        />
      </Animated.View>
    </View>
  );
}

function RecommendationRow({
  index,
  onPressRecommendation,
  recommendation,
}: {
  index: number;
  onPressRecommendation: (lessonId: string) => void;
  recommendation: PracticeRecommendation;
}) {
  const { t } = useTranslation(["curriculum", "progress"]);
  const theme = useAppTheme();
  const styles = createStyles(theme);

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => onPressRecommendation(recommendation.lessonId)}
      style={({ pressed }) => [styles.recommendationItem, pressed && styles.recommendationItemPressed]}
      testID={`home-recommendation-item-${index}`}
    >
      <View style={styles.recommendationIndexRail}>
        <Text style={styles.recommendationIndex}>{index + 1}</Text>
      </View>
      <View style={styles.recommendationCopy}>
        <Text style={styles.recommendationLesson} testID={`home-recommendation-lesson-${index}`}>
          {t(recommendation.titleKey, { ns: "curriculum" })}
        </Text>
        <Text style={styles.recommendationReason} testID={`home-recommendation-reason-${index}`}>
          {t(recommendation.rationaleKey, {
            ns: "progress",
            defaultValue: "Таны ахицад тулгуурлан энэ хичээлийг санал болголоо.",
          })}
        </Text>
        <Text style={styles.recommendationAction} testID={`home-recommendation-open-${index}`}>
          Нээх
        </Text>
      </View>
    </Pressable>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  StyleSheet.create({
    stack: {
      width: "100%",
      gap: theme.spacing.lg,
    },
    accountCopy: {
      flex: 1,
      minWidth: 180,
      gap: theme.spacing.xxs,
    },
    sectionCard: {
      paddingVertical: theme.spacing.xl,
    },
    goalMetricsRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: theme.spacing.sm,
    },
    goalProgressTrack: {
      height: 10,
      borderRadius: theme.radius.pill,
      overflow: "hidden",
      backgroundColor: theme.colors.background.app,
      borderWidth: 1,
      borderColor: theme.colors.border.subtle,
    },
    goalProgressFill: {
      height: "100%",
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.action.secondary,
    },
    metricPanel: {
      flex: 1,
      minWidth: 130,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.md,
      gap: theme.spacing.xxs,
    },
    goalMetricPanel: {
      backgroundColor: theme.colors.background.canvas,
      borderColor: theme.colors.border.subtle,
    },
    reminderSummaryPanel: {
      backgroundColor: "rgba(255, 249, 224, 0.72)",
      borderColor: theme.colors.surface.accent,
    },
    metricPanelLabel: {
      color: theme.colors.text.tertiary,
      textTransform: "uppercase",
      ...theme.typography.eyebrow,
    },
    progressMetric: {
      color: theme.colors.text.primary,
      ...theme.typography.body,
    },
    goalControlPanel: {
      borderRadius: theme.radius.lg,
      backgroundColor: "rgba(255, 248, 236, 0.72)",
      borderWidth: 1,
      borderColor: "rgba(125, 138, 197, 0.18)",
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.md,
      gap: theme.spacing.sm,
    },
    goalControlLabel: {
      color: theme.colors.text.secondary,
      ...theme.typography.caption,
    },
    goalOptionRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: theme.spacing.sm,
    },
    goalPickerLabel: {
      color: theme.colors.text.accent,
      ...theme.typography.caption,
    },
    goalStatus: {
      color: theme.colors.text.secondary,
      ...theme.typography.body,
    },
    reactionSurface: {
      marginTop: theme.spacing.xs,
    },
    reactionActions: {
      flexDirection: "row",
      justifyContent: "center",
    },
    pendingGoalBanner: {
      borderRadius: theme.radius.md,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
      backgroundColor: "rgba(61, 92, 255, 0.12)",
      borderWidth: 1,
      borderColor: "rgba(91, 120, 255, 0.18)",
    },
    pendingGoalStatus: {
      color: theme.colors.text.secondary,
      ...theme.typography.caption,
    },
    reminderSummaryRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      alignItems: "center",
      gap: theme.spacing.sm,
    },
    reminderToggleButton: {
      minWidth: 140,
    },
    reminderTimePanel: {
      gap: theme.spacing.sm,
    },
    reminderAlertBanner: {
      borderRadius: theme.radius.md,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.md,
      backgroundColor: "rgba(245, 186, 120, 0.18)",
      borderWidth: 1,
      borderColor: "rgba(245, 186, 120, 0.28)",
    },
    reminderPermissionStatus: {
      color: theme.colors.text.secondary,
      ...theme.typography.caption,
    },
    summaryMetaLabel: {
      color: theme.colors.text.accent,
      ...theme.typography.caption,
    },
    recommendationStack: {
      gap: theme.spacing.sm,
    },
    recommendationItem: {
      flexDirection: "row",
      gap: theme.spacing.md,
      borderRadius: theme.radius.lg,
      borderWidth: 1,
      borderColor: theme.colors.border.subtle,
      backgroundColor: theme.colors.background.canvas,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.md,
    },
    recommendationItemPressed: {
      backgroundColor: theme.colors.background.chrome,
      borderColor: theme.colors.border.strong,
    },
    recommendationIndexRail: {
      width: 28,
      height: 28,
      borderRadius: theme.radius.pill,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme.colors.surface.accentSoft,
      borderWidth: 1,
      borderColor: theme.colors.surface.accent,
      marginTop: 2,
    },
    recommendationIndex: {
      color: theme.colors.text.primary,
      ...theme.typography.button,
      fontSize: 13,
    },
    recommendationCopy: {
      flex: 1,
      gap: theme.spacing.xxs,
    },
    recommendationLesson: {
      color: theme.colors.text.primary,
      ...theme.typography.bodyStrong,
    },
    recommendationReason: {
      color: theme.colors.text.secondary,
      ...theme.typography.body,
    },
    recommendationAction: {
      color: theme.colors.text.accent,
      ...theme.typography.caption,
    },
    recommendationEmptyPanel: {
      borderRadius: theme.radius.lg,
      borderWidth: 1,
      borderColor: theme.colors.border.subtle,
      backgroundColor: "rgba(255, 255, 255, 0.22)",
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.md,
    },
    recommendationEmpty: {
      color: theme.colors.text.secondary,
      ...theme.typography.body,
    },
    accountBar: {
      borderRadius: theme.radius.pill,
      borderWidth: 1,
      borderColor: theme.colors.border.subtle,
      backgroundColor: "rgba(7, 16, 33, 0.45)",
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
      flexDirection: "row",
      flexWrap: "wrap",
      alignItems: "center",
      justifyContent: "space-between",
      gap: theme.spacing.sm,
    },
    modeBadge: {
      color: theme.colors.text.inverse,
      ...theme.typography.caption,
      textTransform: "uppercase",
    },
    sessionMeta: {
      color: theme.colors.text.tertiary,
      ...theme.typography.caption,
    },
  });
