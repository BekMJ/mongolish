import AsyncStorage from "@react-native-async-storage/async-storage";
import { z } from "zod";
import type { LessonProgressionRecord } from "../../curriculum/progression/progressionLedger";
import {
  HABIT_PREFERENCES_SCHEMA_VERSION,
  type HabitPreferencesPayload,
} from "../../habits/storage/habitPreferencesStorage";
import type { ExerciseType } from "../../lesson/types/exercise";
import type { PersistMistakeEventInput } from "../../personalization/storage/mistakeLedgerStorage";
import type {
  SpeakingAttemptEvent,
} from "../../speaking/storage/speakingAttemptStorage";

export const OFFLINE_OPERATION_LOG_STORAGE_KEY = "nomadlingo.offline.operations.v1";
export const OFFLINE_OPERATION_LOG_MAX = 500;

export type OfflineOperationType =
  | "lesson_progress"
  | "speaking_attempt"
  | "mistake_event"
  | "habit_preferences";

export type OfflineLessonProgressPayload = {
  lessonId: string;
  record: LessonProgressionRecord;
};

export type OfflineSpeakingAttemptPayload = {
  event: SpeakingAttemptEvent;
};

export type OfflineMistakeEventPayload = PersistMistakeEventInput & {
  capturedAt: string;
};

export type OfflineHabitPreferencesPayload = {
  preferences: HabitPreferencesPayload;
};

export type OfflineOperationPayloadByType = {
  lesson_progress: OfflineLessonProgressPayload;
  speaking_attempt: OfflineSpeakingAttemptPayload;
  mistake_event: OfflineMistakeEventPayload;
  habit_preferences: OfflineHabitPreferencesPayload;
};

export type OfflineOperation = {
  opId: string;
  userId: string | null;
  capturedAt: string;
  ackedAt: string | null;
} & {
  [Type in OfflineOperationType]: {
    type: Type;
    payload: OfflineOperationPayloadByType[Type];
  };
}[OfflineOperationType];

export type OfflineOperationLogStorage = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
};

type OfflineOperationLogPayload = {
  version: 1;
  operations: OfflineOperation[];
};

export type AppendOfflineOperationInput<Type extends OfflineOperationType = OfflineOperationType> = {
  opId: string;
  userId: string | null;
} & {
  [Key in Type]: {
    type: Key;
    payload: OfflineOperationPayloadByType[Key];
  };
}[Type];

const defaultStorage: OfflineOperationLogStorage = AsyncStorage;

const isoDateTimeSchema = z.string().datetime({ offset: true });
const exerciseTypeSchema: z.ZodType<ExerciseType> = z.enum([
  "grammar_tip",
  "multiple_choice",
  "tap_order",
  "short_text",
  "listen_select",
  "listen_type",
  "speak_repeat",
  "guided_writing",
  "conversation_reply",
]);
const itemReviewStateSchema = z
  .object({
    itemId: z.string().min(1),
    skillDimension: z.enum(["vocabulary", "grammar", "listening", "speaking", "writing", "conversation"]),
    lastSeenAt: z.string().min(1),
    attempts: z.number().int().nonnegative(),
    correctCount: z.number().int().nonnegative(),
    mistakeCount: z.number().int().nonnegative(),
    strength: z.number().min(0).max(1),
    dueAt: z.string().min(1),
  })
  .strict();
const lessonProgressionRecordSchema: z.ZodType<LessonProgressionRecord> = z
  .object({
    attempts: z.number().int().nonnegative(),
    bestAccuracy: z.number().min(0).max(1),
    passed: z.boolean(),
    completedAt: z.string(),
    xpEarned: z.number().int().nonnegative().optional(),
    gemsEarned: z.number().int().nonnegative().optional(),
    heartsUsed: z.number().int().nonnegative().optional(),
    checkpointPassed: z.boolean().optional(),
    itemMistakes: z.record(z.string(), z.number().int().nonnegative()).optional(),
    itemLastSeenAt: z.record(z.string(), z.string()).optional(),
    itemStrength: z.record(z.string(), z.number().min(0).max(1)).optional(),
    itemReviewState: z.record(z.string(), itemReviewStateSchema).optional(),
  })
  .strict();
const speakingAttemptEventSchema: z.ZodType<SpeakingAttemptEvent> = z
  .object({
    attemptId: z.string().min(1),
    lessonId: z.string().min(1),
    promptId: z.string().min(1),
    exerciseId: z.string().min(1),
    attempt: z.number().int().positive(),
    status: z.enum(["recorded", "permission_denied", "unavailable"]),
    band: z.enum(["good", "improving", "needs_work"]),
    hintCategory: z.enum(["clarity", "rhythm", "technical"]),
    reliability: z.enum(["high", "medium", "low"]),
    source: z.enum(["heuristic", "provider", "fallback"]),
    fallbackReason: z
      .enum(["permission_denied", "unavailable", "timeout", "provider_error", "invalid_payload"])
      .optional(),
    numericScore: z.number().min(0).max(100),
    hintPolicyKey: z.string().min(1),
    recordingUri: z.string().min(1).nullable(),
    durationMs: z.number().int().nonnegative().nullable(),
    capturedAt: isoDateTimeSchema,
  })
  .strict();
const habitPreferencesPayloadSchema: z.ZodType<HabitPreferencesPayload> = z
  .object({
    version: z.literal(HABIT_PREFERENCES_SCHEMA_VERSION),
    goal: z
      .object({
        activeLessonsPerDay: z.number().int().min(1).max(5),
        activeEffectiveFromDayKey: z.string().nullable(),
        pendingLessonsPerDay: z.number().int().min(1).max(5).nullable(),
        pendingEffectiveFromDayKey: z.string().nullable(),
      })
      .strict(),
    streak: z
      .object({
        currentStreak: z.number().int().nonnegative(),
        longestStreak: z.number().int().nonnegative(),
        lastAchievedDayKey: z.string().nullable(),
        lastEvaluatedDayKey: z.string().nullable(),
      })
      .strict(),
    reminder: z
      .object({
        enabled: z.boolean(),
        localTime: z.string().min(1),
        timezone: z.string().min(1).nullable(),
        lastScheduledNotificationId: z.string().min(1).nullable(),
      })
      .strict(),
    updatedAt: isoDateTimeSchema,
  })
  .strict();

const offlineOperationSchema: z.ZodType<OfflineOperation> = z.discriminatedUnion("type", [
  z
    .object({
      opId: z.string().min(1),
      userId: z.string().min(1).nullable(),
      type: z.literal("lesson_progress"),
      payload: z
        .object({
          lessonId: z.string().min(1),
          record: lessonProgressionRecordSchema,
        })
        .strict(),
      capturedAt: isoDateTimeSchema,
      ackedAt: isoDateTimeSchema.nullable(),
    })
    .strict(),
  z
    .object({
      opId: z.string().min(1),
      userId: z.string().min(1).nullable(),
      type: z.literal("speaking_attempt"),
      payload: z
        .object({
          event: speakingAttemptEventSchema,
        })
        .strict(),
      capturedAt: isoDateTimeSchema,
      ackedAt: isoDateTimeSchema.nullable(),
    })
    .strict(),
  z
    .object({
      opId: z.string().min(1),
      userId: z.string().min(1).nullable(),
      type: z.literal("mistake_event"),
      payload: z
        .object({
          eventId: z.string().min(1),
          lessonId: z.string().min(1),
          exerciseType: exerciseTypeSchema,
          hintKey: z.string().min(1).nullable(),
          capturedAt: isoDateTimeSchema,
        })
        .strict(),
      capturedAt: isoDateTimeSchema,
      ackedAt: isoDateTimeSchema.nullable(),
    })
    .strict(),
  z
    .object({
      opId: z.string().min(1),
      userId: z.string().min(1).nullable(),
      type: z.literal("habit_preferences"),
      payload: z
        .object({
          preferences: habitPreferencesPayloadSchema,
        })
        .strict(),
      capturedAt: isoDateTimeSchema,
      ackedAt: isoDateTimeSchema.nullable(),
    })
    .strict(),
]);

const offlineOperationLogPayloadSchema: z.ZodType<OfflineOperationLogPayload> = z
  .object({
    version: z.literal(1),
    operations: z.array(offlineOperationSchema),
  })
  .strict();

const parsePayload = (rawPayload: string | null): OfflineOperationLogPayload => {
  if (!rawPayload) {
    return {
      version: 1,
      operations: [],
    };
  }

  try {
    return offlineOperationLogPayloadSchema.parse(JSON.parse(rawPayload));
  } catch {
    return {
      version: 1,
      operations: [],
    };
  }
};

const persistPayload = async (
  payload: OfflineOperationLogPayload,
  storage: OfflineOperationLogStorage
): Promise<void> => {
  await storage.setItem(OFFLINE_OPERATION_LOG_STORAGE_KEY, JSON.stringify(payload));
};

const pruneOperations = (operations: OfflineOperation[]): OfflineOperation[] => {
  if (operations.length <= OFFLINE_OPERATION_LOG_MAX) {
    return operations;
  }

  const acked = operations.filter((operation) => operation.ackedAt !== null);
  const pending = operations.filter((operation) => operation.ackedAt === null);
  const overflowCount = operations.length - OFFLINE_OPERATION_LOG_MAX;
  const nextAcked = acked.slice(Math.min(overflowCount, acked.length));

  return [...nextAcked, ...pending].slice(-OFFLINE_OPERATION_LOG_MAX);
};

const byOperationOrder = (left: OfflineOperation, right: OfflineOperation): number => {
  return (
    left.capturedAt.localeCompare(right.capturedAt) ||
    left.opId.localeCompare(right.opId)
  );
};

export async function readOfflineOperationLog(
  storage: OfflineOperationLogStorage = defaultStorage
): Promise<OfflineOperation[]> {
  const rawPayload = await storage.getItem(OFFLINE_OPERATION_LOG_STORAGE_KEY);
  return parsePayload(rawPayload).operations.sort(byOperationOrder);
}

export async function appendOfflineOperation(
  input: AppendOfflineOperationInput,
  storage: OfflineOperationLogStorage = defaultStorage,
  capturedAt = new Date().toISOString()
): Promise<{ stored: boolean; total: number; operation: OfflineOperation }> {
  const rawPayload = await storage.getItem(OFFLINE_OPERATION_LOG_STORAGE_KEY);
  const payload = parsePayload(rawPayload);
  const existing = payload.operations.find((operation) => operation.opId === input.opId);

  if (existing) {
    return {
      stored: false,
      total: payload.operations.length,
      operation: existing,
    };
  }

  const operation = offlineOperationSchema.parse({
    opId: input.opId,
    userId: input.userId,
    type: input.type,
    payload: input.payload,
    capturedAt,
    ackedAt: null,
  });
  const nextOperations = pruneOperations([...payload.operations, operation]).sort(byOperationOrder);

  await persistPayload(
    {
      version: 1,
      operations: nextOperations,
    },
    storage
  );

  return {
    stored: true,
    total: nextOperations.length,
    operation,
  };
}

export async function readPendingOfflineOperations(
  userId: string,
  storage: OfflineOperationLogStorage = defaultStorage
): Promise<OfflineOperation[]> {
  const operations = await readOfflineOperationLog(storage);
  return operations.filter((operation) => {
    return operation.ackedAt === null && (operation.userId === null || operation.userId === userId);
  });
}

export async function markOfflineOperationsAcked(
  opIds: string[],
  storage: OfflineOperationLogStorage = defaultStorage,
  ackedAt = new Date().toISOString()
): Promise<number> {
  if (opIds.length === 0) {
    return 0;
  }

  const rawPayload = await storage.getItem(OFFLINE_OPERATION_LOG_STORAGE_KEY);
  const payload = parsePayload(rawPayload);
  const opIdSet = new Set(opIds);
  let changedCount = 0;

  const nextOperations = payload.operations.map((operation) => {
    if (!opIdSet.has(operation.opId) || operation.ackedAt !== null) {
      return operation;
    }

    changedCount += 1;
    return {
      ...operation,
      ackedAt,
    };
  });

  if (changedCount === 0) {
    return 0;
  }

  await persistPayload(
    {
      version: 1,
      operations: nextOperations,
    },
    storage
  );

  return changedCount;
}

export async function clearOfflineOperationLog(
  storage: OfflineOperationLogStorage = defaultStorage
): Promise<void> {
  await storage.removeItem(OFFLINE_OPERATION_LOG_STORAGE_KEY);
}
