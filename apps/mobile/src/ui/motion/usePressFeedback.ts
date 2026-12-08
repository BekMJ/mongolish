import { useRef } from "react";
import { Animated, Easing } from "react-native";
import { useMotionPreferences } from "./useMotionPreferences";

type UsePressFeedbackOptions = {
  disabled?: boolean;
  pressedOpacity?: number;
};

export function usePressFeedback({
  disabled = false,
  pressedOpacity = 0.94,
}: UsePressFeedbackOptions) {
  const motion = useMotionPreferences();
  const scale = useRef(new Animated.Value(1)).current;
  const translateY = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(1)).current;

  const animateTo = (pressed: boolean) => {
    const allowsMotion = motion.allowsMotion && !disabled;

    Animated.parallel([
      Animated.timing(scale, {
        duration: motion.durations.quick,
        easing: Easing.out(Easing.quad),
        toValue: allowsMotion && pressed ? motion.scales.press : 1,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        duration: motion.durations.quick,
        easing: Easing.out(Easing.quad),
        toValue: allowsMotion && pressed ? motion.distances.pressLift : 0,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        duration: motion.durations.quick,
        easing: Easing.out(Easing.quad),
        toValue: allowsMotion && pressed ? pressedOpacity : 1,
        useNativeDriver: true,
      }),
    ]).start();
  };

  return {
    animatedStyle: {
      opacity,
      transform: [{ scale }, { translateY }],
    },
    onPressIn: () => animateTo(true),
    onPressOut: () => animateTo(false),
  };
}
