import { z } from "zod";
import type { ProficiencyStageId } from "../../curriculum/config/learningProgression";

export const ENGLISH_EXPOSURE_VALUES = [
  "none",
  "school",
  "self_study",
  "daily_use",
] as const;

export const ENGLISH_SELF_ASSESSMENT_VALUES = [
  "complete_beginner",
  "basic_phrases",
  "short_conversations",
  "familiar_topics",
] as const;

export const PLACEMENT_RESULT_SOURCE_VALUES = [
  "self_assessment_only",
  "self_assessment_plus_quiz",
] as const;
export const PLACEMENT_TARGET_LANGUAGE = "english" as const;

export const englishExposureValueSchema = z.enum(ENGLISH_EXPOSURE_VALUES);
export const englishSelfAssessmentValueSchema = z.enum(ENGLISH_SELF_ASSESSMENT_VALUES);
export const placementResultSourceSchema = z.enum(PLACEMENT_RESULT_SOURCE_VALUES);
export const placementTargetLanguageSchema = z.literal(PLACEMENT_TARGET_LANGUAGE);
export const placementSkillDimensionSchema = z.enum([
  "vocabulary",
  "grammar",
  "listening",
  "reading",
  "writing",
  "conversation",
]);
export const placementCefrBandSchema = z.enum(["A0", "A1", "A2"]);
export const proficiencyStageIdSchema = z.enum([
  "orientation",
  "survival_basics",
  "basic_conversation",
  "functional_independence",
  "confident_interaction",
  "advanced_fluency",
]);

export type EnglishExposureValue = z.infer<typeof englishExposureValueSchema>;
export type EnglishSelfAssessmentValue = z.infer<typeof englishSelfAssessmentValueSchema>;
export type PlacementResultSource = z.infer<typeof placementResultSourceSchema>;

export const ONBOARDING_PLACEMENT_STORAGE_KEY = "@nomadlingo/onboarding-placement";

export const onboardingPlacementPayloadSchema = z.object({
  target_language: placementTargetLanguageSchema,
  exposure: englishExposureValueSchema,
  self_assessment: englishSelfAssessmentValueSchema,
  quiz_required: z.boolean(),
  quiz_score: z.number().int().min(0).max(30).nullable(),
  recommended_stage: proficiencyStageIdSchema,
  overall_stage: proficiencyStageIdSchema.optional(),
  skill_bands: z.record(z.string(), placementCefrBandSchema).optional(),
  confidence: z.number().min(0).max(1).optional(),
  answered_question_ids: z.array(z.string().min(1)).optional(),
  recommended_entry_lesson_id: z.string().min(1).optional(),
  placement_source: placementResultSourceSchema,
  captured_at: z.string().datetime({ offset: true }),
});

export type OnboardingPlacementPayload = z.infer<typeof onboardingPlacementPayloadSchema> & {
  recommended_stage: ProficiencyStageId;
};
