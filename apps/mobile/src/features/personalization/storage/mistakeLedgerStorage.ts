import AsyncStorage from "@react-native-async-storage/async-storage";
import { z } from "zod";
import { ExerciseType } from "../../lesson/types/exercise";

export const MISTAKE_LEDGER_STORAGE_KEY = "nomadlingo.personalization.mistake-ledger.v1";

export type MistakeLedgerStorage = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
};

export type MistakeLedgerRecord = {
  lessonId: string;
  totalMistakes: number;
  lastMistakeAt: string;
  byExerciseType: Partial<Record<ExerciseType, number>>;
  recentHintKeys: string[];
};

export type MistakeLedger = Record<string, MistakeLedgerRecord>;

export type PersistMistakeEventInput = {
  eventId: string;
  lessonId: string;
  exerciseType: ExerciseType;
  hintKey: string | null;
};

type MistakeLedgerPayload = {
  version: 1;
  seenEventIds: string[];
  records: MistakeLedger;
};

const defaultStorage: MistakeLedgerStorage = AsyncStorage;

const byExerciseTypeSchema: z.ZodType<Partial<Record<ExerciseType, number>>> = z
  .object({
    grammar_tip: z.number().int().nonnegative().optional(),
    multiple_choice: z.number().int().nonnegative().optional(),
    tap_order: z.number().int().nonnegative().optional(),
    short_text: z.number().int().nonnegative().optional(),
    listen_select: z.number().int().nonnegative().optional(),
    listen_type: z.number().int().nonnegative().optional(),
    speak_repeat: z.number().int().nonnegative().optional(),
    guided_writing: z.number().int().nonnegative().optional(),
    conversation_reply: z.number().int().nonnegative().optional(),
  })
  .strict();

const mistakeLedgerRecordSchema: z.ZodType<MistakeLedgerRecord> = z
  .object({
    lessonId: z.string().min(1),
    totalMistakes: z.number().int().nonnegative(),
    lastMistakeAt: z.string().min(1),
    byExerciseType: byExerciseTypeSchema,
    recentHintKeys: z.array(z.string().min(1)).max(5),
  })
  .strict();

const mistakeLedgerPayloadSchema: z.ZodType<MistakeLedgerPayload> = z
  .object({
    version: z.literal(1),
    seenEventIds: z.array(z.string().min(1)).max(300),
    records: z.record(z.string().min(1), mistakeLedgerRecordSchema),
  })
  .strict();

const EMPTY_LEDGER_PAYLOAD: MistakeLedgerPayload = {
  version: 1,
  seenEventIds: [],
  records: {},
};

const parseMistakeLedgerPayload = (rawPayload: string | null): MistakeLedgerPayload => {
  if (!rawPayload) {
    return EMPTY_LEDGER_PAYLOAD;
  }

  try {
    return mistakeLedgerPayloadSchema.parse(JSON.parse(rawPayload));
  } catch {
    return EMPTY_LEDGER_PAYLOAD;
  }
};

const toNextHintKeys = (currentKeys: string[], hintKey: string | null): string[] => {
  if (!hintKey || hintKey.trim().length === 0) {
    return currentKeys;
  }

  const deduped = [hintKey, ...currentKeys.filter((value) => value !== hintKey)];
  return deduped.slice(0, 5);
};

const trimSeenEventIds = (seenEventIds: string[]): string[] => {
  return seenEventIds.slice(Math.max(0, seenEventIds.length - 300));
};

export async function readMistakeLedger(
  storage: MistakeLedgerStorage = defaultStorage
): Promise<MistakeLedger> {
  const rawPayload = await storage.getItem(MISTAKE_LEDGER_STORAGE_KEY);
  return parseMistakeLedgerPayload(rawPayload).records;
}

export async function persistMistakeEvent(
  input: PersistMistakeEventInput,
  storage: MistakeLedgerStorage = defaultStorage,
  capturedAt = new Date().toISOString()
): Promise<{ stored: boolean; ledger: MistakeLedger }> {
  const rawPayload = await storage.getItem(MISTAKE_LEDGER_STORAGE_KEY);
  const payload = parseMistakeLedgerPayload(rawPayload);

  if (payload.seenEventIds.includes(input.eventId)) {
    return {
      stored: false,
      ledger: payload.records,
    };
  }

  const existing = payload.records[input.lessonId];
  const nextRecord: MistakeLedgerRecord = {
    lessonId: input.lessonId,
    totalMistakes: (existing?.totalMistakes ?? 0) + 1,
    lastMistakeAt: capturedAt,
    byExerciseType: {
      ...(existing?.byExerciseType ?? {}),
      [input.exerciseType]: ((existing?.byExerciseType?.[input.exerciseType] ?? 0) + 1),
    },
    recentHintKeys: toNextHintKeys(existing?.recentHintKeys ?? [], input.hintKey),
  };

  const nextPayload: MistakeLedgerPayload = {
    version: 1,
    seenEventIds: trimSeenEventIds([...payload.seenEventIds, input.eventId]),
    records: {
      ...payload.records,
      [input.lessonId]: nextRecord,
    },
  };

  await storage.setItem(MISTAKE_LEDGER_STORAGE_KEY, JSON.stringify(nextPayload));

  return {
    stored: true,
    ledger: nextPayload.records,
  };
}

export async function clearMistakeLedger(
  storage: MistakeLedgerStorage = defaultStorage
): Promise<void> {
  await storage.removeItem(MISTAKE_LEDGER_STORAGE_KEY);
}
