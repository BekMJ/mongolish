import React from "react";
import { Pressable, StyleSheet, Text, View, ViewStyle } from "react-native";
import { appTheme } from "../../../ui/theme/tokens";

type TextProps = {
  children: React.ReactNode;
  testID?: string;
};

export function LessonPrompt({ children, testID }: TextProps) {
  return (
    <Text style={styles.prompt} testID={testID}>
      {children}
    </Text>
  );
}

export function LessonSupportCopy({ children, testID }: TextProps) {
  return (
    <Text style={styles.supportCopy} testID={testID}>
      {children}
    </Text>
  );
}

type AnswerSurfaceProps = {
  children: React.ReactNode;
  style?: ViewStyle;
  testID?: string;
};

export function LessonAnswerSurface({ children, style, testID }: AnswerSurfaceProps) {
  return (
    <View style={[styles.answerSurface, style]} testID={testID}>
      {children}
    </View>
  );
}

type ActionButtonProps = {
  label: string;
  onPress?: () => void;
  disabled?: boolean;
  testID?: string;
};

export function LessonPrimaryActionButton({
  label,
  onPress,
  disabled = false,
  testID,
}: ActionButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.primaryButton,
        disabled && styles.buttonDisabled,
        pressed && !disabled && styles.buttonPressed,
      ]}
      testID={testID}
    >
      <Text style={[styles.primaryButtonText, disabled && styles.buttonDisabledText]}>{label}</Text>
    </Pressable>
  );
}

export function LessonSecondaryActionButton({
  label,
  onPress,
  disabled = false,
  testID,
}: ActionButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.secondaryButton,
        disabled && styles.buttonDisabled,
        pressed && !disabled && styles.buttonPressed,
      ]}
      testID={testID}
    >
      <Text style={[styles.secondaryButtonText, disabled && styles.buttonDisabledText]}>{label}</Text>
    </Pressable>
  );
}

type ActionRowProps = {
  children: React.ReactNode;
  testID?: string;
};

export function LessonActionRow({ children, testID }: ActionRowProps) {
  return (
    <View style={styles.actionRow} testID={testID}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  prompt: {
    color: appTheme.colors.text.primary,
    letterSpacing: -0.2,
    ...appTheme.typography.sectionTitle,
  },
  supportCopy: {
    color: appTheme.colors.text.secondary,
    ...appTheme.typography.caption,
  },
  answerSurface: {
    borderRadius: appTheme.radius.lg,
    borderWidth: 1,
    borderColor: appTheme.colors.border.subtle,
    backgroundColor: appTheme.colors.background.canvas,
    paddingHorizontal: appTheme.spacing.md,
    paddingVertical: appTheme.spacing.md,
    ...appTheme.shadows.pressed,
  },
  actionRow: {
    flexDirection: "row",
    gap: appTheme.spacing.sm,
  },
  primaryButton: {
    minHeight: 52,
    borderRadius: appTheme.radius.pill,
    borderWidth: 1,
    borderBottomWidth: 3,
    borderColor: appTheme.colors.action.primaryPressed,
    backgroundColor: appTheme.colors.action.primary,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: appTheme.spacing.lg,
    flex: 1,
    ...appTheme.shadows.floating,
  },
  primaryButtonText: {
    color: appTheme.colors.text.inverse,
    ...appTheme.typography.button,
  },
  secondaryButton: {
    minHeight: 52,
    borderRadius: appTheme.radius.pill,
    borderWidth: 1,
    borderBottomWidth: 3,
    borderColor: appTheme.colors.border.strong,
    borderBottomColor: appTheme.colors.border.emphasis,
    backgroundColor: appTheme.colors.background.canvas,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: appTheme.spacing.lg,
    flex: 1,
  },
  secondaryButtonText: {
    color: appTheme.colors.text.primary,
    ...appTheme.typography.button,
  },
  buttonDisabled: {
    backgroundColor: appTheme.colors.action.disabled,
    borderColor: appTheme.colors.action.disabled,
    opacity: 1,
    ...appTheme.shadows.pressed,
  },
  buttonPressed: {
    opacity: 0.92,
    transform: [{ translateY: 2 }, { scale: 0.99 }],
    ...appTheme.shadows.pressed,
  },
  buttonDisabledText: {
    color: appTheme.colors.action.disabledText,
  },
});
