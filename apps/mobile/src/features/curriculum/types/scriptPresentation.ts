export const MONGOLIAN_SCRIPT_DISPLAY_MODES = [
  "cyrillic_only",
  "dual_script",
  "romanized_primary",
  "romanization_on_tap",
] as const;

export type MongolianScriptDisplayMode = (typeof MONGOLIAN_SCRIPT_DISPLAY_MODES)[number];
export const MONGOLIAN_SCRIPT_LEVELS = ["beginner", "intermediate", "advanced"] as const;

export type MongolianScriptLevel = (typeof MONGOLIAN_SCRIPT_LEVELS)[number];

export type DualScriptText = {
  cyrillic: string;
  romanized: string;
  audioAssetId?: string | null;
  meaningKey?: string | null;
};

export type ScriptTransitionPreset = {
  beginner: MongolianScriptDisplayMode;
  intermediate: MongolianScriptDisplayMode;
  advanced: MongolianScriptDisplayMode;
};

export type DualScriptCourseContract = {
  sourceLanguage: "english";
  targetLanguage: "mongolian";
  courseModel: "single_course_progressive_support";
  displayModes: readonly MongolianScriptDisplayMode[];
  transitionPreset: ScriptTransitionPreset;
};

export const DEFAULT_MONGOLIAN_SCRIPT_TRANSITION: ScriptTransitionPreset = {
  beginner: "romanized_primary",
  intermediate: "romanization_on_tap",
  advanced: "cyrillic_only",
};

export const ENGLISH_TO_MONGOLIAN_SCRIPT_CONTRACT: DualScriptCourseContract = {
  sourceLanguage: "english",
  targetLanguage: "mongolian",
  courseModel: "single_course_progressive_support",
  displayModes: MONGOLIAN_SCRIPT_DISPLAY_MODES,
  transitionPreset: DEFAULT_MONGOLIAN_SCRIPT_TRANSITION,
};

export const isMongolianScriptDisplayMode = (
  value: unknown
): value is MongolianScriptDisplayMode => {
  return MONGOLIAN_SCRIPT_DISPLAY_MODES.includes(value as MongolianScriptDisplayMode);
};

export const isMongolianScriptLevel = (
  value: unknown
): value is MongolianScriptLevel => {
  return MONGOLIAN_SCRIPT_LEVELS.includes(value as MongolianScriptLevel);
};

export const normalizeDualScriptText = (text: DualScriptText): DualScriptText => ({
  cyrillic: text.cyrillic.trim(),
  romanized: text.romanized.trim(),
  audioAssetId: text.audioAssetId ?? null,
  meaningKey: text.meaningKey ?? null,
});

export const isUsableDualScriptText = (text: DualScriptText | null | undefined): text is DualScriptText => {
  return Boolean(text?.cyrillic.trim() && text?.romanized.trim());
};

export const resolveMongolianScriptDisplayMode = ({
  level = "beginner",
  preferredMode = null,
  transitionPreset = DEFAULT_MONGOLIAN_SCRIPT_TRANSITION,
}: {
  level?: MongolianScriptLevel | null;
  preferredMode?: MongolianScriptDisplayMode | null;
  transitionPreset?: ScriptTransitionPreset;
} = {}): MongolianScriptDisplayMode => {
  if (preferredMode && isMongolianScriptDisplayMode(preferredMode)) {
    return preferredMode;
  }

  const resolvedLevel = isMongolianScriptLevel(level) ? level : "beginner";
  return transitionPreset[resolvedLevel];
};
