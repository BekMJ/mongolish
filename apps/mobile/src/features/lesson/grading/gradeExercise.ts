import {
  ExerciseAnswer,
  LessonExercise,
  SpeakRepeatAnswer,
} from "../types/exercise";
import {
  isPassingPronunciationBand,
  scorePronunciationHeuristic,
} from "../../speaking/scoring/pronunciationScorer";
import {
  getSpeakingExplanationKey,
  getSpeakingHintKey,
  getSpeakingReinforcementKey,
} from "../feedback/speakingHintMap";
import type { SpeakingFeedbackMetadata } from "../types/feedback";

export type GradeExerciseInput = {
  exercise: LessonExercise;
  answer: ExerciseAnswer;
  attempt: number;
  stepIndex: number;
};

export type GradeExerciseResult = {
  isCorrect: boolean;
  scoreDelta: number;
  hintKey: string | null;
  reinforcementKey: string | null;
  explanationKey?: string;
  speakingFeedback?: SpeakingFeedbackMetadata;
};

const CORRECT_SCORE_DELTA = 1;
const EXPLANATION_KEYS = {
  selection: {
    noChoice: "feedback.explanations.selection.noChoice",
    invalidChoice: "feedback.explanations.selection.invalidChoice",
    wrongChoice: "feedback.explanations.selection.wrongChoice",
  },
  order: {
    empty: "feedback.explanations.order.empty",
    missingOrExtra: "feedback.explanations.order.missingOrExtra",
    reversed: "feedback.explanations.order.reversed",
    invalidToken: "feedback.explanations.order.invalidToken",
    wrongOrder: "feedback.explanations.order.wrongOrder",
  },
  shortText: {
    empty: "feedback.explanations.shortText.empty",
    caseMismatch: "feedback.explanations.shortText.caseMismatch",
    punctuationMismatch: "feedback.explanations.shortText.punctuationMismatch",
  },
  rubric: {
    tooShort: "feedback.explanations.rubric.tooShort",
    missingPhrase: "feedback.explanations.rubric.missingPhrase",
    missingGrammar: "feedback.explanations.rubric.missingGrammar",
    missingPunctuation: "feedback.explanations.rubric.missingPunctuation",
  },
} as const;

const normalizeText = (value: string, caseSensitive: boolean): string => {
  const normalized = value.normalize("NFC").trim();
  return caseSensitive ? normalized : normalized.toLowerCase();
};

const areStringArraysEqual = (left: string[], right: string[]): boolean => {
  return left.length === right.length && left.every((value, index) => value === right[index]);
};

const normalizeCaseInsensitiveText = (value: string): string => {
  return value.normalize("NFC").trim().toLowerCase();
};

const stripSimplePunctuation = (value: string): string => {
  return value.normalize("NFC").replace(/[^\p{L}\p{N}\s]/gu, "").trim();
};

const buildGradeResult = (
  exercise: LessonExercise,
  isCorrect: boolean,
  explanationKey?: string
): GradeExerciseResult => {
  const result: GradeExerciseResult = {
    isCorrect,
    scoreDelta: isCorrect ? CORRECT_SCORE_DELTA : 0,
    hintKey: isCorrect ? null : exercise.hintKey,
    reinforcementKey: isCorrect ? exercise.reinforcementKey : null,
  };

  if (!isCorrect && explanationKey) {
    result.explanationKey = explanationKey;
  }

  return result;
};

const gradeMultipleChoiceAnswer = (
  exercise: Extract<LessonExercise, { type: "grammar_tip" | "multiple_choice" | "listen_select" }>,
  answer: ExerciseAnswer
): GradeExerciseResult => {
  const submittedChoiceId = typeof answer === "string" ? answer : "";
  const isCorrect = submittedChoiceId === exercise.correctChoiceId;
  const choices = exercise.type === "grammar_tip" ? exercise.checkChoices : exercise.choices;
  let explanationKey: string | undefined;

  if (!isCorrect) {
    if (!submittedChoiceId.trim()) {
      explanationKey = EXPLANATION_KEYS.selection.noChoice;
    } else if (!choices.some((choice) => choice.id === submittedChoiceId)) {
      explanationKey = EXPLANATION_KEYS.selection.invalidChoice;
    } else {
      explanationKey = EXPLANATION_KEYS.selection.wrongChoice;
    }
  }

  return buildGradeResult(exercise, isCorrect, explanationKey);
};

const gradeTapOrderAnswer = (
  exercise: Extract<LessonExercise, { type: "tap_order" }>,
  answer: ExerciseAnswer
): GradeExerciseResult => {
  const submittedOrder = Array.isArray(answer) ? answer : [];
  const isCorrect = areStringArraysEqual(submittedOrder, exercise.expectedOrder);
  let explanationKey: string | undefined;

  if (!isCorrect) {
    if (submittedOrder.length === 0) {
      explanationKey = EXPLANATION_KEYS.order.empty;
    } else if (submittedOrder.length !== exercise.expectedOrder.length) {
      explanationKey = EXPLANATION_KEYS.order.missingOrExtra;
    } else if (areStringArraysEqual([...submittedOrder].reverse(), exercise.expectedOrder)) {
      explanationKey = EXPLANATION_KEYS.order.reversed;
    } else if (submittedOrder.some((tokenId) => !exercise.expectedOrder.includes(tokenId))) {
      explanationKey = EXPLANATION_KEYS.order.invalidToken;
    } else {
      explanationKey = EXPLANATION_KEYS.order.wrongOrder;
    }
  }

  return buildGradeResult(exercise, isCorrect, explanationKey);
};

const gradeShortTextAnswer = (
  exercise: Extract<LessonExercise, { type: "short_text" | "listen_type" }>,
  answer: ExerciseAnswer
): GradeExerciseResult => {
  const submittedText = typeof answer === "string" ? answer : "";
  const caseSensitive = "caseSensitive" in exercise ? exercise.caseSensitive ?? false : false;
  const normalizedAnswer = normalizeText(submittedText, caseSensitive);
  const acceptedAnswers = [
    ...exercise.acceptedAnswers,
    ...("acceptedScriptAnswers" in exercise ? exercise.acceptedScriptAnswers ?? [] : []).flatMap((candidate) => [
      candidate.cyrillic,
      candidate.romanized,
    ]),
  ].map((candidate) => normalizeText(candidate, caseSensitive));
  const isCorrect = acceptedAnswers.includes(normalizedAnswer);
  let explanationKey: string | undefined;

  if (!isCorrect) {
    const submittedTrimmed = submittedText.trim();

    if (!submittedTrimmed) {
      explanationKey = EXPLANATION_KEYS.shortText.empty;
    } else if (caseSensitive) {
      const normalizedCaseInsensitiveAnswer = normalizeCaseInsensitiveText(submittedText);
      const acceptedCaseInsensitiveAnswers = [
        ...exercise.acceptedAnswers,
        ...("acceptedScriptAnswers" in exercise ? exercise.acceptedScriptAnswers ?? [] : []).flatMap((candidate) => [
          candidate.cyrillic,
          candidate.romanized,
        ]),
      ].map(normalizeCaseInsensitiveText);

      if (acceptedCaseInsensitiveAnswers.includes(normalizedCaseInsensitiveAnswer)) {
        explanationKey = EXPLANATION_KEYS.shortText.caseMismatch;
      }
    }

    if (!explanationKey) {
      const submittedWithoutPunctuation = stripSimplePunctuation(submittedTrimmed).toLowerCase();
      const acceptedWithoutPunctuation = [
        ...exercise.acceptedAnswers,
        ...("acceptedScriptAnswers" in exercise ? exercise.acceptedScriptAnswers ?? [] : []).flatMap((candidate) => [
          candidate.cyrillic,
          candidate.romanized,
        ]),
      ].map((candidate) => stripSimplePunctuation(candidate).toLowerCase());

      if (
        submittedWithoutPunctuation.length > 0 &&
        acceptedWithoutPunctuation.includes(submittedWithoutPunctuation)
      ) {
        explanationKey = EXPLANATION_KEYS.shortText.punctuationMismatch;
      }
    }
  }

  return buildGradeResult(exercise, isCorrect, explanationKey);
};

const countWords = (value: string): number => {
  return value
    .trim()
    .split(/\s+/u)
    .filter(Boolean).length;
};

const includesNormalizedPhrase = (answer: string, phrase: string): boolean => {
  return normalizeCaseInsensitiveText(answer).includes(normalizeCaseInsensitiveText(phrase));
};

const gradeRubricAnswer = (
  exercise: Extract<LessonExercise, { type: "guided_writing" | "conversation_reply" }>,
  answer: ExerciseAnswer
): GradeExerciseResult => {
  const submittedText = typeof answer === "string" ? answer : "";
  const normalized = submittedText.trim();
  let explanationKey: string | undefined;

  if (countWords(normalized) < exercise.rubric.minWords) {
    explanationKey = EXPLANATION_KEYS.rubric.tooShort;
  } else if (!exercise.rubric.requiredPhrases.some((phrase) => includesNormalizedPhrase(normalized, phrase))) {
    explanationKey = EXPLANATION_KEYS.rubric.missingPhrase;
  } else if (!exercise.rubric.targetGrammar.some((pattern) => includesNormalizedPhrase(normalized, pattern))) {
    explanationKey = EXPLANATION_KEYS.rubric.missingGrammar;
  } else if (exercise.rubric.punctuationRequired && !/[.!?]$/u.test(normalized)) {
    explanationKey = EXPLANATION_KEYS.rubric.missingPunctuation;
  }

  return buildGradeResult(exercise, !explanationKey, explanationKey);
};

const normalizeSpeakRepeatAnswer = (
  answer: ExerciseAnswer,
  attempt: number
): SpeakRepeatAnswer => {
  if (typeof answer !== "object" || !answer || !("status" in answer)) {
    return {
      status: "unavailable",
      attemptIndex: attempt,
      recordingUri: null,
      durationMs: null,
    };
  }

  return {
    status:
      answer.status === "recorded" ||
      answer.status === "permission_denied" ||
      answer.status === "unavailable"
        ? answer.status
        : "unavailable",
    attemptIndex: typeof answer.attemptIndex === "number" ? answer.attemptIndex : attempt,
    recordingUri: typeof answer.recordingUri === "string" ? answer.recordingUri : null,
    durationMs: typeof answer.durationMs === "number" ? answer.durationMs : null,
  };
};

const gradeSpeakRepeatAnswer = (
  exercise: Extract<LessonExercise, { type: "speak_repeat" }>,
  answer: ExerciseAnswer,
  attempt: number
): GradeExerciseResult => {
  const normalizedAnswer = normalizeSpeakRepeatAnswer(answer, attempt);
  const scoreResult = scorePronunciationHeuristic({
    status: normalizedAnswer.status,
    recordingUri: normalizedAnswer.recordingUri,
    durationMs: normalizedAnswer.durationMs,
    attemptIndex: normalizedAnswer.attemptIndex,
  });
  const isCorrect = isPassingPronunciationBand(scoreResult.band);
  const reinforcementKey = getSpeakingReinforcementKey(scoreResult);
  const hintKey = getSpeakingHintKey(scoreResult);
  const explanationKey = getSpeakingExplanationKey(scoreResult);

  return {
    isCorrect,
    scoreDelta: isCorrect ? CORRECT_SCORE_DELTA : 0,
    hintKey: isCorrect ? null : hintKey || exercise.hintKey,
    reinforcementKey: isCorrect ? reinforcementKey || exercise.reinforcementKey : null,
    explanationKey: isCorrect ? undefined : explanationKey,
    speakingFeedback: {
      band: scoreResult.band,
      hintCategory: scoreResult.hintCategory,
      reliability: scoreResult.reliability,
      numericScore: scoreResult.numericScore,
      source: scoreResult.source,
      fallbackReason: scoreResult.fallbackReason,
    },
  };
};

export const gradeExercise = ({ exercise, answer, attempt }: GradeExerciseInput): GradeExerciseResult => {
  switch (exercise.type) {
    case "grammar_tip":
    case "multiple_choice":
    case "listen_select":
      return gradeMultipleChoiceAnswer(exercise, answer);
    case "tap_order":
      return gradeTapOrderAnswer(exercise, answer);
    case "short_text":
    case "listen_type":
      return gradeShortTextAnswer(exercise, answer);
    case "speak_repeat":
      return gradeSpeakRepeatAnswer(exercise, answer, attempt);
    case "guided_writing":
    case "conversation_reply":
      return gradeRubricAnswer(exercise, answer);
    default:
      return buildGradeResult(exercise, false);
  }
};
