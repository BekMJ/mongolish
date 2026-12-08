import React from "react";
import renderer, { act } from "react-test-renderer";
import { AccessibilityInfo, Text } from "react-native";
import { ThemeProvider } from "../ui/theme/ThemeProvider";
import { buildAppStackScreenOptions } from "../ui/navigation/AppStackHeader";
import {
  resolveAppMotionPreferences,
  useMotionPreferences,
} from "../ui/motion/useMotionPreferences";
import { appTheme } from "../ui/theme/tokens";

function MotionProbe() {
  const motion = useMotionPreferences();

  return (
    <Text testID="motion-probe">
      {JSON.stringify({
        reduceMotionEnabled: motion.reduceMotionEnabled,
        animation: motion.navigation.animation,
        animationDuration: motion.navigation.animationDuration,
        pressScale: motion.scales.press,
        transitionDuration: motion.durations.transition,
      })}
    </Text>
  );
}

describe("Phase 15 motion settings contract", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("resolves standard motion tokens and shared navigation defaults", () => {
    const motion = resolveAppMotionPreferences(appTheme, false);
    const options = buildAppStackScreenOptions(appTheme, motion);

    expect(motion.allowsMotion).toBe(true);
    expect(motion.navigation.animation).toBe("fade");
    expect(motion.navigation.animationDuration).toBe(appTheme.motion.duration.transition);
    expect(motion.scales.press).toBe(appTheme.motion.scale.press);
    expect(options.animation).toBe("fade");
    expect(options.animationDuration).toBe(appTheme.motion.duration.transition);
  });

  it("collapses non-essential motion when reduced motion is enabled", () => {
    const motion = resolveAppMotionPreferences(appTheme, true);
    const options = buildAppStackScreenOptions(appTheme, motion);

    expect(motion.allowsMotion).toBe(false);
    expect(motion.navigation.animation).toBe("none");
    expect(motion.navigation.animationDuration).toBe(0);
    expect(motion.scales.press).toBe(1);
    expect(motion.durations.transition).toBe(0);
    expect(options.animation).toBe("none");
    expect(options.animationDuration).toBe(0);
  });

  it("hydrates reduced-motion preferences from AccessibilityInfo", async () => {
    const addEventListener = jest
      .spyOn(AccessibilityInfo, "addEventListener")
      .mockReturnValue({ remove: jest.fn() } as never);

    jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(true);

    let tree: renderer.ReactTestRenderer;

    await act(async () => {
      tree = renderer.create(
        <ThemeProvider>
          <MotionProbe />
        </ThemeProvider>
      );
    });
    await act(async () => undefined);

    const payload = JSON.parse(tree!.root.findByProps({ testID: "motion-probe" }).props.children);

    expect(payload.reduceMotionEnabled).toBe(true);
    expect(payload.animation).toBe("none");
    expect(payload.transitionDuration).toBe(0);
    expect(addEventListener).toHaveBeenCalledWith("reduceMotionChanged", expect.any(Function));

    act(() => {
      tree!.unmount();
    });
  });
});
