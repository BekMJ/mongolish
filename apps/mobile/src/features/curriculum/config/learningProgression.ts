export const PROFICIENCY_STAGE_IDS = [
  "orientation",
  "survival_basics",
  "basic_conversation",
  "functional_independence",
  "confident_interaction",
  "advanced_fluency",
] as const;

export type ProficiencyStageId = (typeof PROFICIENCY_STAGE_IDS)[number];

export const CONVERSATIONAL_MILESTONE_STAGE_IDS = [
  "basic_conversation",
  "functional_independence",
] as const satisfies readonly ProficiencyStageId[];

export type LearningStageDefinition = {
  id: ProficiencyStageId;
  titleKey: string;
  summaryKey: string;
  targetHoursMin: number;
  targetHoursMax: number | null;
};

export const BASIC_CONVERSATION_STAGE_ID: ProficiencyStageId = "basic_conversation";
export const ADVANCED_FLUENCY_STAGE_ID: ProficiencyStageId = "advanced_fluency";

export const LEARNING_STAGE_DEFINITIONS: readonly LearningStageDefinition[] = [
  {
    id: "orientation",
    titleKey: "progressionStages.orientation.title",
    summaryKey: "progressionStages.orientation.summary",
    targetHoursMin: 5,
    targetHoursMax: 10,
  },
  {
    id: "survival_basics",
    titleKey: "progressionStages.survivalBasics.title",
    summaryKey: "progressionStages.survivalBasics.summary",
    targetHoursMin: 20,
    targetHoursMax: 40,
  },
  {
    id: "basic_conversation",
    titleKey: "progressionStages.basicConversation.title",
    summaryKey: "progressionStages.basicConversation.summary",
    targetHoursMin: 60,
    targetHoursMax: 120,
  },
  {
    id: "functional_independence",
    titleKey: "progressionStages.functionalIndependence.title",
    summaryKey: "progressionStages.functionalIndependence.summary",
    targetHoursMin: 150,
    targetHoursMax: 300,
  },
  {
    id: "confident_interaction",
    titleKey: "progressionStages.confidentInteraction.title",
    summaryKey: "progressionStages.confidentInteraction.summary",
    targetHoursMin: 350,
    targetHoursMax: 600,
  },
  {
    id: "advanced_fluency",
    titleKey: "progressionStages.advancedFluency.title",
    summaryKey: "progressionStages.advancedFluency.summary",
    targetHoursMin: 700,
    targetHoursMax: null,
  },
] as const;

const STAGE_ORDER_LOOKUP = new Map(
  LEARNING_STAGE_DEFINITIONS.map((stage, index) => [stage.id, index] as const)
);

export const getLearningStageDefinition = (
  stageId: ProficiencyStageId
): LearningStageDefinition => {
  const match = LEARNING_STAGE_DEFINITIONS.find((stage) => stage.id === stageId);

  if (!match) {
    throw new Error(`Unknown learning stage: ${stageId}`);
  }

  return match;
};

export const compareLearningStages = (
  left: ProficiencyStageId,
  right: ProficiencyStageId
): number => {
  return (STAGE_ORDER_LOOKUP.get(left) ?? 0) - (STAGE_ORDER_LOOKUP.get(right) ?? 0);
};

export const clampStageToUpperBound = (
  stageId: ProficiencyStageId,
  upperBound: ProficiencyStageId
): ProficiencyStageId => {
  return compareLearningStages(stageId, upperBound) > 0 ? upperBound : stageId;
};

export const isConversationalMilestoneStage = (
  stageId: ProficiencyStageId
): boolean => {
  return CONVERSATIONAL_MILESTONE_STAGE_IDS.some((milestoneStageId) => milestoneStageId === stageId);
};
