import type { CurriculumLesson } from "../types/curriculum";
import type { LessonProgressionRecord, ReviewSkillDimension } from "./progressionLedger";

export type ReadinessGateRequirement = {
  minimumAccuracy: number;
  minimumSkillStrength: number;
  requiredDimensions: ReviewSkillDimension[];
};

export type ReadinessGateResult = {
  passed: boolean;
  weakDimensions: ReviewSkillDimension[];
  recommendedReviewItemIds: string[];
};

const DEFAULT_GATE: ReadinessGateRequirement = {
  minimumAccuracy: 0.8,
  minimumSkillStrength: 0.6,
  requiredDimensions: ["vocabulary", "grammar", "listening", "speaking", "writing"],
};

const CHECKPOINT_GATE: ReadinessGateRequirement = {
  minimumAccuracy: 0.85,
  minimumSkillStrength: 0.68,
  requiredDimensions: ["vocabulary", "grammar", "listening", "speaking", "writing", "conversation"],
};

const gateForLesson = (lesson: CurriculumLesson): ReadinessGateRequirement => {
  return lesson.nodeType === "checkpoint" ? CHECKPOINT_GATE : DEFAULT_GATE;
};

export const evaluateReadinessGate = (
  lesson: CurriculumLesson,
  record: LessonProgressionRecord | undefined
): ReadinessGateResult => {
  const gate = gateForLesson(lesson);

  if (!record) {
    return {
      passed: false,
      weakDimensions: gate.requiredDimensions,
      recommendedReviewItemIds: lesson.introducedItemIds.slice(0, 6),
    };
  }

  const reviewStates = Object.values(record.itemReviewState ?? {});
  const weakDimensions = gate.requiredDimensions.filter((dimension) => {
    const dimensionStates = reviewStates.filter((state) => state.skillDimension === dimension);
    if (dimensionStates.length === 0) {
      return true;
    }

    const averageStrength =
      dimensionStates.reduce((total, state) => total + state.strength, 0) / dimensionStates.length;
    return averageStrength < gate.minimumSkillStrength;
  });

  const recommendedReviewItemIds = reviewStates
    .filter((state) => weakDimensions.includes(state.skillDimension) || state.strength < gate.minimumSkillStrength)
    .sort((left, right) => left.strength - right.strength)
    .map((state) => state.itemId)
    .slice(0, 8);

  return {
    passed: record.bestAccuracy >= gate.minimumAccuracy && weakDimensions.length === 0,
    weakDimensions,
    recommendedReviewItemIds:
      recommendedReviewItemIds.length > 0 ? recommendedReviewItemIds : lesson.reviewItemIds.slice(0, 6),
  };
};
