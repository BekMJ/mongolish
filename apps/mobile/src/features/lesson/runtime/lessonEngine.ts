import { parseLessonSessionPayload } from "../schemas/exerciseSchema";
import { gradeExercise } from "../grading/gradeExercise";
import { ExerciseAnswer, LessonExercise, LessonSessionPayload } from "../types/exercise";
import type { SpeakingFeedbackMetadata } from "../types/feedback";

export type LessonSessionStatus = "in_progress" | "feedback" | "completed";

export type LessonGradeResult = {
  isCorrect: boolean;
  scoreDelta: number;
  hintKey: string | null;
  reinforcementKey: string | null;
  explanationKey?: string;
  speakingFeedback?: SpeakingFeedbackMetadata;
};

export type LessonGraderInput = {
  exercise: LessonExercise;
  answer: ExerciseAnswer;
  attempt: number;
  stepIndex: number;
};

export type LessonGrader = (input: LessonGraderInput) => LessonGradeResult;

export type LessonStepFeedback = {
  exerciseId: string;
  submittedAnswer: ExerciseAnswer;
  attempt: number;
  isCorrect: boolean;
  scoreDelta: number;
  hintKey: string | null;
  reinforcementKey: string | null;
  explanationKey?: string;
  speakingFeedback?: SpeakingFeedbackMetadata;
};

export type LessonSessionState = {
  lesson: LessonSessionPayload;
  stepIndex: number;
  status: LessonSessionStatus;
  attemptsByExerciseId: Record<string, number>;
  feedback: LessonStepFeedback | null;
  score: number;
  completedSteps: number;
  grader: LessonGrader;
};

export type LessonEngineAction =
  | {
      type: "SUBMIT_ANSWER";
      answer: ExerciseAnswer;
    }
  | {
      type: "RETRY_ITEM";
    }
  | {
      type: "CONTINUE";
    }
  | {
      type: "FINISH_LESSON";
    };

type CreateLessonSessionStateOptions = {
  grader?: LessonGrader;
};

export const getCurrentExercise = (state: LessonSessionState): LessonExercise | null => {
  return state.lesson.exercises[state.stepIndex] ?? null;
};

export const defaultLessonGrader: LessonGrader = (input) => {
  return gradeExercise(input);
};

const resolveSubmitTransition = (
  state: LessonSessionState,
  answer: ExerciseAnswer
): LessonSessionState => {
  if (state.status !== "in_progress") {
    return state;
  }

  const exercise = getCurrentExercise(state);
  if (!exercise) {
    return {
      ...state,
      status: "completed",
      feedback: null,
      completedSteps: state.lesson.exercises.length,
    };
  }

  const attempt = (state.attemptsByExerciseId[exercise.id] ?? 0) + 1;
  const result = state.grader({
    exercise,
    answer,
    attempt,
    stepIndex: state.stepIndex,
  });
  const nextScore = state.score + result.scoreDelta;
  const nextCompletedSteps = result.isCorrect
    ? Math.min(state.lesson.exercises.length, state.completedSteps + 1)
    : state.completedSteps;

  return {
    ...state,
    status: "feedback",
    attemptsByExerciseId: {
      ...state.attemptsByExerciseId,
      [exercise.id]: attempt,
    },
    feedback: {
      exerciseId: exercise.id,
      submittedAnswer: answer,
      attempt,
      isCorrect: result.isCorrect,
      scoreDelta: result.scoreDelta,
      hintKey: result.hintKey,
      reinforcementKey: result.reinforcementKey,
      explanationKey: result.explanationKey,
      speakingFeedback: result.speakingFeedback,
    },
    score: nextScore,
    completedSteps: nextCompletedSteps,
  };
};

const resolveRetryTransition = (state: LessonSessionState): LessonSessionState => {
  if (state.status !== "feedback") {
    return state;
  }

  return {
    ...state,
    status: "in_progress",
    feedback: null,
  };
};

const resolveContinueTransition = (state: LessonSessionState): LessonSessionState => {
  if (state.status !== "feedback") {
    return state;
  }

  const nextStepIndex = state.stepIndex + 1;

  if (nextStepIndex >= state.lesson.exercises.length) {
    return {
      ...state,
      status: "completed",
      feedback: null,
    };
  }

  return {
    ...state,
    stepIndex: nextStepIndex,
    status: "in_progress",
    feedback: null,
  };
};

const resolveFinishTransition = (state: LessonSessionState): LessonSessionState => {
  return {
    ...state,
    status: "completed",
    feedback: null,
  };
};

export const reduceLessonSession = (
  state: LessonSessionState,
  action: LessonEngineAction
): LessonSessionState => {
  switch (action.type) {
    case "SUBMIT_ANSWER":
      return resolveSubmitTransition(state, action.answer);
    case "RETRY_ITEM":
      return resolveRetryTransition(state);
    case "CONTINUE":
      return resolveContinueTransition(state);
    case "FINISH_LESSON":
      return resolveFinishTransition(state);
    default:
      return state;
  }
};

export const createLessonSessionState = (
  lessonPayload: LessonSessionPayload,
  options: CreateLessonSessionStateOptions = {}
): LessonSessionState => {
  const parsedLessonPayload = parseLessonSessionPayload(lessonPayload);

  return {
    lesson: parsedLessonPayload,
    stepIndex: 0,
    status: "in_progress",
    attemptsByExerciseId: {},
    feedback: null,
    score: 0,
    completedSteps: 0,
    grader: options.grader ?? defaultLessonGrader,
  };
};

export const submitExerciseAnswer = (
  state: LessonSessionState,
  answer: ExerciseAnswer
): LessonSessionState => {
  return reduceLessonSession(state, {
    type: "SUBMIT_ANSWER",
    answer,
  });
};

export const retryExercise = (state: LessonSessionState): LessonSessionState => {
  return reduceLessonSession(state, {
    type: "RETRY_ITEM",
  });
};

export const continueAfterFeedback = (state: LessonSessionState): LessonSessionState => {
  return reduceLessonSession(state, {
    type: "CONTINUE",
  });
};

export const finishLessonSession = (state: LessonSessionState): LessonSessionState => {
  return reduceLessonSession(state, {
    type: "FINISH_LESSON",
  });
};
