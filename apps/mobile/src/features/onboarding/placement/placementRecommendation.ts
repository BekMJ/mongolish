import {
  clampStageToUpperBound,
  ProficiencyStageId,
} from "../../curriculum/config/learningProgression";
import {
  EnglishExposureValue,
  EnglishSelfAssessmentValue,
  OnboardingPlacementPayload,
  PLACEMENT_TARGET_LANGUAGE,
  PlacementResultSource,
  onboardingPlacementPayloadSchema,
} from "../types/onboardingPlacement";

export const shouldRequirePlacementQuiz = (
  exposure: EnglishExposureValue,
  selfAssessment: EnglishSelfAssessmentValue
): boolean => {
  if (selfAssessment === "complete_beginner") {
    return false;
  }

  return exposure !== "none" || selfAssessment !== "basic_phrases";
};

const SELF_ASSESSMENT_STAGE_MAP: Record<EnglishSelfAssessmentValue, ProficiencyStageId> = {
  complete_beginner: "orientation",
  basic_phrases: "survival_basics",
  short_conversations: "basic_conversation",
  familiar_topics: "functional_independence",
};

const QUIZ_STAGE_BY_SCORE: Record<number, ProficiencyStageId> = {
  0: "survival_basics",
  1: "survival_basics",
  2: "basic_conversation",
  3: "basic_conversation",
  4: "functional_independence",
  5: "confident_interaction",
};

const ENTRY_LESSON_BY_STAGE: Record<ProficiencyStageId, string> = {
  orientation: "lesson-greetings-hello",
  survival_basics: "lesson-routine-start",
  basic_conversation: "lesson-en-classroom-language-input",
  functional_independence: "lesson-en-work-basics-input",
  confident_interaction: "lesson-en-opinions-reasons-input",
  advanced_fluency: "lesson-en-workplace-communication-input",
};

export const getSelfAssessmentStage = (
  selfAssessment: EnglishSelfAssessmentValue
): ProficiencyStageId => {
  return SELF_ASSESSMENT_STAGE_MAP[selfAssessment];
};

export const getQuizRecommendationStage = (quizScore: number): ProficiencyStageId => {
  if (quizScore <= 0) {
    return QUIZ_STAGE_BY_SCORE[0];
  }

  if (quizScore >= 18) {
    return QUIZ_STAGE_BY_SCORE[5];
  }

  if (quizScore >= 12) {
    return "functional_independence";
  }

  if (quizScore >= 6) {
    return "basic_conversation";
  }

  return QUIZ_STAGE_BY_SCORE[quizScore] ?? QUIZ_STAGE_BY_SCORE[0];
};

export const buildPlacementPayload = ({
  exposure,
  selfAssessment,
  quizRequired,
  quizScore,
  skillBands,
  confidence,
  answeredQuestionIds,
  capturedAt = new Date().toISOString(),
}: {
  exposure: EnglishExposureValue;
  selfAssessment: EnglishSelfAssessmentValue;
  quizRequired: boolean;
  quizScore: number | null;
  skillBands?: Record<string, "A0" | "A1" | "A2">;
  confidence?: number;
  answeredQuestionIds?: string[];
  capturedAt?: string;
}): OnboardingPlacementPayload => {
  const selfAssessmentStage = getSelfAssessmentStage(selfAssessment);
  const placementSource: PlacementResultSource =
    quizRequired && typeof quizScore === "number"
      ? "self_assessment_plus_quiz"
      : "self_assessment_only";
  const recommendedStage =
    placementSource === "self_assessment_plus_quiz" && typeof quizScore === "number"
      ? clampStageToUpperBound(getQuizRecommendationStage(quizScore), selfAssessmentStage)
      : selfAssessmentStage;

  return onboardingPlacementPayloadSchema.parse({
    target_language: PLACEMENT_TARGET_LANGUAGE,
    exposure,
    self_assessment: selfAssessment,
    quiz_required: quizRequired,
    quiz_score: placementSource === "self_assessment_plus_quiz" ? quizScore : null,
    recommended_stage: recommendedStage,
    overall_stage: recommendedStage,
    skill_bands: skillBands ?? {},
    confidence: confidence ?? (placementSource === "self_assessment_plus_quiz" ? 0.72 : 0.62),
    answered_question_ids: answeredQuestionIds ?? [],
    recommended_entry_lesson_id: ENTRY_LESSON_BY_STAGE[recommendedStage],
    placement_source: placementSource,
    captured_at: capturedAt,
  });
};
