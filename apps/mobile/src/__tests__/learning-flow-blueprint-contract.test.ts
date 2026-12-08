import {
  ADVANCED_FLUENCY_STAGE_ID,
  BASIC_CONVERSATION_STAGE_ID,
  CONVERSATIONAL_MILESTONE_STAGE_IDS,
  compareLearningStages,
  getLearningStageDefinition,
  isConversationalMilestoneStage,
  LEARNING_STAGE_DEFINITIONS,
} from "../features/curriculum/config/learningProgression";
import {
  DEFAULT_MONGOLIAN_SCRIPT_TRANSITION,
  ENGLISH_TO_MONGOLIAN_SCRIPT_CONTRACT,
} from "../features/curriculum/types/scriptPresentation";

describe("FLOW-01 learning-flow blueprint contract", () => {
  it("keeps progression stages ordered from orientation to advanced fluency", () => {
    expect(LEARNING_STAGE_DEFINITIONS.map((stage) => stage.id)).toEqual([
      "orientation",
      "survival_basics",
      "basic_conversation",
      "functional_independence",
      "confident_interaction",
      "advanced_fluency",
    ]);
    expect(compareLearningStages(BASIC_CONVERSATION_STAGE_ID, ADVANCED_FLUENCY_STAGE_ID)).toBeLessThan(0);
  });

  it("treats conversational ability as an explicit milestone band instead of one vague label", () => {
    expect(CONVERSATIONAL_MILESTONE_STAGE_IDS).toEqual([
      "basic_conversation",
      "functional_independence",
    ]);
    expect(isConversationalMilestoneStage(BASIC_CONVERSATION_STAGE_ID)).toBe(true);
    expect(isConversationalMilestoneStage("orientation")).toBe(false);
    expect(getLearningStageDefinition(BASIC_CONVERSATION_STAGE_ID).targetHoursMin).toBe(60);
  });

  it("uses a romanized-first progressive script transition for future Mongolian learner flows", () => {
    expect(DEFAULT_MONGOLIAN_SCRIPT_TRANSITION).toEqual({
      beginner: "romanized_primary",
      intermediate: "romanization_on_tap",
      advanced: "cyrillic_only",
    });
    expect(ENGLISH_TO_MONGOLIAN_SCRIPT_CONTRACT).toEqual({
      sourceLanguage: "english",
      targetLanguage: "mongolian",
      courseModel: "single_course_progressive_support",
      displayModes: ["cyrillic_only", "dual_script", "romanized_primary", "romanization_on_tap"],
      transitionPreset: DEFAULT_MONGOLIAN_SCRIPT_TRANSITION,
    });
  });
});
