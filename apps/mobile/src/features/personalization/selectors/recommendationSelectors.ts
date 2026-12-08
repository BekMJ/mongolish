import { ProgressionLedger } from "../../curriculum/progression/progressionLedger";
import { CurriculumCourse, CurriculumLesson } from "../../curriculum/types/curriculum";
import { RecommendationSignal } from "../signals/recommendationSignals";

export type RecommendationRationaleTag = "mistake" | "speaking" | "intent" | "progress";

export type PracticeRecommendation = {
  lessonId: string;
  titleKey: string;
  objectiveKey: string;
  rationaleTag: RecommendationRationaleTag;
  rationaleKey: string;
  totalScore: number;
};

export type SelectPracticeRecommendationsInput = {
  course: CurriculumCourse;
  progressionLedger: ProgressionLedger;
  signals: RecommendationSignal[];
  limit?: number;
};

const RATIONALE_KEY_BY_TAG: Record<RecommendationRationaleTag, string> = {
  mistake: "home.recommendationReasonMistake",
  speaking: "home.recommendationReasonSpeaking",
  intent: "home.recommendationReasonIntent",
  progress: "home.recommendationReasonProgress",
};

const REASON_PRIORITY: RecommendationRationaleTag[] = [
  "mistake",
  "speaking",
  "intent",
  "progress",
];

const readinessScoreForLesson = (
  lesson: CurriculumLesson,
  progressionLedger: ProgressionLedger
): number => {
  const lessonRecord = progressionLedger[lesson.id];
  if (lessonRecord?.passed) {
    return 0;
  }

  if (lesson.prerequisiteLessonIds.length === 0) {
    return 6;
  }

  const passedPrerequisites = lesson.prerequisiteLessonIds.filter((lessonId) => {
    return progressionLedger[lessonId]?.passed === true;
  }).length;

  if (passedPrerequisites === lesson.prerequisiteLessonIds.length) {
    return 6;
  }

  return passedPrerequisites > 0 ? 3 : 1;
};

const primaryReasonTag = (signal: RecommendationSignal): RecommendationRationaleTag => {
  const scoresByTag: Record<RecommendationRationaleTag, number> = {
    mistake: signal.mistakeScore,
    speaking: signal.speakingScore,
    intent: signal.intentScore,
    progress: signal.progressScore,
  };

  let currentBest = REASON_PRIORITY[REASON_PRIORITY.length - 1];

  for (const tag of REASON_PRIORITY) {
    if (scoresByTag[tag] > scoresByTag[currentBest]) {
      currentBest = tag;
    }
  }

  return currentBest;
};

export const selectPracticeRecommendations = ({
  course,
  progressionLedger,
  signals,
  limit = 3,
}: SelectPracticeRecommendationsInput): PracticeRecommendation[] => {
  const signalByLessonId = new Map(signals.map((signal) => [signal.lessonId, signal]));

  const ranked = course.lessons.map((lesson) => {
    const signal = signalByLessonId.get(lesson.id);
    const signalTotal = signal?.totalScore ?? 0;
    const readinessScore = readinessScoreForLesson(lesson, progressionLedger);
    const totalScore = signalTotal + readinessScore;
    const rationaleTag = signal ? primaryReasonTag(signal) : "progress";

    return {
      lesson,
      totalScore,
      readinessScore,
      rationaleTag,
      rationaleKey: RATIONALE_KEY_BY_TAG[rationaleTag],
    };
  });

  return ranked
    .filter((entry) => entry.totalScore > 0)
    .sort((left, right) => {
      return (
        right.totalScore - left.totalScore ||
        right.readinessScore - left.readinessScore ||
        left.lesson.pathOrder - right.lesson.pathOrder ||
        left.lesson.id.localeCompare(right.lesson.id)
      );
    })
    .slice(0, Math.max(1, limit))
    .map((entry) => ({
      lessonId: entry.lesson.id,
      titleKey: entry.lesson.titleKey,
      objectiveKey: entry.lesson.objectiveKey,
      rationaleTag: entry.rationaleTag,
      rationaleKey: entry.rationaleKey,
      totalScore: entry.totalScore,
    }));
};
