import { useEffect, useMemo, useRef } from "react";
import { Animated, Easing } from "react-native";
import { useMotionPreferences } from "./useMotionPreferences";

export function useProgressAnimation(progress: number) {
  const motion = useMotionPreferences();
  const value = useRef(new Animated.Value(motion.allowsMotion ? 0 : progress)).current;
  const clampedProgress = Math.max(0, Math.min(1, progress));

  useEffect(() => {
    if (!motion.allowsMotion) {
      value.setValue(clampedProgress);
      return;
    }

    const animation = Animated.timing(value, {
      duration: motion.durations.emphasis,
      easing: Easing.out(Easing.cubic),
      toValue: clampedProgress,
      useNativeDriver: false,
    });

    animation.start();

    return () => {
      animation.stop();
    };
  }, [clampedProgress, motion.allowsMotion, motion.durations.emphasis, value]);

  return useMemo(
    () =>
      value.interpolate({
        inputRange: [0, 1],
        outputRange: ["0%", "100%"],
      }),
    [value]
  );
}
