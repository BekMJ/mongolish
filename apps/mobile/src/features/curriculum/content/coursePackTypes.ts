import type { LearningDirectionId } from "../types/learningDirection";
import type { CurriculumCefrLevel, CurriculumCourse, CurriculumSectionId } from "../types/curriculum";
import type { MongolianScriptDisplayMode } from "../types/scriptPresentation";

export type CoursePackReviewPolicy = {
  spacedReviewIntervalLessons: number;
  personalizedPracticeEveryLessons: number;
  weakItemThreshold: number;
};

export type CoursePackScriptMetadata = {
  targetUsesDualScript: boolean;
  defaultMongolianScriptMode: MongolianScriptDisplayMode;
};

export type CoursePackRewardMetadata = {
  heartsPerLesson: number;
  xpPerStandardLesson: number;
  xpPerCheckpoint: number;
  gemsPerLesson: number;
};

export type CoursePackSectionMetadata = {
  sectionId: CurriculumSectionId;
  cefrLevel: CurriculumCefrLevel;
  unitCount: number;
  communicationGoal: string;
  grammarFocus: string;
  estimatedMinutes: number;
};

export type CoursePack = {
  id: string;
  version: string;
  directionId: LearningDirectionId;
  source: "local" | "remote";
  course: CurriculumCourse;
  reviewPolicy: CoursePackReviewPolicy;
  scriptMetadata: CoursePackScriptMetadata;
  rewardMetadata: CoursePackRewardMetadata;
  sections?: CoursePackSectionMetadata[];
};

export type ContentPackProvider = {
  getCoursePack: (directionId: LearningDirectionId) => CoursePack;
};
