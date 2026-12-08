import { AppTheme } from "../theme/tokens";
import { MascotResolvedState, MascotVisualSpec } from "./types";

export function getMascotVisualSpec(
  theme: AppTheme,
  state: MascotResolvedState
): MascotVisualSpec {
  const base: MascotVisualSpec = {
    auraColor: theme.colors.decor.glow,
    auraOpacity: 0.14,
    portalFill: "rgba(255, 249, 224, 0.16)",
    portalBorder: "rgba(255, 249, 224, 0.32)",
    shellColor: theme.colors.mascot.shell,
    highlightColor: theme.colors.mascot.highlight,
    outlineColor: theme.colors.mascot.outline,
    eyeColor: theme.colors.mascot.eye,
    accentColor: theme.colors.decor.sparkle,
    accentCount: 0,
    cheekColor: theme.colors.mascot.cheek,
    antennaColor: theme.colors.mascot.antenna,
    armColor: theme.colors.mascot.arm,
    eyeOffsetY: 0,
    eyeScaleY: 1,
    mouthCurve: "smile",
    mouthWidthRatio: 0.28,
    mouthHeightRatio: 0.16,
    browTilt: 0,
    bodyTilt: 0,
    armTilt: 0,
    peekOffsetRatio: 0,
    motionDistance: 12,
    scaleFrom: 0.96,
  };

  if (state.learningState === "listening") {
    return {
      ...base,
      accentColor: theme.colors.reward.gem,
      accentCount: 2,
      auraColor: theme.colors.reward.gem,
      auraOpacity: 0.14,
      eyeScaleY: 0.9,
      mouthCurve: "smile",
      mouthWidthRatio: 0.24,
      armTilt: 6,
      bodyTilt: -2,
      motionDistance: 10,
      scaleFrom: 0.97,
    };
  }

  if (state.learningState === "speaking") {
    return {
      ...base,
      accentColor: theme.colors.action.primary,
      accentCount: 2,
      auraColor: theme.colors.action.primary,
      auraOpacity: 0.16,
      mouthCurve: "beam",
      mouthWidthRatio: 0.32,
      mouthHeightRatio: 0.18,
      armTilt: -12,
      bodyTilt: 2,
      motionDistance: 12,
      scaleFrom: 0.96,
    };
  }

  if (state.role === "encourage") {
    return {
      ...base,
      accentColor: theme.colors.status.success,
      accentCount: state.intensity === "high" ? 3 : 2,
      auraOpacity: state.intensity === "low" ? 0.14 : 0.18,
      mouthCurve: "smile",
      mouthWidthRatio: 0.3,
      armTilt: -10,
      motionDistance: state.intensity === "high" ? 16 : 12,
      scaleFrom: 0.95,
    };
  }

  if (state.role === "caution") {
    return {
      ...base,
      accentColor: theme.colors.status.warning,
      accentCount: 1,
      auraColor: theme.colors.status.warning,
      auraOpacity: 0.1,
      eyeOffsetY: 2,
      eyeScaleY: 0.82,
      mouthCurve: "flat",
      mouthWidthRatio: 0.24,
      mouthHeightRatio: 0.08,
      browTilt: 16,
      bodyTilt: -3,
      armTilt: 12,
      motionDistance: 8,
      scaleFrom: 0.985,
    };
  }

  if (state.role === "celebrate") {
    return {
      ...base,
      accentColor: theme.colors.status.notification,
      accentCount: state.intensity === "high" ? 4 : 3,
      auraColor: theme.colors.status.notification,
      auraOpacity: state.intensity === "high" ? 0.24 : 0.2,
      mouthCurve: "cheer",
      mouthWidthRatio: 0.34,
      mouthHeightRatio: 0.18,
      armTilt: -18,
      bodyTilt: 4,
      motionDistance: 18,
      scaleFrom: 0.93,
    };
  }

  const guideSpec: MascotVisualSpec = {
    ...base,
    accentColor: theme.colors.action.primary,
    accentCount: state.intensity === "high" ? 2 : 1,
    auraColor: state.surface === "home" ? theme.colors.decor.glow : theme.colors.decor.backdropAura,
    auraOpacity: state.surface === "home" ? 0.16 : 0.12,
    mouthCurve: state.intensity === "high" ? "beam" : "smile",
    mouthWidthRatio: state.intensity === "high" ? 0.3 : 0.26,
    motionDistance: state.motionPreset === "none" ? 0 : 12,
    scaleFrom: state.motionPreset === "none" ? 1 : 0.96,
  };

  if (state.pose === "peek" || state.placement === "corner") {
    return {
      ...guideSpec,
      accentCount: state.intensity === "low" ? 1 : 2,
      auraOpacity: 0.18,
      bodyTilt: -5,
      armTilt: -16,
      peekOffsetRatio: 0.12,
      motionDistance: 10,
      scaleFrom: 0.94,
    };
  }

  return guideSpec;
}
