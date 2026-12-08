import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { usePressFeedback } from "../motion/usePressFeedback";
import { useAppTheme } from "../theme/ThemeProvider";

type AppBackButtonProps = {
  canGoBack?: boolean;
  onPress?: () => void;
  testID?: string;
  tintColor?: string;
};

export function AppBackButton({
  canGoBack = true,
  onPress,
  testID = "app-back-button",
  tintColor,
}: AppBackButtonProps) {
  const { t } = useTranslation("common");
  const theme = useAppTheme();
  const styles = createStyles(theme, tintColor ?? theme.colors.action.secondary);
  const pressFeedback = usePressFeedback({ disabled: !canGoBack || !onPress, pressedOpacity: 0.9 });
  const label = t("navigation.back", { defaultValue: "Back" });

  if (!canGoBack || !onPress) {
    return null;
  }

  return (
    <Animated.View style={pressFeedback.animatedStyle}>
      <Pressable
        accessibilityLabel={label}
        accessibilityRole="button"
        onPress={onPress}
        onPressIn={pressFeedback.onPressIn}
        onPressOut={pressFeedback.onPressOut}
        style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
        testID={testID}
      >
        <View style={styles.chevronOrb}>
          <Text style={styles.chevron}>‹</Text>
        </View>
        <Text style={styles.label}>{label}</Text>
      </Pressable>
    </Animated.View>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>, tintColor: string) =>
  StyleSheet.create({
    button: {
      minHeight: 44,
      flexDirection: "row",
      alignItems: "center",
      gap: theme.spacing.xs,
      paddingVertical: theme.spacing.xs,
      paddingRight: theme.spacing.sm,
    },
    buttonPressed: {
      opacity: 0.86,
    },
    chevronOrb: {
      width: 40,
      height: 40,
      borderRadius: theme.radius.pill,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme.colors.surface.secondary,
      borderWidth: 1,
      borderColor: theme.colors.border.strong,
      ...theme.shadows.pressed,
    },
    chevron: {
      color: tintColor,
      fontSize: 22,
      lineHeight: 22,
      fontWeight: "700",
      marginTop: -2,
    },
    label: {
      color: tintColor,
      ...theme.typography.caption,
    },
  });
