import { CurriculumLesson } from "../../curriculum/types/curriculum";

export type LessonAccuracySample = {
  isCorrect: boolean;
};

export type LessonAccuracySummary = {
  totalAnswers: number;
  correctAnswers: number;
  accuracy: number;
};

export const calculateAccuracy = (correctAnswers: number, totalAnswers: number): number => {
  if (totalAnswers <= 0) {
    return 0;
  }

  return correctAnswers / totalAnswers;
};

export const summarizeLessonAccuracy = (
  samples: ReadonlyArray<LessonAccuracySample>
): LessonAccuracySummary => {
  const totalAnswers = samples.length;
  const correctAnswers = samples.reduce((count, sample) => {
    return sample.isCorrect ? count + 1 : count;
  }, 0);

  return {
    totalAnswers,
    correctAnswers,
    accuracy: calculateAccuracy(correctAnswers, totalAnswers),
  };
};

export const hasPassedLessonByAccuracy = (accuracy: number, minAccuracy: number): boolean => {
  return accuracy >= minAccuracy;
};

export const evaluateLessonPass = (
  summary: LessonAccuracySummary,
  passRule: Pick<CurriculumLesson["passRule"], "minAccuracy">
): boolean => {
  return hasPassedLessonByAccuracy(summary.accuracy, passRule.minAccuracy);
};
