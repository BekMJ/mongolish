import { useEffect, useMemo, useRef } from "react";
import { Animated, Easing } from "react-native";
import { useMotionPreferences } from "./useMotionPreferences";

type UseEntranceMotionOptions = {
  delay?: number;
  distance?: number;
  disabled?: boolean;
  scaleFrom?: number;
};

export function useEntranceMotion({
  delay = 0,
  distance,
  disabled = false,
  scaleFrom = 0.99,
}: UseEntranceMotionOptions = {}) {
  const motion = useMotionPreferences();
  const shouldAnimate = motion.allowsMotion && !disabled;
  const opacity = useRef(new Animated.Value(shouldAnimate ? 0 : 1)).current;
  const translateY = useRef(
    new Animated.Value(shouldAnimate ? distance ?? motion.distances.entrance : 0)
  ).current;
  const scale = useRef(new Animated.Value(shouldAnimate ? scaleFrom : 1)).current;

  useEffect(() => {
    if (!shouldAnimate) {
      opacity.setValue(1);
      translateY.setValue(0);
      scale.setValue(1);
      return;
    }

    opacity.setValue(0);
    translateY.setValue(distance ?? motion.distances.entrance);
    scale.setValue(scaleFrom);

    const animation = Animated.parallel([
      Animated.timing(opacity, {
        delay,
        duration: motion.durations.standard,
        easing: Easing.out(Easing.cubic),
        toValue: 1,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        delay,
        duration: motion.durations.standard,
        easing: Easing.out(Easing.cubic),
        toValue: 0,
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        delay,
        duration: motion.durations.emphasis,
        easing: Easing.out(Easing.cubic),
        toValue: 1,
        useNativeDriver: true,
      }),
    ]);

    animation.start();

    return () => {
      animation.stop();
    };
  }, [
    delay,
    distance,
    disabled,
    motion.distances.entrance,
    motion.durations.emphasis,
    motion.durations.standard,
    opacity,
    scale,
    scaleFrom,
    shouldAnimate,
    translateY,
  ]);

  return useMemo(
    () => ({
      opacity,
      transform: [{ translateY }, { scale }],
    }),
    [opacity, scale, translateY]
  );
}
