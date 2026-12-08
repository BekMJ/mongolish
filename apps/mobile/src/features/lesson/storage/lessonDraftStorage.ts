import AsyncStorage from "@react-native-async-storage/async-storage";
import { z } from "zod";
import { LessonStepFeedback } from "../runtime/lessonEngine";

export const LESSON_DRAFT_STORAGE_KEY_PREFIX = "nomadlingo.lesson.draft";
export const LESSON_DRAFT_SCHEMA_VERSION = 1;

export type LessonDraftStorage = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
};

export type LessonDraftSnapshot = {
  lessonId: string;
  stepIndex: number;
  status: "in_progress" | "feedback";
  attemptsByExerciseId: Record<string, number>;
  feedback: LessonStepFeedback | null;
  score: number;
  completedSteps: number;
};

export type PersistLessonDraftInput = LessonDraftSnapshot;

export type LessonDraftPayload = LessonDraftSnapshot & {
  version: typeof LESSON_DRAFT_SCHEMA_VERSION;
  capturedAt: string;
};

const defaultStorage: LessonDraftStorage = AsyncStorage;

const nonNegativeIntegerSchema = z.number().int().nonnegative();

const speakRepeatAnswerSchema = z
  .object({
    status: z.enum(["recorded", "permission_denied", "unavailable"]),
    attemptIndex: nonNegativeIntegerSchema,
    recordingUri: z.string().min(1).nullable(),
    durationMs: nonNegativeIntegerSchema.nullable(),
  })
  .strict();

const speakingFeedbackMetadataSchema = z
  .object({
    band: z.enum(["good", "improving", "needs_work"]),
    hintCategory: z.enum(["clarity", "rhythm", "technical"]),
    reliability: z.enum(["high", "medium", "low"]),
    numericScore: z.number().min(0).max(100),
    source: z.enum(["heuristic", "provider", "fallback"]),
    fallbackReason: z
      .enum(["permission_denied", "unavailable", "timeout", "provider_error", "invalid_payload"])
      .optional(),
  })
  .strict();

const lessonStepFeedbackSchema = z
  .object({
    exerciseId: z.string().min(1),
    submittedAnswer: z.union([z.string(), z.array(z.string().min(1)), speakRepeatAnswerSchema]),
    attempt: nonNegativeIntegerSchema,
    isCorrect: z.boolean(),
    scoreDelta: z.number().int(),
    hintKey: z.string().min(1).nullable(),
    reinforcementKey: z.string().min(1).nullable(),
    explanationKey: z.string().min(1).optional(),
    speakingFeedback: speakingFeedbackMetadataSchema.optional(),
  })
  .strict();

const lessonDraftPayloadSchema = z
  .object({
    version: z.literal(LESSON_DRAFT_SCHEMA_VERSION),
    lessonId: z.string().min(1),
    stepIndex: nonNegativeIntegerSchema,
    status: z.enum(["in_progress", "feedback"]),
    attemptsByExerciseId: z.record(z.string().min(1), nonNegativeIntegerSchema),
    feedback: lessonStepFeedbackSchema.nullable(),
    score: nonNegativeIntegerSchema,
    completedSteps: nonNegativeIntegerSchema,
    capturedAt: z.string().min(1),
  })
  .strict();

const buildDraftPayload = (
  input: PersistLessonDraftInput,
  capturedAt: string
): LessonDraftPayload => {
  return lessonDraftPayloadSchema.parse({
    ...input,
    version: LESSON_DRAFT_SCHEMA_VERSION,
    capturedAt,
  });
};

export const getLessonDraftStorageKey = (lessonId: string): string => {
  return `${LESSON_DRAFT_STORAGE_KEY_PREFIX}.v${LESSON_DRAFT_SCHEMA_VERSION}.${lessonId}`;
};

export async function persistLessonDraft(
  input: PersistLessonDraftInput,
  storage: LessonDraftStorage = defaultStorage,
  capturedAt = new Date().toISOString()
): Promise<LessonDraftPayload> {
  const payload = buildDraftPayload(input, capturedAt);
  await storage.setItem(getLessonDraftStorageKey(payload.lessonId), JSON.stringify(payload));
  return payload;
}

export async function readPersistedLessonDraft(
  lessonId: string,
  storage: LessonDraftStorage = defaultStorage
): Promise<LessonDraftPayload | null> {
  const storageKey = getLessonDraftStorageKey(lessonId);
  const rawPayload = await storage.getItem(storageKey);

  if (!rawPayload) {
    return null;
  }

  try {
    const parsedPayload = lessonDraftPayloadSchema.parse(JSON.parse(rawPayload));

    if (parsedPayload.lessonId !== lessonId) {
      await storage.removeItem(storageKey);
      return null;
    }

    return parsedPayload;
  } catch (_error) {
    await storage.removeItem(storageKey);
    return null;
  }
}

export async function clearPersistedLessonDraft(
  lessonId: string,
  storage: LessonDraftStorage = defaultStorage
): Promise<void> {
  await storage.removeItem(getLessonDraftStorageKey(lessonId));
}
