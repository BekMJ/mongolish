import type {
  PronunciationFallbackReason,
  PronunciationHintCategory,
  PronunciationReliability,
  PronunciationScoreBand,
  PronunciationScoreSource,
} from "../../speaking/scoring/pronunciationScorer";

export type SpeakingFeedbackMetadata = {
  band: PronunciationScoreBand;
  hintCategory: PronunciationHintCategory;
  reliability: PronunciationReliability;
  numericScore: number;
  source: PronunciationScoreSource;
  fallbackReason?: PronunciationFallbackReason;
};
