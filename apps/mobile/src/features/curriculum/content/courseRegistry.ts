import { beginnerCourse } from "./beginnerCourse";
import { getLocalCoursePack } from "./contentPackProvider";
import {
  DEFAULT_LEARNING_DIRECTION_ID,
  getLearningDirection,
  LearningDirection,
  LearningDirectionId,
} from "../types/learningDirection";
import type { CurriculumCourse } from "../types/curriculum";

export type CourseRegistryEntry = {
  direction: LearningDirection;
  course: CurriculumCourse | null;
};

export const COURSE_REGISTRY: Record<LearningDirectionId, CourseRegistryEntry> = {
  mn_to_en: {
    direction: getLearningDirection("mn_to_en"),
    course: getLocalCoursePack("mn_to_en").course,
  },
  en_to_mn: {
    direction: getLearningDirection("en_to_mn"),
    course: getLocalCoursePack("en_to_mn").course,
  },
};

export const getCourseRegistryEntry = (
  directionId: LearningDirectionId = DEFAULT_LEARNING_DIRECTION_ID
): CourseRegistryEntry => {
  return COURSE_REGISTRY[directionId] ?? COURSE_REGISTRY[DEFAULT_LEARNING_DIRECTION_ID];
};

export const getPlayableCourseForDirection = (
  directionId: LearningDirectionId = DEFAULT_LEARNING_DIRECTION_ID
): CurriculumCourse => {
  return getCourseRegistryEntry(directionId).course ?? beginnerCourse;
};

const getPlayableCourses = (): CurriculumCourse[] => {
  return Object.values(COURSE_REGISTRY)
    .map((entry) => entry.course)
    .filter((course): course is CurriculumCourse => course !== null);
};

export const getPlayableCourseForLessonId = (lessonId: string): CurriculumCourse => {
  return (
    getPlayableCourses().find((course) =>
      course.lessons.some((lesson) => lesson.id === lessonId)
    ) ?? beginnerCourse
  );
};

export const getPlayableCourseForUnitId = (unitId: string): CurriculumCourse => {
  return (
    getPlayableCourses().find((course) => course.units.some((unit) => unit.id === unitId)) ??
    beginnerCourse
  );
};

export const isCoursePlayableForDirection = (
  directionId: LearningDirectionId
): boolean => {
  return getCourseRegistryEntry(directionId).course !== null;
};
