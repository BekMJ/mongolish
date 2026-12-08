import { MascotIntensity, MascotRole, MascotSurface } from "./types";

type MascotSurfaceGuideline = {
  allowedRoles: MascotRole[];
  maxIntensity: MascotIntensity;
  emphasis: "supporting" | "spotlight";
};

const intensityRank: Record<MascotIntensity, number> = {
  low: 0,
  medium: 1,
  high: 2,
};

export const mascotToneGuidelines: Record<MascotSurface, MascotSurfaceGuideline> = {
  shared: {
    allowedRoles: ["guide", "encourage", "caution", "celebrate"],
    maxIntensity: "medium",
    emphasis: "supporting",
  },
  home: {
    allowedRoles: ["guide", "encourage", "caution", "celebrate"],
    maxIntensity: "medium",
    emphasis: "spotlight",
  },
  onboarding: {
    allowedRoles: ["guide", "encourage", "caution"],
    maxIntensity: "medium",
    emphasis: "supporting",
  },
  lesson: {
    allowedRoles: ["guide", "encourage", "caution", "celebrate"],
    maxIntensity: "high",
    emphasis: "supporting",
  },
  journey: {
    allowedRoles: ["guide", "encourage", "caution", "celebrate"],
    maxIntensity: "high",
    emphasis: "supporting",
  },
};

export function clampMascotIntensity(
  requested: MascotIntensity,
  surface: MascotSurface
): MascotIntensity {
  const maxIntensity = mascotToneGuidelines[surface].maxIntensity;

  return intensityRank[requested] > intensityRank[maxIntensity] ? maxIntensity : requested;
}

export function isMascotRoleAllowed(role: MascotRole, surface: MascotSurface) {
  return mascotToneGuidelines[surface].allowedRoles.includes(role);
}

export function resolveMascotEmphasis(surface: MascotSurface) {
  return mascotToneGuidelines[surface].emphasis;
}
