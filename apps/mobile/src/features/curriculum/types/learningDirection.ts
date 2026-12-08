import type { CurriculumLocaleCode } from "./curriculum";

export const LEARNING_DIRECTION_IDS = ["mn_to_en", "en_to_mn"] as const;

export type LearningDirectionId = (typeof LEARNING_DIRECTION_IDS)[number];

export type LearningDirection = {
  id: LearningDirectionId;
  sourceLanguage: CurriculumLocaleCode;
  targetLanguage: CurriculumLocaleCode;
  courseId: string;
  sourceLabelKey: string;
  targetLabelKey: string;
  titleKey: string;
  descriptionKey: string;
  isPlayable: boolean;
};

export const DEFAULT_LEARNING_DIRECTION_ID: LearningDirectionId = "mn_to_en";

export const LEARNING_DIRECTIONS: Record<LearningDirectionId, LearningDirection> = {
  mn_to_en: {
    id: "mn_to_en",
    sourceLanguage: "mn",
    targetLanguage: "en",
    courseId: "mn-en-beginner",
    sourceLabelKey: "direction.languages.mn",
    targetLabelKey: "direction.languages.en",
    titleKey: "direction.options.mnToEn.title",
    descriptionKey: "direction.options.mnToEn.description",
    isPlayable: true,
  },
  en_to_mn: {
    id: "en_to_mn",
    sourceLanguage: "en",
    targetLanguage: "mn",
    courseId: "en-mn-starter",
    sourceLabelKey: "direction.languages.en",
    targetLabelKey: "direction.languages.mn",
    titleKey: "direction.options.enToMn.title",
    descriptionKey: "direction.options.enToMn.description",
    isPlayable: true,
  },
};

export const isLearningDirectionId = (value: unknown): value is LearningDirectionId => {
  return LEARNING_DIRECTION_IDS.some((directionId) => directionId === value);
};

export const resolveLearningDirectionId = (
  value: unknown
): LearningDirectionId => {
  return isLearningDirectionId(value) ? value : DEFAULT_LEARNING_DIRECTION_ID;
};

export const getLearningDirection = (
  directionId: LearningDirectionId = DEFAULT_LEARNING_DIRECTION_ID
): LearningDirection => {
  return LEARNING_DIRECTIONS[directionId] ?? LEARNING_DIRECTIONS[DEFAULT_LEARNING_DIRECTION_ID];
};

export const getInterfaceLanguageForDirection = (
  directionId: LearningDirectionId = DEFAULT_LEARNING_DIRECTION_ID
): CurriculumLocaleCode => {
  return getLearningDirection(directionId).sourceLanguage;
};

export const getLearningDirectionByCourseId = (
  courseId: string
): LearningDirection => {
  return (
    LEARNING_DIRECTION_IDS.map((directionId) => LEARNING_DIRECTIONS[directionId]).find(
      (direction) => direction.courseId === courseId
    ) ?? LEARNING_DIRECTIONS[DEFAULT_LEARNING_DIRECTION_ID]
  );
};
