import { PronunciationScoreResult } from "../../speaking/scoring/pronunciationScorer";

const SPEAKING_HINT_KEYS = {
  good: "feedback:speaking.hints.good",
  improving: "feedback:speaking.hints.improving",
  needsWorkClarity: "feedback:speaking.hints.needsWorkClarity",
  needsWorkRhythm: "feedback:speaking.hints.needsWorkRhythm",
  technicalPermissionDenied: "feedback:speaking.hints.technicalPermissionDenied",
  technicalUnavailable: "feedback:speaking.hints.technicalUnavailable",
  technicalTimeout: "feedback:speaking.hints.technicalTimeout",
  technicalError: "feedback:speaking.hints.technicalError",
  fallback: "feedback:speaking.hints.fallback",
} as const;

const SPEAKING_REINFORCEMENT_KEYS = {
  good: "feedback:speaking.reinforcement.good",
  improving: "feedback:speaking.reinforcement.improving",
} as const;

const SPEAKING_EXPLANATION_KEYS = {
  needsWork: "feedback:speaking.explanations.needsWork",
  technical: "feedback:speaking.explanations.technical",
} as const;

export const getSpeakingHintKey = (result: PronunciationScoreResult): string => {
  if (result.hintCategory === "technical") {
    switch (result.fallbackReason) {
      case "permission_denied":
        return SPEAKING_HINT_KEYS.technicalPermissionDenied;
      case "unavailable":
        return SPEAKING_HINT_KEYS.technicalUnavailable;
      case "timeout":
        return SPEAKING_HINT_KEYS.technicalTimeout;
      case "provider_error":
      case "invalid_payload":
        return SPEAKING_HINT_KEYS.technicalError;
      default:
        return SPEAKING_HINT_KEYS.fallback;
    }
  }

  if (result.band === "good") {
    return SPEAKING_HINT_KEYS.good;
  }

  if (result.band === "improving") {
    return SPEAKING_HINT_KEYS.improving;
  }

  return result.hintCategory === "rhythm"
    ? SPEAKING_HINT_KEYS.needsWorkRhythm
    : SPEAKING_HINT_KEYS.needsWorkClarity;
};

export const getSpeakingReinforcementKey = (result: PronunciationScoreResult): string | null => {
  if (result.band === "good") {
    return SPEAKING_REINFORCEMENT_KEYS.good;
  }

  if (result.band === "improving") {
    return SPEAKING_REINFORCEMENT_KEYS.improving;
  }

  return null;
};

export const getSpeakingExplanationKey = (result: PronunciationScoreResult): string | undefined => {
  if (result.band !== "needs_work") {
    return undefined;
  }

  if (result.hintCategory === "technical") {
    return SPEAKING_EXPLANATION_KEYS.technical;
  }

  return SPEAKING_EXPLANATION_KEYS.needsWork;
};
