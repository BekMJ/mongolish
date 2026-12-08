export const mascotRoles = ["guide", "encourage", "caution", "celebrate"] as const;
export const mascotSurfaces = ["shared", "home", "onboarding", "lesson", "journey"] as const;
export const mascotIntensities = ["low", "medium", "high"] as const;
export const mascotMotionPresets = ["none", "subtle", "celebratory"] as const;
export const mascotExpressions = ["smile", "beam", "focused", "cheer"] as const;
export const mascotSizes = ["sm", "md", "lg", "hero"] as const;
export const mascotPoses = ["guide", "thinking", "correct", "incorrect", "celebrate", "peek"] as const;
export const mascotEmotions = ["calm", "curious", "confident", "concerned", "delighted"] as const;
export const mascotPlacements = ["inline", "coach", "corner", "feedback", "pathNode"] as const;
export const mascotLearningStates = [
  "idle",
  "peek",
  "listening",
  "speaking",
  "confused",
  "proud",
  "celebration",
] as const;

export type MascotRole = (typeof mascotRoles)[number];
export type MascotSurface = (typeof mascotSurfaces)[number];
export type MascotIntensity = (typeof mascotIntensities)[number];
export type MascotMotionPreset = (typeof mascotMotionPresets)[number];
export type MascotExpression = (typeof mascotExpressions)[number];
export type MascotSize = (typeof mascotSizes)[number];
export type MascotPose = (typeof mascotPoses)[number];
export type MascotEmotion = (typeof mascotEmotions)[number];
export type MascotPlacement = (typeof mascotPlacements)[number];
export type MascotLearningState = (typeof mascotLearningStates)[number];

export type MascotStateInput = {
  role: MascotRole;
  intensity?: MascotIntensity;
  surface?: MascotSurface;
  placement?: MascotPlacement;
  learningState?: MascotLearningState;
};

export type MascotResolvedState = {
  stateId: string;
  role: MascotRole;
  intensity: MascotIntensity;
  surface: MascotSurface;
  pose: MascotPose;
  emotion: MascotEmotion;
  placement: MascotPlacement;
  expression: MascotExpression;
  learningState: MascotLearningState;
  motionPreset: MascotMotionPreset;
  emphasis: "supporting" | "spotlight";
};

export type MascotVisualSpec = {
  auraColor: string;
  auraOpacity: number;
  portalFill: string;
  portalBorder: string;
  shellColor: string;
  highlightColor: string;
  outlineColor: string;
  eyeColor: string;
  accentColor: string;
  accentCount: number;
  cheekColor: string;
  antennaColor: string;
  armColor: string;
  eyeOffsetY: number;
  eyeScaleY: number;
  mouthCurve: "smile" | "beam" | "flat" | "cheer";
  mouthWidthRatio: number;
  mouthHeightRatio: number;
  browTilt: number;
  bodyTilt: number;
  armTilt: number;
  peekOffsetRatio: number;
  motionDistance: number;
  scaleFrom: number;
};
