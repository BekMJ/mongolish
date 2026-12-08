import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { useAppTheme } from "../../../ui/theme/ThemeProvider";
import type { HomeRewardSummary } from "../selectors/homeRewardSelectors";

type HomeResourceBarProps = {
  rewardSummary: HomeRewardSummary;
};

export function HomeResourceBar({ rewardSummary }: HomeResourceBarProps) {
  const { t } = useTranslation("progress");
  const theme = useAppTheme();
  const styles = createStyles(theme);

  const resources = [
    {
      label: t("home.resourceXp", { defaultValue: "XP" }),
      tone: "xp" as const,
      value: String(rewardSummary.xp),
      testID: "home-resource-xp",
    },
    {
      label: t("home.resourceHearts", { defaultValue: "Hearts" }),
      tone: "heart" as const,
      value: `${rewardSummary.hearts}/${rewardSummary.maxHearts}`,
      testID: "home-resource-hearts",
    },
    {
      label: t("home.resourceGems", { defaultValue: "Gems" }),
      tone: "gem" as const,
      value: String(rewardSummary.gems),
      testID: "home-resource-gems",
    },
    {
      label: t("home.resourceStreak", { defaultValue: "Streak" }),
      tone: "streak" as const,
      value: String(rewardSummary.streakDays),
      testID: "home-resource-streak",
    },
  ];

  return (
    <View accessibilityRole="summary" style={styles.container} testID="home-resource-bar">
      {resources.map((resource) => (
        <View
          key={resource.testID}
          style={[styles.resourcePill, styles[`${resource.tone}Pill`]]}
          testID={resource.testID}
        >
          <View style={[styles.resourceDot, styles[`${resource.tone}Dot`]]} />
          <Text style={styles.value}>{resource.value}</Text>
          <Text style={styles.label}>{resource.label}</Text>
        </View>
      ))}
    </View>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  StyleSheet.create({
    container: {
      flexDirection: "row",
      gap: theme.spacing.xs,
    },
    resourcePill: {
      flex: 1,
      minHeight: 58,
      borderRadius: theme.radius.lg,
      borderWidth: 1,
      borderColor: "rgba(255, 255, 255, 0.45)",
      backgroundColor: "rgba(255, 255, 255, 0.82)",
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: theme.spacing.xs,
      justifyContent: "center",
      position: "relative",
      ...theme.shadows.card,
    },
    xpPill: {
      borderColor: "rgba(245, 182, 66, 0.28)",
    },
    heartPill: {
      borderColor: "rgba(242, 95, 131, 0.28)",
    },
    gemPill: {
      borderColor: "rgba(71, 184, 255, 0.28)",
    },
    streakPill: {
      borderColor: "rgba(255, 138, 61, 0.28)",
    },
    resourceDot: {
      position: "absolute",
      top: theme.spacing.xs,
      right: theme.spacing.xs,
      width: 7,
      height: 7,
      borderRadius: theme.radius.round,
    },
    xpDot: {
      backgroundColor: theme.colors.reward.xp,
    },
    heartDot: {
      backgroundColor: theme.colors.reward.heart,
    },
    gemDot: {
      backgroundColor: theme.colors.reward.gem,
    },
    streakDot: {
      backgroundColor: theme.colors.reward.streak,
    },
    value: {
      ...theme.typography.bodyStrong,
      color: theme.colors.text.primary,
      textAlign: "center",
    },
    label: {
      ...theme.typography.caption,
      color: theme.colors.text.secondary,
      textAlign: "center",
      marginTop: 2,
    },
  });
