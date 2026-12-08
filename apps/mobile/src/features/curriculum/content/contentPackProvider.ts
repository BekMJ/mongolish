import { beginnerCourse } from "./beginnerCourse";
import { englishCourseSectionMetadata } from "./englishCourseExpansion";
import {
  englishToMongolianStarterCourse,
  mongolianSurvivalSectionMetadata,
} from "./englishToMongolianStarterCourse";
import type { CoursePack, ContentPackProvider } from "./coursePackTypes";
import {
  DEFAULT_LEARNING_DIRECTION_ID,
  type LearningDirectionId,
} from "../types/learningDirection";

const createLocalCoursePack = (
  directionId: LearningDirectionId,
  course: typeof beginnerCourse
): CoursePack => ({
  id: `${course.id}:pack:v2`,
  version: course.version ?? "2.0.0",
  directionId,
  source: "local",
  course,
  reviewPolicy: {
    spacedReviewIntervalLessons: 3,
    personalizedPracticeEveryLessons: 6,
    weakItemThreshold: 0.72,
  },
  scriptMetadata: {
    targetUsesDualScript: directionId === "en_to_mn",
    defaultMongolianScriptMode: directionId === "en_to_mn" ? "romanized_primary" : "dual_script",
  },
  rewardMetadata: {
    heartsPerLesson: 5,
    xpPerStandardLesson: 14,
    xpPerCheckpoint: 24,
    gemsPerLesson: 5,
  },
  sections: directionId === "mn_to_en" ? englishCourseSectionMetadata : mongolianSurvivalSectionMetadata,
});

export const LOCAL_COURSE_PACKS: Record<LearningDirectionId, CoursePack> = {
  mn_to_en: createLocalCoursePack("mn_to_en", beginnerCourse),
  en_to_mn: createLocalCoursePack("en_to_mn", englishToMongolianStarterCourse),
};

export const localContentPackProvider: ContentPackProvider = {
  getCoursePack: (directionId) =>
    LOCAL_COURSE_PACKS[directionId] ?? LOCAL_COURSE_PACKS[DEFAULT_LEARNING_DIRECTION_ID],
};

export const getLocalCoursePack = (
  directionId: LearningDirectionId = DEFAULT_LEARNING_DIRECTION_ID
): CoursePack => localContentPackProvider.getCoursePack(directionId);
