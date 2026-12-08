import type { LessonExercise } from "../types/exercise";

export type LessonSequenceStageId =
  | "learn"
  | "recognize"
  | "listen"
  | "speak"
  | "build"
  | "type"
  | "write"
  | "conversation"
  | "review";

export type LessonSequenceEntry = {
  exerciseId: string;
  exerciseType: LessonExercise["type"];
  stageId: LessonSequenceStageId;
  stepNumber: number;
  totalSteps: number;
  stageOccurrence: number;
  stageTotal: number;
  labelKey: string;
  descriptionKey: string;
};

export const LESSON_SEQUENCE_STAGE_ORDER: readonly LessonSequenceStageId[] = [
  "learn",
  "recognize",
  "listen",
  "speak",
  "build",
  "type",
  "write",
  "conversation",
  "review",
];

const EXERCISE_TYPE_TO_STAGE: Record<LessonExercise["type"], LessonSequenceStageId> = {
  grammar_tip: "learn",
  multiple_choice: "recognize",
  listen_select: "listen",
  listen_type: "listen",
  speak_repeat: "speak",
  tap_order: "build",
  short_text: "type",
  guided_writing: "write",
  conversation_reply: "conversation",
};

export const resolveLessonSequenceStage = (
  exercise: Pick<LessonExercise, "type">
): LessonSequenceStageId => {
  return EXERCISE_TYPE_TO_STAGE[exercise.type] ?? "review";
};

export const buildLessonSequence = (
  exercises: readonly LessonExercise[]
): LessonSequenceEntry[] => {
  const totalSteps = exercises.length;
  const stageTotals = exercises.reduce<Record<LessonSequenceStageId, number>>((totals, exercise) => {
    const stageId = resolveLessonSequenceStage(exercise);
    totals[stageId] += 1;
    return totals;
  }, createEmptyStageCounts());
  const stageSeenCounts = createEmptyStageCounts();

  return exercises.map((exercise, index) => {
    const stageId = resolveLessonSequenceStage(exercise);
    const stageOccurrence = stageSeenCounts[stageId] + 1;
    stageSeenCounts[stageId] = stageOccurrence;

    return {
      exerciseId: exercise.id,
      exerciseType: exercise.type,
      stageId,
      stepNumber: index + 1,
      totalSteps,
      stageOccurrence,
      stageTotal: stageTotals[stageId],
      labelKey: `sequence.stages.${stageId}.label`,
      descriptionKey: `sequence.stages.${stageId}.description`,
    };
  });
};

export const selectCurrentLessonSequenceEntry = (
  exercises: readonly LessonExercise[],
  stepIndex: number
): LessonSequenceEntry | null => {
  if (stepIndex < 0 || stepIndex >= exercises.length) {
    return null;
  }

  return buildLessonSequence(exercises)[stepIndex] ?? null;
};

const createEmptyStageCounts = (): Record<LessonSequenceStageId, number> => {
  return {
    learn: 0,
    recognize: 0,
    listen: 0,
    speak: 0,
    build: 0,
    type: 0,
    write: 0,
    conversation: 0,
    review: 0,
  };
};
