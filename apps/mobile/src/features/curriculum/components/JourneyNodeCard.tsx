import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import { SurfaceCard } from "../../../ui/components/SurfaceCard";
import { useMotionPreset } from "../../../ui/motion/useMotionPreset";
import { usePressFeedback } from "../../../ui/motion/usePressFeedback";
import { useAppTheme } from "../../../ui/theme/ThemeProvider";
import type { JourneyNode } from "../progression/pathJourneyModel";

type JourneyNodeCardProps = {
  align?: "left" | "right";
  onPress?: () => void;
  statusLabel: string;
  testID?: string;
  title: string;
  typeLabel: string;
  node: JourneyNode;
};

export function JourneyNodeCard({
  align = "left",
  node,
  onPress,
  statusLabel,
  testID,
  title,
  typeLabel,
}: JourneyNodeCardProps) {
  const theme = useAppTheme();
  const styles = createStyles(theme);
  const isLocked = node.state === "locked";
  const isCurrent = node.state === "current";
  const isCompleted = node.state === "completed";
  const pressFeedback = usePressFeedback({ disabled: isLocked, pressedOpacity: 0.96 });
  const unlockPulse = useMotionPreset("pathUnlockPulse", { active: isCurrent });

  return (
    <Pressable
      accessibilityRole="button"
      disabled={isLocked}
      onPress={onPress}
      onPressIn={pressFeedback.onPressIn}
      onPressOut={pressFeedback.onPressOut}
      style={[styles.pressable, align === "right" ? styles.alignRight : styles.alignLeft]}
      testID={testID}
    >
      <Animated.View style={[unlockPulse, pressFeedback.animatedStyle]}>
        <SurfaceCard
          depth={isCurrent ? "floating" : "card"}
          padding="compact"
          style={[
            styles.card,
            isLocked && styles.cardLocked,
            isCurrent && styles.cardCurrent,
            isCompleted && styles.cardCompleted,
          ]}
          variant={isCurrent ? "accent" : "primary"}
        >
          <View
            style={[
              styles.stateRail,
              isLocked && styles.stateRailLocked,
              isCurrent && styles.stateRailCurrent,
              isCompleted && styles.stateRailCompleted,
            ]}
            testID={testID ? `journey-state-rail-${testID}` : undefined}
          />
          <View style={styles.headerRow}>
            <View
              style={[
                styles.indexBadge,
                isLocked && styles.indexBadgeLocked,
                isCurrent && styles.indexBadgeCurrent,
                isCompleted && styles.indexBadgeCompleted,
              ]}
              testID={testID ? `${testID}-index` : undefined}
            >
              <Text style={[styles.indexLabel, isLocked && styles.indexLabelLocked]}>
                {node.pathOrder}
              </Text>
            </View>
            <View style={styles.badgeGroup}>
              <Text style={styles.typeLabel}>{typeLabel}</Text>
              {node.isPlacementEntry ? <Text style={styles.placementBadge}>START</Text> : null}
            </View>
          </View>
          <Text style={[styles.title, isLocked && styles.titleLocked]}>{title}</Text>
          <Text style={[styles.statusLabel, isCurrent && styles.statusCurrent]}>{statusLabel}</Text>
        </SurfaceCard>
      </Animated.View>
    </Pressable>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  StyleSheet.create({
    pressable: {
      width: "82%",
    },
    alignLeft: {
      alignSelf: "flex-start",
    },
    alignRight: {
      alignSelf: "flex-end",
    },
    card: {
      gap: theme.spacing.xs,
      overflow: "hidden",
    },
    cardLocked: {
      opacity: 0.72,
    },
    cardCurrent: {
      borderColor: theme.colors.path.current,
    },
    cardCompleted: {
      backgroundColor: theme.colors.surface.secondary,
      borderColor: "rgba(47, 165, 114, 0.28)",
    },
    stateRail: {
      position: "absolute",
      top: 0,
      right: 0,
      bottom: 0,
      width: 6,
      backgroundColor: theme.colors.path.connector,
      opacity: 0.82,
    },
    stateRailLocked: {
      backgroundColor: theme.colors.path.locked,
    },
    stateRailCurrent: {
      backgroundColor: theme.colors.path.current,
    },
    stateRailCompleted: {
      backgroundColor: theme.colors.path.completed,
    },
    headerRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    indexBadge: {
      width: 34,
      height: 34,
      borderRadius: theme.radius.round,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme.colors.action.secondary,
    },
    indexBadgeLocked: {
      backgroundColor: theme.colors.path.locked,
    },
    indexBadgeCurrent: {
      backgroundColor: theme.colors.path.current,
    },
    indexBadgeCompleted: {
      backgroundColor: theme.colors.path.completed,
    },
    indexLabel: {
      color: theme.colors.text.inverse,
      ...theme.typography.bodyStrong,
    },
    indexLabelLocked: {
      color: theme.colors.action.disabledText,
    },
    badgeGroup: {
      flexDirection: "row",
      alignItems: "center",
      gap: theme.spacing.xs,
    },
    typeLabel: {
      color: theme.colors.text.accent,
      textTransform: "uppercase",
      ...theme.typography.eyebrow,
    },
    placementBadge: {
      color: theme.colors.reward.xp,
      ...theme.typography.eyebrow,
    },
    title: {
      color: theme.colors.text.primary,
      ...theme.typography.bodyStrong,
    },
    titleLocked: {
      color: theme.colors.text.tertiary,
    },
    statusLabel: {
      color: theme.colors.text.secondary,
      ...theme.typography.caption,
    },
    statusCurrent: {
      color: theme.colors.text.accent,
    },
  });
