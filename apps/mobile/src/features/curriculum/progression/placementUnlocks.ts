import type { ProficiencyStageId } from "../config/learningProgression";
import { getLessonsByUnit, getOrderedLessons, getOrderedUnits } from "../selectors/curriculumSelectors";
import { CurriculumCourse } from "../types/curriculum";

export type PlacementPathWindow = {
  entryLessonId: string;
  recommendedStage: ProficiencyStageId;
  unlockedLessonIds: string[];
  unlockedUnitIds: string[];
};

const resolveTargetUnitIndex = (
  orderedUnits: ReturnType<typeof getOrderedUnits>,
  stageId: ProficiencyStageId,
  totalUnits: number
): number => {
  const clampedTotalUnits = Math.max(totalUnits, 1);
  const sectionStageMap = {
    orientation: "a0_foundations",
    survival_basics: "a0_foundations",
    basic_conversation: "a1_survival",
    functional_independence: "a2_independence",
    confident_interaction: "b1_functional",
    advanced_fluency: "b2_practical_fluency",
  } as const;
  const sectionIndex = orderedUnits.findIndex(
    (unit) => unit.sectionId === sectionStageMap[stageId]
  );

  if (sectionIndex >= 0) {
    return sectionIndex;
  }

  switch (stageId) {
    case "orientation":
    case "survival_basics":
      return 0;
    case "basic_conversation":
      return Math.min(1, clampedTotalUnits - 1);
    case "functional_independence":
      return Math.min(2, clampedTotalUnits - 1);
    case "confident_interaction":
      return Math.min(3, clampedTotalUnits - 1);
    case "advanced_fluency":
      return clampedTotalUnits - 1;
    default:
      return 0;
  }
};

export const resolvePlacementPathWindow = (
  course: CurriculumCourse,
  recommendedStage: ProficiencyStageId | null | undefined
): PlacementPathWindow | null => {
  if (!recommendedStage) {
    return null;
  }

  const orderedUnits = getOrderedUnits(course);
  const orderedLessons = getOrderedLessons(course);

  if (orderedUnits.length === 0 || orderedLessons.length === 0) {
    return null;
  }

  const targetUnitIndex = resolveTargetUnitIndex(
    orderedUnits,
    recommendedStage,
    orderedUnits.length
  );
  const unlockedUnits = orderedUnits.slice(0, targetUnitIndex + 1);
  const entryUnit = orderedUnits[targetUnitIndex] ?? orderedUnits[0];
  const entryLesson =
    getLessonsByUnit(entryUnit.id, course)[0] ??
    orderedLessons.find((lesson) => unlockedUnits.some((unit) => unit.id === lesson.unitId)) ??
    orderedLessons[0];

  return {
    entryLessonId: entryLesson.id,
    recommendedStage,
    unlockedLessonIds: orderedLessons
      .filter((lesson) => unlockedUnits.some((unit) => unit.id === lesson.unitId))
      .map((lesson) => lesson.id),
    unlockedUnitIds: unlockedUnits.map((unit) => unit.id),
  };
};
