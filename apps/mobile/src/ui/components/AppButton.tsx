import {
  Animated,
  Pressable,
  PressableProps,
  StyleProp,
  StyleSheet,
  Text,
  TextStyle,
  ViewStyle,
} from "react-native";
import { usePressFeedback } from "../motion/usePressFeedback";
import { useAppTheme } from "../theme/ThemeProvider";
import { AppTheme } from "../theme/tokens";

export type AppButtonVariant = "primary" | "secondary" | "ghost";

type AppButtonProps = Omit<PressableProps, "style"> & {
  block?: boolean;
  label: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  variant?: AppButtonVariant;
};

type ResolvedAppButtonStyles = {
  container: Array<ViewStyle | false | null | undefined>;
  label: Array<TextStyle | false | null | undefined>;
};

export function AppButton({
  block = true,
  disabled = false,
  label,
  style,
  testID,
  variant = "primary",
  ...pressableProps
}: AppButtonProps) {
  const theme = useAppTheme();
  const isDisabled = Boolean(disabled);
  const isBlock = Boolean(block);
  const pressFeedback = usePressFeedback({ disabled: isDisabled });
  const { onPressIn, onPressOut, ...restPressableProps } = pressableProps;

  return (
    <Animated.View style={[isBlock && styles.blockWrapper, pressFeedback.animatedStyle, style]}>
      <Pressable
        accessibilityRole="button"
        disabled={isDisabled}
        onPressIn={(event) => {
          pressFeedback.onPressIn();
          onPressIn?.(event);
        }}
        onPressOut={(event) => {
          pressFeedback.onPressOut();
          onPressOut?.(event);
        }}
        style={({ pressed }) =>
          resolveAppButtonStyles(theme, {
            block: isBlock,
            disabled: isDisabled,
            pressed,
            variant,
          }).container
        }
        testID={testID}
        {...restPressableProps}
      >
        <Text
          style={
            resolveAppButtonStyles(theme, {
              block: isBlock,
              disabled: isDisabled,
              pressed: false,
              variant,
            }).label
          }
        >
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

export const resolveAppButtonStyles = (
  theme: AppTheme,
  {
    block,
    disabled,
    pressed,
    variant,
  }: {
    block: boolean;
    disabled: boolean;
    pressed: boolean;
    variant: AppButtonVariant;
  }
): ResolvedAppButtonStyles => {
  const styles = createStyles(theme);

  return {
    container: [
      styles.base,
      block && styles.block,
      styles[`${variant}Button`],
      pressed && styles[`${variant}Pressed`],
      disabled && styles.disabledButton,
    ],
    label: [
      styles.label,
      styles[`${variant}Label`],
      disabled && styles.disabledLabel,
    ],
  };
};

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    base: {
      minHeight: 54,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
      borderRadius: theme.radius.pill,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderBottomWidth: 3,
    },
    block: {
      width: "100%",
    },
    primaryButton: {
      backgroundColor: theme.colors.action.primary,
      borderColor: theme.colors.action.primaryPressed,
      ...theme.shadows.floating,
    },
    primaryPressed: {
      backgroundColor: theme.colors.action.primaryPressed,
      borderColor: theme.colors.action.primaryPressed,
      transform: [{ translateY: 2 }],
      ...theme.shadows.pressed,
    },
    secondaryButton: {
      backgroundColor: theme.colors.action.secondary,
      borderColor: theme.colors.action.secondaryPressed,
      ...theme.shadows.floating,
    },
    secondaryPressed: {
      backgroundColor: theme.colors.action.secondaryPressed,
      borderColor: theme.colors.action.secondaryPressed,
      transform: [{ translateY: 2 }],
      ...theme.shadows.pressed,
    },
    ghostButton: {
      backgroundColor: theme.colors.background.canvas,
      borderColor: theme.colors.border.strong,
      borderBottomColor: theme.colors.border.emphasis,
    },
    ghostPressed: {
      backgroundColor: theme.colors.background.chrome,
      borderColor: theme.colors.border.strong,
    },
    disabledButton: {
      backgroundColor: theme.colors.action.disabled,
      borderColor: theme.colors.action.disabled,
      transform: [{ translateY: 0 }],
      ...theme.shadows.pressed,
    },
    label: {
      ...theme.typography.button,
    },
    primaryLabel: {
      color: theme.colors.text.inverse,
    },
    secondaryLabel: {
      color: theme.colors.text.inverse,
    },
    ghostLabel: {
      color: theme.colors.text.primary,
    },
    disabledLabel: {
      color: theme.colors.action.disabledText,
    },
  });

const styles = StyleSheet.create({
  blockWrapper: {
    width: "100%",
  },
});
