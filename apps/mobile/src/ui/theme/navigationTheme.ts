import { Theme } from "@react-navigation/native";
import { Platform } from "react-native";
import { AppTheme } from "./tokens";

export const buildNavigationTheme = (theme: AppTheme): Theme => ({
  dark: false,
  colors: {
    primary: theme.colors.action.primary,
    background: theme.colors.background.canvas,
    card: theme.colors.background.chrome,
    text: theme.colors.text.primary,
    border: theme.colors.border.subtle,
    notification: theme.colors.status.notification,
  },
  fonts: Platform.select({
    web: {
      regular: {
        fontFamily: '"Trebuchet MS", "Gill Sans", "Avenir Next", sans-serif',
        fontWeight: "400",
      },
      medium: {
        fontFamily: '"Trebuchet MS", "Gill Sans", "Avenir Next", sans-serif',
        fontWeight: "500",
      },
      bold: {
        fontFamily: '"Trebuchet MS", "Gill Sans", "Avenir Next", sans-serif',
        fontWeight: "600",
      },
      heavy: {
        fontFamily: '"Trebuchet MS", "Gill Sans", "Avenir Next", sans-serif',
        fontWeight: "700",
      },
    },
    ios: {
      regular: {
        fontFamily: "System",
        fontWeight: "400",
      },
      medium: {
        fontFamily: "System",
        fontWeight: "500",
      },
      bold: {
        fontFamily: "System",
        fontWeight: "600",
      },
      heavy: {
        fontFamily: "System",
        fontWeight: "700",
      },
    },
    default: {
      regular: {
        fontFamily: "sans-serif",
        fontWeight: "normal",
      },
      medium: {
        fontFamily: "sans-serif-medium",
        fontWeight: "normal",
      },
      bold: {
        fontFamily: "sans-serif",
        fontWeight: "600",
      },
      heavy: {
        fontFamily: "sans-serif",
        fontWeight: "700",
      },
    },
  }),
});
