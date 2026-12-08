import { StyleSheet, Text, View } from "react-native";
import { AppButton, type AppButtonVariant } from "./AppButton";
import { SurfaceCard } from "./SurfaceCard";
import { useAppTheme } from "../theme/ThemeProvider";

export type SyncStatusCardTone = "neutral" | "success" | "warning" | "danger";

type SyncStatusCardProps = {
  actionDisabled?: boolean;
  actionLabel?: string | null;
  badgeLabel: string;
  body: string;
  eyebrow?: string;
  meta?: string | null;
  onPressAction?: () => void;
  testID?: string;
  title: string;
  tone?: SyncStatusCardTone;
};

const resolveActionVariant = (tone: SyncStatusCardTone): AppButtonVariant => {
  if (tone === "danger") {
    return "primary";
  }

  if (tone === "warning") {
    return "secondary";
  }

  return "ghost";
};

export function SyncStatusCard({
  actionDisabled = false,
  actionLabel = null,
  badgeLabel,
  body,
  eyebrow,
  meta = null,
  onPressAction,
  testID,
  title,
  tone = "neutral",
}: SyncStatusCardProps) {
  const theme = useAppTheme();
  const styles = createStyles(theme);
  const toneColor =
    tone === "success"
      ? theme.colors.status.success
      : tone === "warning"
        ? theme.colors.status.warning
        : tone === "danger"
          ? theme.colors.status.danger
          : theme.colors.status.info;

  return (
    <SurfaceCard
      depth="card"
      style={[styles.card, { borderColor: toneColor }]}
      testID={testID}
      variant={tone === "success" ? "secondary" : tone === "warning" ? "accent" : "primary"}
    >
      <View style={styles.headerRow}>
        <View style={styles.headerCopy}>
          {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
          <Text style={styles.title} testID={testID ? `${testID}-title` : undefined}>
            {title}
          </Text>
        </View>
        <View style={[styles.badge, { borderColor: toneColor }]}>
          <View style={[styles.badgeDot, { backgroundColor: toneColor }]} />
          <Text style={styles.badgeLabel} testID={testID ? `${testID}-badge` : undefined}>
            {badgeLabel}
          </Text>
        </View>
      </View>
      <Text style={styles.body} testID={testID ? `${testID}-body` : undefined}>
        {body}
      </Text>
      {meta ? (
        <Text style={styles.meta} testID={testID ? `${testID}-meta` : undefined}>
          {meta}
        </Text>
      ) : null}
      {actionLabel && onPressAction ? (
        <View style={styles.actionRow}>
          <AppButton
            block={false}
            disabled={actionDisabled}
            label={actionLabel}
            onPress={onPressAction}
            testID={testID ? `${testID}-action` : undefined}
            variant={resolveActionVariant(tone)}
          />
        </View>
      ) : null}
    </SurfaceCard>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  StyleSheet.create({
    card: {
      gap: theme.spacing.sm,
    },
    headerRow: {
      flexDirection: "row",
      alignItems: "flex-start",
      justifyContent: "space-between",
      gap: theme.spacing.sm,
    },
    headerCopy: {
      flex: 1,
      gap: theme.spacing.xs,
    },
    eyebrow: {
      color: theme.colors.text.accent,
      textTransform: "uppercase",
      ...theme.typography.eyebrow,
    },
    title: {
      color: theme.colors.text.primary,
      ...theme.typography.sectionTitle,
    },
    badge: {
      flexDirection: "row",
      alignItems: "center",
      gap: theme.spacing.xs,
      borderWidth: 1,
      borderRadius: theme.radius.pill,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: theme.spacing.xs,
      backgroundColor: theme.colors.background.canvas,
    },
    badgeDot: {
      width: 8,
      height: 8,
      borderRadius: theme.radius.round,
    },
    badgeLabel: {
      color: theme.colors.text.primary,
      ...theme.typography.caption,
    },
    body: {
      color: theme.colors.text.secondary,
      ...theme.typography.body,
    },
    meta: {
      color: theme.colors.text.tertiary,
      ...theme.typography.caption,
    },
    actionRow: {
      flexDirection: "row",
      justifyContent: "flex-start",
    },
  });
