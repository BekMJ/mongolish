import { CurriculumCourse } from "../../curriculum/types/curriculum";
import { ProgressionLedger } from "../../curriculum/progression/progressionLedger";
import { OnboardingIntentPayload } from "../../onboarding/types/onboardingIntent";
import { SpeakingAttemptEvent } from "../../speaking/storage/speakingAttemptStorage";
import { MistakeLedger } from "../storage/mistakeLedgerStorage";
import {
  buildSharedPersonalizationState,
  type SharedPersonalizationState,
} from "../storage/sharedPersonalizationState";

export type RecommendationSignal = {
  lessonId: string;
  mistakeScore: number;
  intentScore: number;
  progressScore: number;
  speakingScore: number;
  totalScore: number;
  reasonTags: Array<"mistake" | "intent" | "progress" | "speaking">;
};

export type RecommendationSignalInput = {
  course: CurriculumCourse;
  progressionLedger: ProgressionLedger;
  onboardingIntent: OnboardingIntentPayload | null;
  personalizationState?: SharedPersonalizationState;
  mistakeLedger?: MistakeLedger;
  speakingAttempts?: SpeakingAttemptEvent[];
};

const toIntentSet = (payload: OnboardingIntentPayload | null): Set<string> => {
  if (!payload || payload.intent_skipped) {
    return new Set();
  }

  return new Set(payload.selected_intents);
};

export const buildRecommendationSignals = ({
  course,
  progressionLedger,
  onboardingIntent,
  personalizationState,
  mistakeLedger = {},
  speakingAttempts = [],
}: RecommendationSignalInput): RecommendationSignal[] => {
  const intentSet = toIntentSet(onboardingIntent);
  const sharedState =
    personalizationState ??
    buildSharedPersonalizationState({
      mistakeLedger,
      speakingAttempts,
    });

  return course.lessons.map((lesson) => {
    const lessonState = sharedState.lessons[lesson.id];
    const mistakeCount = lessonState?.totalMistakes ?? 0;
    const mistakeScore = Math.min(50, mistakeCount * 10);
    const intentMatches = lesson.prioritizedIntents.filter((intent) => intentSet.has(intent)).length;
    const intentScore = intentMatches > 0 ? 8 + (intentMatches - 1) * 2 : 0;
    const progressRecord = progressionLedger[lesson.id];
    const progressScore = progressRecord
      ? progressRecord.passed
        ? 0
        : 6
      : 4;
    const needsWorkSpeakingAttempts = lessonState?.needsWorkSpeakingAttempts ?? 0;
    const speakingScore = Math.min(12, needsWorkSpeakingAttempts * 3);
    const totalScore = mistakeScore + intentScore + progressScore + speakingScore;
    const reasonTags: RecommendationSignal["reasonTags"] = [];

    if (mistakeScore > 0) {
      reasonTags.push("mistake");
    }
    if (intentScore > 0) {
      reasonTags.push("intent");
    }
    if (progressScore > 0) {
      reasonTags.push("progress");
    }
    if (speakingScore > 0) {
      reasonTags.push("speaking");
    }

    return {
      lessonId: lesson.id,
      mistakeScore,
      intentScore,
      progressScore,
      speakingScore,
      totalScore,
      reasonTags,
    };
  });
};
