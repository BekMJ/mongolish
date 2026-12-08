import { Animated, Pressable, PressableProps, StyleSheet, Text, TextStyle, ViewStyle } from "react-native";
import { usePressFeedback } from "../motion/usePressFeedback";
import { useAppTheme } from "../theme/ThemeProvider";
import { AppTheme } from "../theme/tokens";

type StateChipProps = Omit<PressableProps, "style"> & {
  disabled?: boolean;
  label: string;
  selected?: boolean;
  testID?: string;
};

type ResolvedStateChipStyles = {
  container: Array<ViewStyle | false | null | undefined>;
  label: Array<TextStyle | false | null | undefined>;
};

export function StateChip({
  disabled = false,
  label,
  selected = false,
  testID,
  ...pressableProps
}: StateChipProps) {
  const theme = useAppTheme();
  const pressFeedback = usePressFeedback({ disabled });
  const { onPressIn, onPressOut, ...restPressableProps } = pressableProps;

  return (
    <Animated.View style={pressFeedback.animatedStyle}>
      <Pressable
        accessibilityRole="button"
        disabled={disabled}
        onPressIn={(event) => {
          pressFeedback.onPressIn();
          onPressIn?.(event);
        }}
        onPressOut={(event) => {
          pressFeedback.onPressOut();
          onPressOut?.(event);
        }}
        style={({ pressed }) => resolveStateChipStyles(theme, { disabled, pressed, selected }).container}
        testID={testID}
        {...restPressableProps}
      >
        <Text style={resolveStateChipStyles(theme, { disabled, pressed: false, selected }).label}>{label}</Text>
      </Pressable>
    </Animated.View>
  );
}

export const resolveStateChipStyles = (
  theme: AppTheme,
  {
    disabled,
    pressed,
    selected,
  }: {
    disabled: boolean;
    pressed: boolean;
    selected: boolean;
  }
): ResolvedStateChipStyles => {
  const styles = createStyles(theme);

  return {
    container: [
      styles.base,
      selected ? styles.selectedChip : styles.idleChip,
      pressed && (selected ? styles.selectedPressed : styles.idlePressed),
      disabled && styles.disabledChip,
    ],
    label: [
      styles.label,
      selected ? styles.selectedLabel : styles.idleLabel,
      disabled && styles.disabledLabel,
    ],
  };
};

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    base: {
      minHeight: 40,
      minWidth: 44,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
      borderRadius: theme.radius.pill,
      borderWidth: 1,
      alignItems: "center",
      justifyContent: "center",
    },
    idleChip: {
      backgroundColor: theme.colors.action.chip,
      borderColor: theme.colors.border.subtle,
    },
    idlePressed: {
      backgroundColor: theme.colors.action.chipPressed,
      borderColor: theme.colors.border.strong,
    },
    selectedChip: {
      backgroundColor: theme.colors.action.chipSelected,
      borderColor: theme.colors.action.chipSelected,
      ...theme.shadows.card,
    },
    selectedPressed: {
      backgroundColor: theme.colors.action.chipSelectedPressed,
      borderColor: theme.colors.action.chipSelectedPressed,
      transform: [{ translateY: 1 }],
      ...theme.shadows.pressed,
    },
    disabledChip: {
      backgroundColor: theme.colors.action.disabled,
      borderColor: theme.colors.action.disabled,
      ...theme.shadows.pressed,
    },
    label: {
      ...theme.typography.chip,
    },
    idleLabel: {
      color: theme.colors.text.primary,
    },
    selectedLabel: {
      color: theme.colors.text.inverse,
    },
    disabledLabel: {
      color: theme.colors.action.disabledText,
    },
  });
