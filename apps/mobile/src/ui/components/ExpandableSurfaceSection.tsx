import { ReactNode, useState } from "react";
import { Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from "react-native";
import { SurfaceCard, SurfaceCardVariant } from "./SurfaceCard";
import { useAppTheme } from "../theme/ThemeProvider";

type ExpandableSurfaceSectionProps = {
  badgeLabel?: string;
  children?: ReactNode;
  collapsedLabel?: string;
  defaultExpanded?: boolean;
  detailTestID?: string;
  disabled?: boolean;
  eyebrow?: string;
  eyebrowTestID?: string;
  expandedLabel?: string;
  headerAccessory?: ReactNode;
  style?: StyleProp<ViewStyle>;
  summary: ReactNode;
  summaryTestID?: string;
  testID?: string;
  title: string;
  titleTestID?: string;
  toggleTestID?: string;
  variant?: SurfaceCardVariant;
};

export function ExpandableSurfaceSection({
  badgeLabel,
  children,
  collapsedLabel = "Дэлгэрэнгүй",
  defaultExpanded = false,
  detailTestID,
  disabled = false,
  eyebrow,
  eyebrowTestID,
  expandedLabel = "Хураах",
  headerAccessory,
  style,
  summary,
  summaryTestID,
  testID,
  title,
  titleTestID,
  toggleTestID,
  variant = "primary",
}: ExpandableSurfaceSectionProps) {
  const theme = useAppTheme();
  const styles = createStyles(theme);
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const hasDetail = children !== undefined && children !== null;

  return (
    <SurfaceCard style={[styles.card, style]} testID={testID} variant={variant}>
      <View style={styles.headerRow}>
        <View style={styles.headerCopy}>
          {eyebrow ? (
            <Text style={styles.eyebrow} testID={eyebrowTestID}>
              {eyebrow}
            </Text>
          ) : null}
          <Text style={styles.title} testID={titleTestID}>
            {title}
          </Text>
        </View>
        <View style={styles.headerRight}>
          {headerAccessory}
          {badgeLabel ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{badgeLabel}</Text>
            </View>
          ) : null}
        </View>
      </View>

      <View style={styles.summary} testID={summaryTestID}>
        {summary}
      </View>

      {hasDetail ? (
        <>
          <Pressable
            accessibilityRole="button"
            disabled={disabled}
            onPress={() => setIsExpanded((current) => !current)}
            style={({ pressed }) => [
              styles.toggle,
              pressed && !disabled && styles.togglePressed,
              disabled && styles.toggleDisabled,
            ]}
            testID={toggleTestID}
          >
            <Text style={[styles.toggleLabel, disabled && styles.toggleLabelDisabled]}>
              {isExpanded ? expandedLabel : collapsedLabel}
            </Text>
            <Text style={[styles.toggleGlyph, disabled && styles.toggleLabelDisabled]}>
              {isExpanded ? "−" : "+"}
            </Text>
          </Pressable>
          {isExpanded ? (
            <View style={styles.detail} testID={detailTestID}>
              {children}
            </View>
          ) : null}
        </>
      ) : null}
    </SurfaceCard>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  StyleSheet.create({
    card: {
      gap: theme.spacing.md,
    },
    headerRow: {
      flexDirection: "row",
      alignItems: "flex-start",
      justifyContent: "space-between",
      gap: theme.spacing.md,
    },
    headerCopy: {
      flex: 1,
      gap: theme.spacing.xs,
    },
    headerRight: {
      flexDirection: "row",
      alignItems: "center",
      gap: theme.spacing.sm,
      flexWrap: "wrap",
      justifyContent: "flex-end",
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
      alignSelf: "flex-start",
      borderRadius: theme.radius.pill,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: theme.spacing.xs,
      borderWidth: 1,
      backgroundColor: theme.colors.background.chrome,
      borderColor: theme.colors.border.subtle,
    },
    badgeText: {
      color: theme.colors.text.primary,
      ...theme.typography.caption,
    },
    summary: {
      gap: theme.spacing.sm,
    },
    toggle: {
      minHeight: 42,
      borderRadius: theme.radius.pill,
      borderWidth: 1,
      borderColor: theme.colors.border.subtle,
      backgroundColor: "rgba(255, 255, 255, 0.12)",
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: theme.spacing.sm,
    },
    togglePressed: {
      backgroundColor: theme.colors.background.chrome,
      borderColor: theme.colors.border.strong,
    },
    toggleDisabled: {
      opacity: 0.6,
    },
    toggleLabel: {
      color: theme.colors.text.primary,
      ...theme.typography.button,
      fontSize: 14,
    },
    toggleGlyph: {
      color: theme.colors.text.accent,
      ...theme.typography.sectionTitle,
      lineHeight: 18,
    },
    toggleLabelDisabled: {
      color: theme.colors.text.tertiary,
    },
    detail: {
      gap: theme.spacing.md,
      paddingTop: theme.spacing.xs,
    },
  });
