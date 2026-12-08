import { Animated, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { AppButton } from "../../../ui/components/AppButton";
import { SectionHeading } from "../../../ui/components/SectionHeading";
import { SurfaceCard } from "../../../ui/components/SurfaceCard";
import { useEntranceMotion } from "../../../ui/motion/useEntranceMotion";
import { useProgressAnimation } from "../../../ui/motion/useProgressAnimation";
import { MascotCoachCard, MascotInlineFrame } from "../../../ui/mascot";
import { useAppTheme } from "../../../ui/theme/ThemeProvider";
import { HomeCoachGuidance } from "../selectors/homeCoachSelectors";

type HomeHeroCardProps = {
  coachGuidance: HomeCoachGuidance;
  isGuest: boolean;
  learningDirectionLabel: string;
  nextStep: {
    badge: string;
    ctaLabel: string;
    supportingCopy: string;
  };
  nextStepTitle: string;
  onPressAuth: () => void;
  onPressNextStep: () => void;
  progressSummary: {
    completedLessons: number;
    totalLessons: number;
    completedUnits: number;
    totalUnits: number;
    totalXp: number;
  };
  sessionModeLabel: string;
};

export function HomeHeroCard({
  coachGuidance,
  isGuest,
  learningDirectionLabel,
  nextStep,
  nextStepTitle,
  onPressAuth,
  onPressNextStep,
  progressSummary,
  sessionModeLabel,
}: HomeHeroCardProps) {
  const { t } = useTranslation(["progress"]);
  const theme = useAppTheme();
  const styles = createStyles(theme);
  const heroMotion = useEntranceMotion({ scaleFrom: 0.985 });
  const lessonCompletionRatio =
    progressSummary.totalLessons > 0
      ? progressSummary.completedLessons / progressSummary.totalLessons
      : 0;
  const lessonProgressWidth = useProgressAnimation(lessonCompletionRatio);

  return (
    <Animated.View style={[styles.heroShell, heroMotion]} testID="home-hero-card">
      <View pointerEvents="none" style={styles.heroGlowPrimary} />
      <View pointerEvents="none" style={styles.heroGlowSecondary} />
      <View pointerEvents="none" style={styles.heroArc} />
      <View pointerEvents="none" style={styles.heroWave} />
      <View style={styles.heroHeaderRow}>
        <View style={styles.brandCluster}>
          <Text style={styles.heroEyebrow}>Mongolish</Text>
          <View style={styles.heroBadgePill}>
            <View style={styles.heroBadgeDot} />
            <Text style={styles.heroBadge} testID="home-next-step-badge">
              {nextStep.badge}
            </Text>
          </View>
          <Text style={styles.directionLabel} testID="home-learning-direction-label">
            {learningDirectionLabel}
          </Text>
        </View>
        <MascotInlineFrame
          intensity="medium"
          motionDelay={theme.motion.duration.quick}
          placement="corner"
          role="guide"
          size="hero"
          style={styles.mascotPeek}
          surface="home"
          testID="home-hero-mascot"
        />
      </View>
      <View style={styles.heroCopyRail}>
        <View style={styles.heroCopyFrame}>
          <View style={styles.heroAccentRule} />
          <Text style={styles.title} testID="home-next-step-title">
            {nextStepTitle}
          </Text>
          <Text style={styles.heroBody} testID="home-next-step-body">
            {nextStep.supportingCopy}
          </Text>
        </View>
      </View>
      <View style={styles.heroButtonStack}>
        <AppButton
          label={nextStep.ctaLabel}
          onPress={onPressNextStep}
          style={styles.primaryCta}
          testID="home-open-curriculum"
          variant="primary"
        />
        {isGuest ? (
          <AppButton
            label="Нэвтрэх эсвэл бүртгүүлэх"
            onPress={onPressAuth}
            style={styles.secondaryCta}
            testID="home-open-auth"
            variant="ghost"
          />
        ) : null}
      </View>
      <MascotCoachCard
        body={coachGuidance.body}
        eyebrow={coachGuidance.eyebrow}
        intensity={coachGuidance.intensity}
        role={coachGuidance.role}
        style={styles.coachCard}
        surface="home"
        testID="home-coach-card"
        title={coachGuidance.title}
      />
      <SurfaceCard depth="floating" style={styles.progressCard} testID="home-progress-summary">
        <SectionHeading
          description={sessionModeLabel}
          title={t("home.summaryTitle", {
            ns: "progress",
            defaultValue: "Ахицын тойм",
          })}
        />
        <Text style={styles.progressTitle} testID="home-progress-title">
          {t("home.summaryTitle", {
            ns: "progress",
            defaultValue: "Ахицын тойм",
          })}
        </Text>
        <View style={styles.progressTrack} testID="home-progress-track">
          <Animated.View
            style={[styles.progressFill, { width: lessonProgressWidth }]}
            testID="home-progress-fill"
          />
        </View>
        <View style={styles.metricGrid}>
          <View style={styles.metricTile}>
            <Text style={styles.metricLabel}>Lessons</Text>
            <Text style={styles.progressMetric} testID="home-progress-lessons">
              {t("home.lessonCompletion", {
                ns: "progress",
                completed: progressSummary.completedLessons,
                total: progressSummary.totalLessons,
                defaultValue: "Хичээл: {{completed}} / {{total}}",
              })}
            </Text>
          </View>
          <View style={styles.metricTile}>
            <Text style={styles.metricLabel}>Units</Text>
            <Text style={styles.progressMetric} testID="home-progress-units">
              {t("home.unitCompletion", {
                ns: "progress",
                completed: progressSummary.completedUnits,
                total: progressSummary.totalUnits,
                defaultValue: "Нэгж: {{completed}} / {{total}}",
              })}
            </Text>
          </View>
          <View style={styles.metricTile}>
            <Text style={styles.metricLabel}>XP</Text>
            <Text style={styles.progressMetric} testID="home-progress-xp">
              {t("home.totalXp", {
                ns: "progress",
                xp: progressSummary.totalXp,
                defaultValue: "Нийт XP: {{xp}}",
              })}
            </Text>
          </View>
        </View>
      </SurfaceCard>
    </Animated.View>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  StyleSheet.create({
    heroShell: {
      position: "relative",
      overflow: "hidden",
      borderRadius: theme.radius.xl,
      paddingHorizontal: theme.spacing.xl,
      paddingTop: theme.spacing.xxl,
      paddingBottom: theme.spacing.xl,
      backgroundColor: theme.colors.surface.emphasis,
      borderWidth: 1,
      borderColor: theme.colors.border.emphasis,
      gap: theme.spacing.md,
      ...theme.shadows.floating,
    },
    heroHeaderRow: {
      flexDirection: "row",
      alignItems: "flex-start",
      justifyContent: "space-between",
      gap: theme.spacing.md,
    },
    brandCluster: {
      flexShrink: 1,
      gap: theme.spacing.sm,
    },
    heroGlowPrimary: {
      position: "absolute",
      top: -30,
      right: -10,
      width: 170,
      height: 170,
      borderRadius: theme.radius.round,
      backgroundColor: theme.colors.decor.glow,
      opacity: 0.18,
    },
    heroGlowSecondary: {
      position: "absolute",
      top: 55,
      left: -35,
      width: 120,
      height: 120,
      borderRadius: theme.radius.round,
      backgroundColor: theme.colors.decor.sparkle,
      opacity: 0.12,
    },
    heroArc: {
      position: "absolute",
      top: -120,
      right: 30,
      width: 280,
      height: 280,
      borderRadius: theme.radius.round,
      borderWidth: 28,
      borderColor: theme.colors.decor.backdropAura,
      opacity: 0.08,
    },
    heroWave: {
      position: "absolute",
      left: -50,
      top: 150,
      width: 240,
      height: 140,
      borderRadius: 90,
      backgroundColor: theme.colors.decor.heroBottom,
      opacity: 0.08,
      transform: [{ rotate: "-15deg" }],
    },
    mascotPeek: {
      marginTop: -6,
      marginRight: -6,
    },
    heroEyebrow: {
      color: theme.colors.decor.sparkle,
      textTransform: "uppercase",
      ...theme.typography.eyebrow,
    },
    heroBadgePill: {
      alignSelf: "flex-start",
      flexDirection: "row",
      alignItems: "center",
      gap: theme.spacing.xs,
      borderRadius: theme.radius.pill,
      backgroundColor: "rgba(255, 249, 224, 0.12)",
      borderWidth: 1,
      borderColor: "rgba(255, 249, 224, 0.2)",
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: theme.spacing.xxs,
    },
    heroBadgeDot: {
      width: 8,
      height: 8,
      borderRadius: theme.radius.round,
      backgroundColor: theme.colors.reward.streak,
    },
    heroBadge: {
      color: theme.colors.decor.glow,
      ...theme.typography.caption,
    },
    directionLabel: {
      maxWidth: 260,
      color: theme.colors.background.canvas,
      ...theme.typography.caption,
    },
    heroCopyRail: {
      gap: theme.spacing.sm,
    },
    heroCopyFrame: {
      maxWidth: 292,
      gap: theme.spacing.sm,
    },
    heroAccentRule: {
      width: 64,
      height: 6,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.decor.glow,
      opacity: 0.9,
    },
    title: {
      color: theme.colors.text.inverse,
      ...theme.typography.title,
    },
    heroBody: {
      maxWidth: 288,
      color: theme.colors.background.canvas,
      ...theme.typography.body,
    },
    heroButtonStack: {
      gap: theme.spacing.sm,
    },
    primaryCta: {
      minHeight: 58,
      borderWidth: 2,
      borderColor: "rgba(255, 249, 224, 0.22)",
    },
    secondaryCta: {
      minHeight: 50,
      backgroundColor: "rgba(255, 249, 224, 0.14)",
      borderColor: "rgba(255, 249, 224, 0.24)",
    },
    progressCard: {
      marginTop: theme.spacing.sm,
      backgroundColor: theme.colors.background.canvas,
      borderColor: "rgba(12, 84, 102, 0.14)",
    },
    coachCard: {
      marginTop: theme.spacing.xs,
      backgroundColor: "rgba(255, 249, 224, 0.92)",
      borderColor: "rgba(255, 249, 224, 0.22)",
    },
    progressTrack: {
      height: 10,
      borderRadius: theme.radius.pill,
      overflow: "hidden",
      backgroundColor: theme.colors.background.chrome,
      borderWidth: 1,
      borderColor: theme.colors.border.subtle,
    },
    progressFill: {
      height: "100%",
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.reward.gem,
    },
    progressTitle: {
      color: theme.colors.text.primary,
      ...theme.typography.sectionTitle,
    },
    metricGrid: {
      gap: theme.spacing.sm,
    },
    metricTile: {
      borderRadius: theme.radius.md,
      backgroundColor: theme.colors.background.chrome,
      borderWidth: 1,
      borderColor: theme.colors.border.subtle,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
      gap: theme.spacing.xxs,
    },
    metricLabel: {
      color: theme.colors.text.tertiary,
      textTransform: "uppercase",
      ...theme.typography.eyebrow,
    },
    progressMetric: {
      color: theme.colors.text.primary,
      ...theme.typography.bodyStrong,
    },
  });
