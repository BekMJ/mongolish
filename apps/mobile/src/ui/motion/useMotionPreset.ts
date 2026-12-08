import { useEffect, useMemo, useRef } from "react";
import { Animated, Easing, ViewStyle } from "react-native";
import { AppMotionPreferences, useMotionPreferences } from "./useMotionPreferences";

export const appMotionPresetNames = [
  "mascotBob",
  "mascotPeek",
  "correctPop",
  "incorrectShake",
  "pathUnlockPulse",
  "rewardBurst",
] as const;

export type AppMotionPresetName = (typeof appMotionPresetNames)[number];

export type MotionPresetConfig = {
  disabled: boolean;
  duration: number;
  distance: number;
  scaleFrom: number;
  scaleTo: number;
  loops: boolean;
};

export function resolveMotionPresetConfig(
  name: AppMotionPresetName,
  motion: AppMotionPreferences,
  active = true
): MotionPresetConfig {
  if (!active || motion.reduceMotionEnabled) {
    return {
      disabled: true,
      duration: motion.durations.instant,
      distance: 0,
      scaleFrom: 1,
      scaleTo: 1,
      loops: false,
    };
  }

  const base = {
    disabled: false,
    duration: motion.durations.standard,
    distance: motion.distances.entrance,
    scaleFrom: 0.98,
    scaleTo: 1,
    loops: false,
  };

  switch (name) {
    case "mascotBob":
      return {
        ...base,
        duration: motion.durations.emphasis,
        distance: 4,
        loops: true,
      };
    case "mascotPeek":
      return {
        ...base,
        duration: motion.durations.emphasis,
        distance: 10,
        scaleFrom: 0.94,
      };
    case "correctPop":
      return {
        ...base,
        duration: motion.durations.quick,
        scaleFrom: 0.96,
        scaleTo: 1.04,
      };
    case "incorrectShake":
      return {
        ...base,
        duration: motion.durations.quick,
        distance: 6,
      };
    case "pathUnlockPulse":
      return {
        ...base,
        duration: motion.durations.emphasis,
        scaleFrom: 1,
        scaleTo: 1.025,
      };
    case "rewardBurst":
      return {
        ...base,
        duration: motion.durations.emphasis,
        scaleFrom: 0.92,
        scaleTo: 1.08,
      };
  }
}

export function useMotionPreset(
  name: AppMotionPresetName,
  options: {
    active?: boolean;
    delay?: number;
  } = {}
): Animated.WithAnimatedObject<ViewStyle> {
  const motion = useMotionPreferences();
  const value = useRef(new Animated.Value(0)).current;
  const config = useMemo(
    () => resolveMotionPresetConfig(name, motion, options.active ?? true),
    [motion, name, options.active]
  );

  useEffect(() => {
    value.stopAnimation();

    if (config.disabled) {
      value.setValue(1);
      return;
    }

    value.setValue(0);

    const timing = (toValue: number) =>
      Animated.timing(value, {
        delay: toValue === 1 ? options.delay ?? 0 : 0,
        duration: config.duration,
        easing: Easing.out(Easing.cubic),
        toValue,
        useNativeDriver: true,
      });

    const animation =
      config.loops && name === "mascotBob"
        ? Animated.loop(Animated.sequence([timing(1), timing(0)]))
        : Animated.sequence([timing(1), timing(0)]);

    animation.start();

    return () => {
      animation.stop();
    };
  }, [config, name, options.delay, value]);

  if (name === "incorrectShake") {
    return {
      transform: [
        {
          translateX: value.interpolate({
            inputRange: [0, 0.25, 0.5, 0.75, 1],
            outputRange: [0, -config.distance, config.distance, -config.distance * 0.35, 0],
          }),
        },
      ],
    };
  }

  if (name === "mascotBob") {
    return {
      transform: [
        {
          translateY: value.interpolate({
            inputRange: [0, 1],
            outputRange: [0, -config.distance],
          }),
        },
      ],
    };
  }

  if (name === "mascotPeek") {
    return {
      opacity: value.interpolate({
        inputRange: [0, 1],
        outputRange: [0.9, 1],
      }),
      transform: [
        {
          translateY: value.interpolate({
            inputRange: [0, 1],
            outputRange: [config.distance, 0],
          }),
        },
        {
          scale: value.interpolate({
            inputRange: [0, 1],
            outputRange: [config.scaleFrom, 1],
          }),
        },
      ],
    };
  }

  return {
    opacity: value.interpolate({
      inputRange: [0, 1],
      outputRange: [0.96, 1],
    }),
    transform: [
      {
        scale: value.interpolate({
          inputRange: [0, 1],
          outputRange: [config.scaleFrom, config.scaleTo],
        }),
      },
    ],
  };
}
