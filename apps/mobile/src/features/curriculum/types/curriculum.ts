import { OnboardingIntentValue } from "../../onboarding/types/onboardingIntent";

export type CurriculumLocaleCode = "mn" | "en";

export type LessonPassRule = {
  minAccuracy: number;
  minCorrectAnswers: number;
};

export type CurriculumNodeType = "lesson" | "review" | "checkpoint" | "personalized_practice";
export type CurriculumDifficultyBand = "intro" | "easy" | "medium" | "hard" | "adaptive";
export type CurriculumCefrLevel = "A0" | "A1" | "A2" | "B1" | "B2";
export type CurriculumSectionId =
  | "a0_foundations"
  | "a1_survival"
  | "a2_independence"
  | "b1_functional"
  | "b2_practical_fluency";

export type LessonRewardProfile = {
  baseXp: number;
  bonusXp: number;
  gems: number;
  chestEligible: boolean;
};

export type CurriculumLesson = {
  id: string;
  unitId: string;
  unitOrder: number;
  orderInUnit: number;
  pathOrder: number;
  sectionId?: CurriculumSectionId;
  cefrLevel?: CurriculumCefrLevel;
  nodeType: CurriculumNodeType;
  titleKey: string;
  objectiveKey: string;
  prerequisiteLessonIds: string[];
  passRule: LessonPassRule;
  isReview: boolean;
  isCheckpoint: boolean;
  skillTags: string[];
  introducedItemIds: string[];
  reviewItemIds: string[];
  difficultyBand: CurriculumDifficultyBand;
  rewardProfile: LessonRewardProfile;
  prioritizedIntents: OnboardingIntentValue[];
};

export type CurriculumUnit = {
  id: string;
  order: number;
  sectionId?: CurriculumSectionId;
  cefrLevel?: CurriculumCefrLevel;
  communicationGoal?: string;
  grammarFocus?: string;
  estimatedMinutes?: number;
  titleKey: string;
  lessonIds: string[];
};

export type CoursePathMetadata = {
  onboardingIntentPolicy: "single_path_prioritized_examples";
  reviewCadence: number;
  unitLessonCount: {
    min: number;
    max: number;
  };
  checkpointLessonAtUnitEnd: boolean;
};

export type CurriculumCourse = {
  id: string;
  version?: string;
  localePair: {
    source: CurriculumLocaleCode;
    target: CurriculumLocaleCode;
  };
  contentSource?: "local_pack" | "remote_pack";
  metadata: CoursePathMetadata;
  units: CurriculumUnit[];
  lessons: CurriculumLesson[];
};

export type LessonProgressRecord = {
  passed: boolean;
  bestAccuracy: number;
};

export type LessonProgressMap = Partial<Record<string, LessonProgressRecord>>;
