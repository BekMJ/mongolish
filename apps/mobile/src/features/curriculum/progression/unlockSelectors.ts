import { beginnerCourse } from "../content/beginnerCourse";
import type { ProficiencyStageId } from "../config/learningProgression";
import type { LearningDirectionId } from "../types/learningDirection";
import {
  CurriculumCourse,
  CurriculumLesson,
  CurriculumUnit,
} from "../types/curriculum";
import { getLessonsByUnit, getOrderedUnits } from "../selectors/curriculumSelectors";
import { ProgressionLedger } from "./progressionLedger";
import { resolvePlacementPathWindow } from "./placementUnlocks";

export type LessonUnlockState = {
  isLocked: boolean;
  prerequisitesSatisfied: boolean;
  passed: boolean;
  bestAccuracy: number;
  attempts: number;
  completedAt: string | null;
};

export type UnlockableLessonNode = CurriculumLesson & LessonUnlockState & {
  learningDirectionId: LearningDirectionId;
};

export type UnlockableUnitNode = CurriculumUnit & {
  learningDirectionId: LearningDirectionId;
  lessons: UnlockableLessonNode[];
};

export const hasLessonPassed = (lessonId: string, ledger: ProgressionLedger): boolean => {
  return ledger[lessonId]?.passed === true;
};

export const areLessonPrerequisitesPassed = (
  lesson: CurriculumLesson,
  ledger: ProgressionLedger
): boolean => {
  return lesson.prerequisiteLessonIds.every((prerequisiteLessonId) =>
    hasLessonPassed(prerequisiteLessonId, ledger)
  );
};

export const toUnlockableLessonNode = (
  lesson: CurriculumLesson,
  ledger: ProgressionLedger,
  placementUnlockedLessonIds: Set<string> = new Set(),
  learningDirectionId: LearningDirectionId = "mn_to_en"
): UnlockableLessonNode => {
  const record = ledger[lesson.id];
  const prerequisitesSatisfied =
    areLessonPrerequisitesPassed(lesson, ledger) || placementUnlockedLessonIds.has(lesson.id);

  return {
    ...lesson,
    learningDirectionId,
    prerequisitesSatisfied,
    isLocked: !prerequisitesSatisfied,
    passed: record?.passed ?? false,
    bestAccuracy: record?.bestAccuracy ?? 0,
    attempts: record?.attempts ?? 0,
    completedAt: record?.completedAt ?? null,
  };
};

export const buildUnlockableCoursePath = (
  course: CurriculumCourse = beginnerCourse,
  ledger: ProgressionLedger = {},
  placementStage?: ProficiencyStageId | null,
  learningDirectionId: LearningDirectionId = "mn_to_en"
): UnlockableUnitNode[] => {
  const placementWindow = resolvePlacementPathWindow(course, placementStage);
  const placementUnlockedLessonIds = new Set(placementWindow?.unlockedLessonIds ?? []);

  return getOrderedUnits(course).map((unit) => {
    const lessons = getLessonsByUnit(unit.id, course).map((lesson) =>
      toUnlockableLessonNode(lesson, ledger, placementUnlockedLessonIds, learningDirectionId)
    );

    return {
      ...unit,
      learningDirectionId,
      lessons,
    };
  });
};
