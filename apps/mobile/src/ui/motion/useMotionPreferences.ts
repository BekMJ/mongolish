import { createContext, useContext } from "react";
import { NativeStackNavigationOptions } from "@react-navigation/native-stack";
import { AppTheme } from "../theme/tokens";

export type AppMotionPreferences = {
  reduceMotionEnabled: boolean;
  allowsMotion: boolean;
  durations: {
    instant: number;
    quick: number;
    standard: number;
    emphasis: number;
    transition: number;
  };
  distances: {
    pressLift: number;
    entrance: number;
    emphasis: number;
  };
  scales: {
    press: number;
    emphasis: number;
  };
  navigation: Pick<NativeStackNavigationOptions, "animation" | "animationDuration">;
};

export const MotionPreferencesContext = createContext<AppMotionPreferences | null>(null);

export const resolveAppMotionPreferences = (
  theme: AppTheme,
  reduceMotionEnabled: boolean
): AppMotionPreferences => ({
  reduceMotionEnabled,
  allowsMotion: !reduceMotionEnabled,
  durations: {
    instant: theme.motion.duration.instant,
    quick: reduceMotionEnabled ? theme.motion.duration.instant : theme.motion.duration.quick,
    standard: reduceMotionEnabled ? theme.motion.duration.instant : theme.motion.duration.standard,
    emphasis: reduceMotionEnabled ? theme.motion.duration.instant : theme.motion.duration.emphasis,
    transition: reduceMotionEnabled ? theme.motion.duration.instant : theme.motion.duration.transition,
  },
  distances: {
    pressLift: reduceMotionEnabled ? 0 : theme.motion.distance.pressLift,
    entrance: reduceMotionEnabled ? 0 : theme.motion.distance.entrance,
    emphasis: reduceMotionEnabled ? 0 : theme.motion.distance.emphasis,
  },
  scales: {
    press: reduceMotionEnabled ? 1 : theme.motion.scale.press,
    emphasis: reduceMotionEnabled ? 1 : theme.motion.scale.emphasis,
  },
  navigation: reduceMotionEnabled
    ? {
        animation: "none",
        animationDuration: theme.motion.duration.instant,
      }
    : {
        animation: "fade",
        animationDuration: theme.motion.duration.transition,
      },
});

export function useMotionPreferences(): AppMotionPreferences {
  const value = useContext(MotionPreferencesContext);

  if (!value) {
    throw new Error("useMotionPreferences must be used within MotionProvider");
  }

  return value;
}
