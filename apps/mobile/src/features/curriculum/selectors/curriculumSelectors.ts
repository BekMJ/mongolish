import { beginnerCourse } from "../content/beginnerCourse";
import {
  CurriculumCourse,
  CurriculumLesson,
  CurriculumUnit,
  LessonProgressMap,
} from "../types/curriculum";

export type CurriculumLessonNode = CurriculumLesson & {
  isLocked: boolean;
  prerequisitesSatisfied: boolean;
};

export type CurriculumUnitNode = CurriculumUnit & {
  lessons: CurriculumLessonNode[];
};

const byUnitOrder = (left: CurriculumUnit, right: CurriculumUnit): number => {
  return left.order - right.order;
};

const byLessonPathOrder = (left: CurriculumLesson, right: CurriculumLesson): number => {
  return left.pathOrder - right.pathOrder;
};

const byLessonOrderInUnit = (left: CurriculumLesson, right: CurriculumLesson): number => {
  return left.orderInUnit - right.orderInUnit;
};

const createLessonMap = (course: CurriculumCourse): Map<string, CurriculumLesson> => {
  return new Map(course.lessons.map((lesson) => [lesson.id, lesson]));
};

const assertPrerequisiteIntegrity = (course: CurriculumCourse, lessonMap: Map<string, CurriculumLesson>) => {
  for (const lesson of course.lessons) {
    for (const prerequisiteLessonId of lesson.prerequisiteLessonIds) {
      const prerequisiteLesson = lessonMap.get(prerequisiteLessonId);

      if (!prerequisiteLesson) {
        throw new Error(
          `Lesson "${lesson.id}" has an unknown prerequisite "${prerequisiteLessonId}".`
        );
      }

      if (prerequisiteLesson.pathOrder >= lesson.pathOrder) {
        throw new Error(
          `Lesson "${lesson.id}" prerequisite "${prerequisiteLessonId}" must appear earlier in the path.`
        );
      }
    }
  }
};

export const getOrderedUnits = (course: CurriculumCourse = beginnerCourse): CurriculumUnit[] => {
  return [...course.units].sort(byUnitOrder);
};

export const getOrderedLessons = (course: CurriculumCourse = beginnerCourse): CurriculumLesson[] => {
  return [...course.lessons].sort(byLessonPathOrder);
};

export const getLessonsByUnit = (
  unitId: string,
  course: CurriculumCourse = beginnerCourse
): CurriculumLesson[] => {
  return getOrderedLessons(course)
    .filter((lesson) => lesson.unitId === unitId)
    .sort(byLessonOrderInUnit);
};

export const getLessonById = (
  lessonId: string,
  course: CurriculumCourse = beginnerCourse
): CurriculumLesson | null => {
  const lesson = createLessonMap(course).get(lessonId);
  return lesson ?? null;
};

export const getFirstLesson = (course: CurriculumCourse = beginnerCourse): CurriculumLesson | null => {
  return getOrderedLessons(course)[0] ?? null;
};

export const arePrerequisitesSatisfied = (
  lesson: CurriculumLesson,
  progress: LessonProgressMap
): boolean => {
  return lesson.prerequisiteLessonIds.every((prerequisiteLessonId) => {
    return progress[prerequisiteLessonId]?.passed === true;
  });
};

export const buildCurriculumGraph = (
  course: CurriculumCourse = beginnerCourse,
  progress: LessonProgressMap = {}
): CurriculumUnitNode[] => {
  const lessonMap = createLessonMap(course);
  assertPrerequisiteIntegrity(course, lessonMap);

  return getOrderedUnits(course).map((unit) => {
    const lessons = getLessonsByUnit(unit.id, course).map((lesson) => {
      const prerequisitesSatisfied = arePrerequisitesSatisfied(lesson, progress);

      return {
        ...lesson,
        prerequisitesSatisfied,
        isLocked: !prerequisitesSatisfied,
      };
    });

    return {
      ...unit,
      lessons,
    };
  });
};
