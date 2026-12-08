import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { AppButton } from "../../../ui/components/AppButton";
import { SectionHeading } from "../../../ui/components/SectionHeading";
import { SurfaceCard } from "../../../ui/components/SurfaceCard";
import { useAppTheme } from "../../../ui/theme/ThemeProvider";
import {
  PracticeCategory,
  TodayLearningPlan,
} from "../../practice/selectors/practicePlanSelectors";

type HomePracticeLoopCardProps = {
  categories: PracticeCategory[];
  onPressLesson: (lessonId: string | null) => void;
  onPressPractice: (lessonId: string | null) => void;
  todayPlan: TodayLearningPlan;
};

const visibleCategoryLimit = 4;

export function HomePracticeLoopCard({
  categories,
  onPressLesson,
  onPressPractice,
  todayPlan,
}: HomePracticeLoopCardProps) {
  const { t } = useTranslation(["curriculum", "progress"]);
  const theme = useAppTheme();
  const styles = createStyles(theme);
  const nextLessonTitle = todayPlan.nextLesson?.titleKey
    ? t(todayPlan.nextLesson.titleKey, { ns: "curriculum" })
    : t("home.practice.categoryNextLesson", { ns: "progress", defaultValue: "Next lesson" });
  const reviewTitle = todayPlan.reviewAction?.titleKey
    ? t(todayPlan.reviewAction.titleKey, { ns: "curriculum" })
    : t("home.practice.categoryGeneralReview", { ns: "progress", defaultValue: "Review" });
  const visibleCategories = categories.slice(0, visibleCategoryLimit);

  return (
    <SurfaceCard depth="floating" style={styles.card} testID="home-practice-loop-card" variant="primary">
      <SectionHeading
        description={t("home.practice.todayBody", {
          ns: "progress",
          defaultValue: "Do one new lesson, then strengthen what needs review.",
        })}
        testID="home-practice-heading"
        title={t("home.practice.todayTitle", {
          ns: "progress",
          defaultValue: "Today’s plan",
        })}
      />
      <View style={styles.actionGrid}>
        <View style={[styles.actionPanel, styles.lessonPanel]}>
          <Text style={styles.actionEyebrow}>
            {t("home.practice.categoryNextLesson", {
              ns: "progress",
              defaultValue: "Next lesson",
            })}
          </Text>
          <Text style={styles.actionTitle} numberOfLines={2} testID="home-today-next-title">
            {nextLessonTitle}
          </Text>
          <AppButton
            block={false}
            label={t("home.practice.primaryLessonCta", {
              ns: "progress",
              defaultValue: "Start lesson",
            })}
            onPress={() => onPressLesson(todayPlan.nextLesson?.lessonId ?? null)}
            testID="home-today-next-cta"
            variant="primary"
          />
        </View>
        <View style={[styles.actionPanel, styles.reviewPanel]}>
          <Text style={styles.actionEyebrow}>
            {todayPlan.reviewAction
              ? t(todayPlan.reviewAction.labelKey, { ns: "progress" })
              : t("home.practice.categoryGeneralReview", {
                  ns: "progress",
                  defaultValue: "Review",
                })}
          </Text>
          <Text style={styles.actionTitle} numberOfLines={2} testID="home-today-review-title">
            {reviewTitle}
          </Text>
          <AppButton
            block={false}
            label={t("home.practice.primaryReviewCta", {
              ns: "progress",
              defaultValue: "Practice now",
            })}
            onPress={() => onPressPractice(todayPlan.reviewAction?.lessonId ?? null)}
            testID="home-today-review-cta"
            variant="secondary"
          />
        </View>
      </View>
      <View style={styles.categoryRail} testID="home-practice-category-rail">
        {visibleCategories.map((category) => (
          <Pressable
            accessibilityRole="button"
            key={`${category.id}:${category.lessonId ?? "fallback"}`}
            onPress={() => onPressPractice(category.lessonId)}
            style={({ pressed }) => [
              styles.categoryChip,
              category.urgency === "high" && styles.categoryChipHigh,
              pressed && styles.categoryChipPressed,
            ]}
            testID={`home-practice-category-${category.id}`}
          >
            <Text style={styles.categoryLabel}>
              {t(category.labelKey, { ns: "progress" })}
            </Text>
            <Text style={styles.categoryReason} numberOfLines={2}>
              {t(category.rationaleKey, { ns: "progress" })}
            </Text>
          </Pressable>
        ))}
      </View>
    </SurfaceCard>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  StyleSheet.create({
    card: {
      gap: theme.spacing.md,
    },
    actionGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: theme.spacing.sm,
    },
    actionPanel: {
      flexGrow: 1,
      flexBasis: 150,
      borderRadius: theme.radius.lg,
      borderWidth: 1,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.md,
      gap: theme.spacing.sm,
    },
    lessonPanel: {
      backgroundColor: theme.colors.surface.accentSoft,
      borderColor: theme.colors.border.emphasis,
    },
    reviewPanel: {
      backgroundColor: theme.colors.background.chrome,
      borderColor: theme.colors.border.subtle,
    },
    actionEyebrow: {
      color: theme.colors.text.accent,
      textTransform: "uppercase",
      ...theme.typography.eyebrow,
    },
    actionTitle: {
      minHeight: 44,
      color: theme.colors.text.primary,
      ...theme.typography.bodyStrong,
    },
    categoryRail: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: theme.spacing.xs,
    },
    categoryChip: {
      flexGrow: 1,
      flexBasis: 132,
      borderRadius: theme.radius.lg,
      borderWidth: 1,
      borderColor: theme.colors.border.subtle,
      backgroundColor: theme.colors.background.canvas,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: theme.spacing.sm,
      gap: theme.spacing.xxs,
    },
    categoryChipHigh: {
      borderColor: "rgba(213, 84, 116, 0.28)",
      backgroundColor: "rgba(255, 244, 248, 0.92)",
    },
    categoryChipPressed: {
      opacity: 0.88,
      transform: [{ scale: 0.98 }],
    },
    categoryLabel: {
      color: theme.colors.text.primary,
      ...theme.typography.bodyStrong,
    },
    categoryReason: {
      color: theme.colors.text.secondary,
      ...theme.typography.caption,
    },
  });
