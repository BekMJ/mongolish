import { Pressable, StyleSheet, Text, View } from "react-native";
import { useAppTheme } from "../../../ui/theme/ThemeProvider";

type HomeDestinationRailItem = {
  detail: string;
  label: string;
  onPress: () => void;
  testID: string;
  tone?: "accent" | "neutral";
};

type HomeDestinationRailProps = {
  items: HomeDestinationRailItem[];
};

export function HomeDestinationRail({ items }: HomeDestinationRailProps) {
  const theme = useAppTheme();
  const styles = createStyles(theme);

  return (
    <View style={styles.rail} testID="home-destination-rail">
      {items.map((item) => (
        <Pressable
          accessibilityRole="button"
          key={item.testID}
          onPress={item.onPress}
          style={({ pressed }) => [
            styles.card,
            item.tone === "accent" ? styles.cardAccent : styles.cardNeutral,
            pressed && styles.cardPressed,
          ]}
          testID={item.testID}
        >
          <Text style={styles.label}>{item.label}</Text>
          <Text style={styles.detail}>{item.detail}</Text>
          <View style={styles.arrowBadge}>
            <Text style={styles.arrowText}>→</Text>
          </View>
        </Pressable>
      ))}
    </View>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  StyleSheet.create({
    rail: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: theme.spacing.sm,
    },
    card: {
      flexGrow: 1,
      flexBasis: 150,
      minHeight: 110,
      borderRadius: theme.radius.lg,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.md,
      borderWidth: 1,
      gap: theme.spacing.xs,
      ...theme.shadows.card,
    },
    cardNeutral: {
      backgroundColor: theme.colors.background.chrome,
      borderColor: theme.colors.border.subtle,
    },
    cardAccent: {
      backgroundColor: theme.colors.surface.accentSoft,
      borderColor: theme.colors.surface.accent,
    },
    cardPressed: {
      opacity: 0.86,
      transform: [{ scale: 0.98 }],
    },
    label: {
      color: theme.colors.text.accent,
      ...theme.typography.eyebrow,
    },
    detail: {
      flex: 1,
      color: theme.colors.text.primary,
      ...theme.typography.bodyStrong,
    },
    arrowBadge: {
      alignSelf: "flex-start",
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.background.canvas,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: theme.spacing.xxs,
    },
    arrowText: {
      color: theme.colors.action.secondary,
      ...theme.typography.caption,
    },
  });
