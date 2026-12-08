import { beginnerCourse } from "../content/beginnerCourse";
import { getLessonsByUnit, getOrderedUnits } from "../selectors/curriculumSelectors";
import { CurriculumCourse } from "../types/curriculum";
import { LessonProgressionRecord, ProgressionLedger } from "./progressionLedger";

export type ProgressSummary = {
  completedLessons: number;
  totalLessons: number;
  completedUnits: number;
  totalUnits: number;
  totalXp: number;
};

const isCompletedLessonRecord = (
  record: LessonProgressionRecord | undefined
): record is LessonProgressionRecord => {
  return Boolean(record?.completedAt && record.completedAt.trim().length > 0);
};

const normalizeBestAccuracy = (accuracy: number): number => {
  if (!Number.isFinite(accuracy) || Number.isNaN(accuracy)) {
    return 0;
  }

  return Math.max(0, Math.min(1, accuracy));
};

export const selectLessonXp = (
  lessonId: string,
  ledger: ProgressionLedger = {}
): number => {
  const record = ledger[lessonId];

  if (!isCompletedLessonRecord(record)) {
    return 0;
  }

  const recordedXp = record.xpEarned ?? 0;
  if (recordedXp > 0) {
    return recordedXp;
  }

  return Math.round(normalizeBestAccuracy(record.bestAccuracy) * 100);
};

export const selectTotalXp = (
  course: CurriculumCourse = beginnerCourse,
  ledger: ProgressionLedger = {}
): number => {
  return course.lessons.reduce((totalXp, lesson) => {
    return totalXp + selectLessonXp(lesson.id, ledger);
  }, 0);
};

export const selectCompletedLessons = (
  course: CurriculumCourse = beginnerCourse,
  ledger: ProgressionLedger = {}
): number => {
  return course.lessons.reduce((count, lesson) => {
    return isCompletedLessonRecord(ledger[lesson.id]) ? count + 1 : count;
  }, 0);
};

export const selectCompletedUnits = (
  course: CurriculumCourse = beginnerCourse,
  ledger: ProgressionLedger = {}
): number => {
  return getOrderedUnits(course).reduce((count, unit) => {
    const unitLessons = getLessonsByUnit(unit.id, course);
    if (unitLessons.length === 0) {
      return count;
    }

    const isUnitCompleted = unitLessons.every((lesson) =>
      isCompletedLessonRecord(ledger[lesson.id])
    );

    return isUnitCompleted ? count + 1 : count;
  }, 0);
};

export const selectProgressSummary = (
  course: CurriculumCourse = beginnerCourse,
  ledger: ProgressionLedger = {}
): ProgressSummary => {
  return {
    completedLessons: selectCompletedLessons(course, ledger),
    totalLessons: course.lessons.length,
    completedUnits: selectCompletedUnits(course, ledger),
    totalUnits: course.units.length,
    totalXp: selectTotalXp(course, ledger),
  };
};
