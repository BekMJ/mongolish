import { ReactNode } from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { useAppTheme } from "../theme/ThemeProvider";

export type SurfaceCardVariant = "primary" | "secondary" | "accent" | "emphasis";
export type SurfaceCardDepth = "card" | "floating" | "flat";
export type SurfaceCardPadding = "comfortable" | "compact";

type SurfaceCardProps = {
  children: ReactNode;
  depth?: SurfaceCardDepth;
  padding?: SurfaceCardPadding;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  variant?: SurfaceCardVariant;
};

export function SurfaceCard({
  children,
  depth = "card",
  padding = "comfortable",
  style,
  testID,
  variant = "primary",
}: SurfaceCardProps) {
  const theme = useAppTheme();
  const styles = createStyles(theme);

  return (
    <View
      style={[
        styles.base,
        styles[`${variant}Card`],
        padding === "compact" ? styles.compactPadding : styles.comfortablePadding,
        depth === "floating" ? styles.floatingCard : depth === "flat" ? styles.flatCard : styles.cardShadow,
        style,
      ]}
      testID={testID}
    >
      {children}
    </View>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  StyleSheet.create({
    base: {
      width: "100%",
      borderRadius: theme.radius.lg,
      borderWidth: 1,
      gap: theme.spacing.sm,
    },
    comfortablePadding: {
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.lg,
    },
    compactPadding: {
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.md,
    },
    primaryCard: {
      backgroundColor: theme.colors.surface.primary,
      borderColor: theme.colors.border.subtle,
    },
    secondaryCard: {
      backgroundColor: theme.colors.surface.secondary,
      borderColor: theme.colors.border.subtle,
    },
    accentCard: {
      backgroundColor: theme.colors.surface.accentSoft,
      borderColor: theme.colors.surface.accent,
    },
    emphasisCard: {
      backgroundColor: theme.colors.surface.emphasis,
      borderColor: theme.colors.border.emphasis,
    },
    cardShadow: {
      ...theme.shadows.card,
    },
    floatingCard: {
      ...theme.shadows.floating,
    },
    flatCard: {
      ...theme.shadows.pressed,
    },
  });
