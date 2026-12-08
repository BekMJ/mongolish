import { resolveMotionPresetConfig } from "../ui/motion/useMotionPreset";
import { resolveAppMotionPreferences } from "../ui/motion/useMotionPreferences";
import { appTheme } from "../ui/theme/tokens";

describe("motion presets", () => {
  it("disables animated motion under reduced motion preferences", () => {
    const motion = resolveAppMotionPreferences(appTheme, true);
    const config = resolveMotionPresetConfig("mascotBob", motion);

    expect(config.disabled).toBe(true);
    expect(config.distance).toBe(0);
    expect(config.scaleFrom).toBe(1);
    expect(config.loops).toBe(false);
  });

  it("keeps path unlock pulse subtle when motion is allowed", () => {
    const motion = resolveAppMotionPreferences(appTheme, false);
    const config = resolveMotionPresetConfig("pathUnlockPulse", motion);

    expect(config.disabled).toBe(false);
    expect(config.scaleTo).toBeLessThanOrEqual(1.03);
    expect(config.distance).toBe(motion.distances.entrance);
  });
});
