import AsyncStorage from "@react-native-async-storage/async-storage";
import { z } from "zod";

export const SPEAKING_ATTEMPT_STORAGE_KEY = "nomadlingo.speaking.attempts.v1";

export type SpeakingAttemptStorage = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
};

export type SpeakingAttemptEvent = {
  attemptId: string;
  lessonId: string;
  promptId: string;
  exerciseId: string;
  attempt: number;
  status: "recorded" | "permission_denied" | "unavailable";
  band: "good" | "improving" | "needs_work";
  hintCategory: "clarity" | "rhythm" | "technical";
  reliability: "high" | "medium" | "low";
  source: "heuristic" | "provider" | "fallback";
  fallbackReason?: "permission_denied" | "unavailable" | "timeout" | "provider_error" | "invalid_payload";
  numericScore: number;
  hintPolicyKey: string;
  recordingUri: string | null;
  durationMs: number | null;
  capturedAt: string;
};

export type PersistSpeakingAttemptInput = Omit<SpeakingAttemptEvent, "capturedAt">;

const defaultStorage: SpeakingAttemptStorage = AsyncStorage;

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
    capturedAt: z.string().min(1),
  })
  .strict();

const speakingAttemptEventListSchema = z.array(speakingAttemptEventSchema);

const parseStoredEvents = (rawPayload: string | null): SpeakingAttemptEvent[] => {
  if (!rawPayload) {
    return [];
  }

  try {
    return speakingAttemptEventListSchema.parse(JSON.parse(rawPayload));
  } catch {
    return [];
  }
};

export const buildSpeakingAttemptId = (lessonId: string, exerciseId: string, attempt: number): string => {
  return `${lessonId}:${exerciseId}:${attempt}`;
};

export async function readSpeakingAttemptEvents(
  storage: SpeakingAttemptStorage = defaultStorage
): Promise<SpeakingAttemptEvent[]> {
  const rawPayload = await storage.getItem(SPEAKING_ATTEMPT_STORAGE_KEY);
  return parseStoredEvents(rawPayload);
}

export async function persistSpeakingAttemptEvent(
  input: PersistSpeakingAttemptInput,
  storage: SpeakingAttemptStorage = defaultStorage,
  capturedAt = new Date().toISOString()
): Promise<{ stored: boolean; event: SpeakingAttemptEvent; total: number }> {
  const nextEvent = speakingAttemptEventSchema.parse({
    ...input,
    capturedAt,
  });
  const events = await readSpeakingAttemptEvents(storage);

  if (events.some((event) => event.attemptId === nextEvent.attemptId)) {
    return {
      stored: false,
      event: nextEvent,
      total: events.length,
    };
  }

  const nextEvents = [...events, nextEvent];
  await storage.setItem(SPEAKING_ATTEMPT_STORAGE_KEY, JSON.stringify(nextEvents));

  return {
    stored: true,
    event: nextEvent,
    total: nextEvents.length,
  };
}

export async function clearSpeakingAttemptEvents(
  storage: SpeakingAttemptStorage = defaultStorage
): Promise<void> {
  await storage.removeItem(SPEAKING_ATTEMPT_STORAGE_KEY);
}
