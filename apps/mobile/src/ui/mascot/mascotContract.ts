import {
  MascotEmotion,
  MascotExpression,
  MascotIntensity,
  MascotLearningState,
  MascotMotionPreset,
  MascotPlacement,
  MascotPose,
  MascotResolvedState,
  MascotRole,
  MascotStateInput,
  MascotSurface,
} from "./types";
import {
  clampMascotIntensity,
  isMascotRoleAllowed,
  resolveMascotEmphasis,
} from "./mascotToneGuidelines";

const defaultIntensityByRole: Record<MascotRole, MascotIntensity> = {
  guide: "low",
  encourage: "medium",
  caution: "medium",
  celebrate: "medium",
};

const expressionByRole: Record<MascotRole, Record<MascotIntensity, MascotExpression>> = {
  guide: {
    low: "smile",
    medium: "smile",
    high: "beam",
  },
  encourage: {
    low: "smile",
    medium: "beam",
    high: "beam",
  },
  caution: {
    low: "focused",
    medium: "focused",
    high: "focused",
  },
  celebrate: {
    low: "beam",
    medium: "cheer",
    high: "cheer",
  },
};

const motionPresetByRole: Record<MascotRole, Record<MascotIntensity, MascotMotionPreset>> = {
  guide: {
    low: "none",
    medium: "subtle",
    high: "subtle",
  },
  encourage: {
    low: "subtle",
    medium: "subtle",
    high: "celebratory",
  },
  caution: {
    low: "none",
    medium: "subtle",
    high: "subtle",
  },
  celebrate: {
    low: "subtle",
    medium: "celebratory",
    high: "celebratory",
  },
};

const poseByRole: Record<MascotRole, Record<MascotIntensity, MascotPose>> = {
  guide: {
    low: "guide",
    medium: "guide",
    high: "peek",
  },
  encourage: {
    low: "thinking",
    medium: "correct",
    high: "correct",
  },
  caution: {
    low: "incorrect",
    medium: "incorrect",
    high: "incorrect",
  },
  celebrate: {
    low: "correct",
    medium: "celebrate",
    high: "celebrate",
  },
};

const emotionByRole: Record<MascotRole, Record<MascotIntensity, MascotEmotion>> = {
  guide: {
    low: "calm",
    medium: "curious",
    high: "curious",
  },
  encourage: {
    low: "curious",
    medium: "confident",
    high: "delighted",
  },
  caution: {
    low: "concerned",
    medium: "concerned",
    high: "concerned",
  },
  celebrate: {
    low: "confident",
    medium: "delighted",
    high: "delighted",
  },
};

const defaultPlacementBySurface: Record<MascotSurface, MascotPlacement> = {
  shared: "inline",
  home: "inline",
  onboarding: "coach",
  lesson: "feedback",
  journey: "pathNode",
};

const learningStateOverrides: Record<
  MascotLearningState,
  Partial<{
    role: MascotRole;
    intensity: MascotIntensity;
    pose: MascotPose;
    emotion: MascotEmotion;
    expression: MascotExpression;
    motionPreset: MascotMotionPreset;
    placement: MascotPlacement;
  }>
> = {
  idle: {},
  peek: {
    role: "guide",
    intensity: "high",
    pose: "peek",
    emotion: "curious",
    expression: "beam",
    motionPreset: "subtle",
    placement: "corner",
  },
  listening: {
    role: "guide",
    intensity: "medium",
    pose: "thinking",
    emotion: "curious",
    expression: "focused",
    motionPreset: "subtle",
  },
  speaking: {
    role: "encourage",
    intensity: "medium",
    pose: "correct",
    emotion: "confident",
    expression: "beam",
    motionPreset: "subtle",
  },
  confused: {
    role: "caution",
    intensity: "medium",
    pose: "incorrect",
    emotion: "concerned",
    expression: "focused",
    motionPreset: "subtle",
  },
  proud: {
    role: "encourage",
    intensity: "high",
    pose: "correct",
    emotion: "delighted",
    expression: "beam",
    motionPreset: "celebratory",
  },
  celebration: {
    role: "celebrate",
    intensity: "high",
    pose: "celebrate",
    emotion: "delighted",
    expression: "cheer",
    motionPreset: "celebratory",
  },
};

export function resolveMascotState({
  role,
  intensity,
  surface = "shared",
  placement,
  learningState = "idle",
}: MascotStateInput): MascotResolvedState {
  const learningOverride = learningStateOverrides[learningState];
  const requestedRole = learningOverride.role ?? role;
  const requestedIntensity = learningOverride.intensity ?? intensity ?? defaultIntensityByRole[requestedRole];
  const normalizedRole = isMascotRoleAllowed(requestedRole, surface) ? requestedRole : "guide";
  const normalizedIntensity = clampMascotIntensity(requestedIntensity, surface as MascotSurface);
  const normalizedPlacement = placement ?? learningOverride.placement ?? defaultPlacementBySurface[surface];
  const basePose = poseByRole[normalizedRole][normalizedIntensity];
  const pose =
    learningOverride.pose ??
    (normalizedPlacement === "corner" && normalizedRole === "guide" ? "peek" : basePose);

  return {
    stateId:
      learningState === "idle"
        ? `${normalizedRole}-${normalizedIntensity}-${surface}`
        : `${learningState}-${normalizedIntensity}-${surface}`,
    role: normalizedRole,
    intensity: normalizedIntensity,
    surface,
    pose,
    emotion: learningOverride.emotion ?? emotionByRole[normalizedRole][normalizedIntensity],
    placement: normalizedPlacement,
    expression: learningOverride.expression ?? expressionByRole[normalizedRole][normalizedIntensity],
    learningState,
    motionPreset: learningOverride.motionPreset ?? motionPresetByRole[normalizedRole][normalizedIntensity],
    emphasis: resolveMascotEmphasis(surface),
  };
}
