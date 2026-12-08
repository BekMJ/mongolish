import { appTheme } from "../ui/theme/tokens";
import { getMascotVisualSpec } from "../ui/mascot/mascotAssetRegistry";
import { resolveMascotState } from "../ui/mascot/mascotContract";
import {
  mascotEmotions,
  mascotIntensities,
  mascotLearningStates,
  mascotPlacements,
  mascotPoses,
  mascotRoles,
} from "../ui/mascot/types";

describe("Phase 20 mascot contract", () => {
  it("resolves a semantic mascot state with stable defaults", () => {
    const state = resolveMascotState({
      role: "guide",
      surface: "home",
    });

    expect(state.stateId).toBe("guide-low-home");
    expect(state.pose).toBe("guide");
    expect(state.emotion).toBe("calm");
    expect(state.placement).toBe("inline");
    expect(state.expression).toBe("smile");
    expect(state.emphasis).toBe("spotlight");
  });

  it("exposes the learning-state mascot contract for coaching moments", () => {
    expect(mascotLearningStates).toEqual([
      "idle",
      "peek",
      "listening",
      "speaking",
      "confused",
      "proud",
      "celebration",
    ]);
  });

  it("exposes the mascot v2 pose, emotion, and placement contract", () => {
    expect(mascotPoses).toContain("peek");
    expect(mascotPoses).toContain("incorrect");
    expect(mascotEmotions).toContain("concerned");
    expect(mascotPlacements).toContain("corner");
    expect(mascotPlacements).toContain("feedback");
  });

  it("resolves corner peeking and feedback states for screen-specific reactions", () => {
    const homePeek = resolveMascotState({
      placement: "corner",
      role: "guide",
      surface: "home",
    });
    const retryFeedback = resolveMascotState({
      role: "caution",
      surface: "lesson",
    });

    expect(homePeek.pose).toBe("peek");
    expect(homePeek.placement).toBe("corner");
    expect(retryFeedback.pose).toBe("incorrect");
    expect(retryFeedback.emotion).toBe("concerned");
    expect(retryFeedback.placement).toBe("feedback");
  });

  it("resolves audio, speaking, mistake, and reward learning states", () => {
    const listening = resolveMascotState({
      learningState: "listening",
      role: "guide",
      surface: "lesson",
    });
    const speaking = resolveMascotState({
      learningState: "speaking",
      role: "guide",
      surface: "lesson",
    });
    const confused = resolveMascotState({
      learningState: "confused",
      role: "guide",
      surface: "lesson",
    });
    const celebration = resolveMascotState({
      learningState: "celebration",
      role: "guide",
      surface: "journey",
    });

    expect(listening.stateId).toBe("listening-medium-lesson");
    expect(listening.pose).toBe("thinking");
    expect(listening.expression).toBe("focused");
    expect(speaking.role).toBe("encourage");
    expect(speaking.emotion).toBe("confident");
    expect(confused.role).toBe("caution");
    expect(confused.pose).toBe("incorrect");
    expect(celebration.role).toBe("celebrate");
    expect(celebration.motionPreset).toBe("celebratory");
  });

  it("clamps celebrate intensity on restrained surfaces", () => {
    const state = resolveMascotState({
      role: "celebrate",
      intensity: "high",
      surface: "home",
    });

    expect(state.intensity).toBe("medium");
    expect(state.motionPreset).toBe("celebratory");
  });

  it("keeps high-intensity celebration available on journey surfaces", () => {
    const state = resolveMascotState({
      role: "celebrate",
      intensity: "high",
      surface: "journey",
    });

    expect(state.intensity).toBe("high");
    expect(state.expression).toBe("cheer");
  });

  it("maps every mascot role to a renderable visual spec", () => {
    mascotRoles.forEach((role) => {
      const state = resolveMascotState({
        role,
        intensity: mascotIntensities[1],
        surface: "shared",
      });
      const visualSpec = getMascotVisualSpec(appTheme, state);

      expect(visualSpec.shellColor).toBe(appTheme.colors.mascot.shell);
      expect(visualSpec.outlineColor).toBe(appTheme.colors.mascot.outline);
      expect(visualSpec.eyeColor).toBe(appTheme.colors.mascot.eye);
      expect(visualSpec.portalFill).toContain("rgba");
      expect(visualSpec.cheekColor).toBe(appTheme.colors.mascot.cheek);
      expect(visualSpec.antennaColor).toBe(appTheme.colors.mascot.antenna);
    });
  });
});
