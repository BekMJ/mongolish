import { useState } from "react";
import { Pressable, StyleSheet, Text, View, ViewStyle } from "react-native";
import {
  DualScriptText,
  MongolianScriptDisplayMode,
  normalizeDualScriptText,
} from "../types/scriptPresentation";
import { useAppTheme } from "../../../ui/theme/ThemeProvider";

type Props = {
  mode: MongolianScriptDisplayMode;
  text: DualScriptText;
  style?: ViewStyle;
  testID?: string;
};

export function ScriptText({ mode, text, style, testID = "script-text" }: Props) {
  const theme = useAppTheme();
  const styles = createStyles(theme);
  const normalizedText = normalizeDualScriptText(text);
  const [isSecondaryVisible, setSecondaryVisible] = useState(mode === "dual_script");
  const showRomanization =
    mode === "dual_script" || mode === "romanized_primary" || (mode === "romanization_on_tap" && isSecondaryVisible);
  const showCyrillic = mode !== "romanized_primary" || isSecondaryVisible;
  const accessibilityLabel = showRomanization
    ? `${normalizedText.cyrillic}. ${normalizedText.romanized}`
    : normalizedText.cyrillic;

  return (
    <View
      accessibilityLabel={accessibilityLabel}
      accessible
      style={[styles.container, style]}
      testID={testID}
    >
      {mode === "romanized_primary" ? (
        <Text style={styles.romanizedPrimary} testID={`${testID}-romanized`}>
          {normalizedText.romanized}
        </Text>
      ) : null}
      {showCyrillic ? (
        <Text style={mode === "romanized_primary" ? styles.cyrillicSecondary : styles.cyrillic} testID={`${testID}-cyrillic`}>
          {normalizedText.cyrillic}
        </Text>
      ) : null}
      {showRomanization && mode !== "romanized_primary" ? (
        <Text style={styles.romanized} testID={`${testID}-romanized`}>
          {normalizedText.romanized}
        </Text>
      ) : null}
      {mode === "romanization_on_tap" || mode === "romanized_primary" ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => setSecondaryVisible((current) => !current)}
          style={({ pressed }) => [styles.toggle, pressed && styles.togglePressed]}
          testID={mode === "romanized_primary" ? `${testID}-cyrillic-toggle` : `${testID}-romanized-toggle`}
        >
          <Text style={styles.toggleText}>
            {mode === "romanized_primary"
              ? isSecondaryVisible ? "Hide Cyrillic" : "Show Cyrillic"
              : isSecondaryVisible ? "Hide romanization" : "Show romanization"}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  StyleSheet.create({
    container: {
      gap: theme.spacing.xxs,
    },
    cyrillic: {
      color: theme.colors.text.primary,
      ...theme.typography.bodyStrong,
    },
    cyrillicSecondary: {
      color: theme.colors.text.tertiary,
      ...theme.typography.caption,
    },
    romanized: {
      color: theme.colors.text.secondary,
      ...theme.typography.caption,
    },
    romanizedPrimary: {
      color: theme.colors.text.primary,
      ...theme.typography.bodyStrong,
    },
    toggle: {
      alignSelf: "flex-start",
      borderRadius: theme.radius.pill,
      borderWidth: 1,
      borderColor: theme.colors.border.subtle,
      backgroundColor: theme.colors.surface.secondary,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: theme.spacing.xxs,
    },
    togglePressed: {
      backgroundColor: theme.colors.action.chipPressed,
    },
    toggleText: {
      color: theme.colors.text.accent,
      ...theme.typography.caption,
    },
  });
