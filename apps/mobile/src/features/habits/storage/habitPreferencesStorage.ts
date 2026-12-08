import AsyncStorage from "@react-native-async-storage/async-storage";
import { z } from "zod";

export const HABIT_PREFERENCES_STORAGE_KEY = "nomadlingo.habits.preferences";
export const HABIT_PREFERENCES_SCHEMA_VERSION = 1;

const DAY_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const REMINDER_TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

export type HabitPreferencesStorage = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
};

export type HabitGoalPreferences = {
  activeLessonsPerDay: number;
  activeEffectiveFromDayKey: string | null;
  pendingLessonsPerDay: number | null;
  pendingEffectiveFromDayKey: string | null;
};

export type HabitStreakState = {
  currentStreak: number;
  longestStreak: number;
  lastAchievedDayKey: string | null;
  lastEvaluatedDayKey: string | null;
};

export type HabitReminderPreferences = {
  enabled: boolean;
  localTime: string;
  timezone: string | null;
  lastScheduledNotificationId: string | null;
};

export type HabitPreferencesSnapshot = {
  goal: HabitGoalPreferences;
  streak: HabitStreakState;
  reminder: HabitReminderPreferences;
};

export type HabitPreferencesPayload = HabitPreferencesSnapshot & {
  version: typeof HABIT_PREFERENCES_SCHEMA_VERSION;
  updatedAt: string;
};

const defaultStorage: HabitPreferencesStorage = AsyncStorage;

const dayKeySchema = z.string().regex(DAY_KEY_PATTERN);
const dailyGoalSchema = z
  .object({
    activeLessonsPerDay: z.number().int().min(1).max(5),
    activeEffectiveFromDayKey: dayKeySchema.nullable(),
    pendingLessonsPerDay: z.number().int().min(1).max(5).nullable(),
    pendingEffectiveFromDayKey: dayKeySchema.nullable(),
  })
  .strict();

const streakSchema = z
  .object({
    currentStreak: z.number().int().nonnegative(),
    longestStreak: z.number().int().nonnegative(),
    lastAchievedDayKey: dayKeySchema.nullable(),
    lastEvaluatedDayKey: dayKeySchema.nullable(),
  })
  .strict()
  .superRefine((value, context) => {
    if (value.longestStreak < value.currentStreak) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "longestStreak must be greater than or equal to currentStreak",
      });
    }
  });

const reminderSchema = z
  .object({
    enabled: z.boolean(),
    localTime: z.string().regex(REMINDER_TIME_PATTERN),
    timezone: z.string().min(1).nullable(),
    lastScheduledNotificationId: z.string().min(1).nullable(),
  })
  .strict();

const habitPreferencesPayloadSchema = z
  .object({
    version: z.literal(HABIT_PREFERENCES_SCHEMA_VERSION),
    goal: dailyGoalSchema,
    streak: streakSchema,
    reminder: reminderSchema,
    updatedAt: z.string().datetime({ offset: true }),
  })
  .strict();

const createDefaultHabitPreferencesSnapshot = (): HabitPreferencesSnapshot => {
  return {
    goal: {
      activeLessonsPerDay: 1,
      activeEffectiveFromDayKey: null,
      pendingLessonsPerDay: null,
      pendingEffectiveFromDayKey: null,
    },
    streak: {
      currentStreak: 0,
      longestStreak: 0,
      lastAchievedDayKey: null,
      lastEvaluatedDayKey: null,
    },
    reminder: {
      enabled: false,
      localTime: "19:00",
      timezone: null,
      lastScheduledNotificationId: null,
    },
  };
};

const buildHabitPreferencesPayload = (
  input: HabitPreferencesSnapshot,
  updatedAt: string
): HabitPreferencesPayload => {
  return habitPreferencesPayloadSchema.parse({
    ...input,
    version: HABIT_PREFERENCES_SCHEMA_VERSION,
    updatedAt,
  });
};

export const createDefaultHabitPreferences = (): HabitPreferencesPayload => {
  return buildHabitPreferencesPayload(
    createDefaultHabitPreferencesSnapshot(),
    new Date(0).toISOString()
  );
};

export const toHabitPreferencesSnapshot = (
  payload: HabitPreferencesPayload
): HabitPreferencesSnapshot => {
  return {
    goal: payload.goal,
    streak: payload.streak,
    reminder: payload.reminder,
  };
};

export async function persistHabitPreferences(
  input: HabitPreferencesSnapshot,
  storage: HabitPreferencesStorage = defaultStorage,
  updatedAt = new Date().toISOString()
): Promise<HabitPreferencesPayload> {
  const payload = buildHabitPreferencesPayload(input, updatedAt);
  await storage.setItem(HABIT_PREFERENCES_STORAGE_KEY, JSON.stringify(payload));
  return payload;
}

export async function readHabitPreferences(
  storage: HabitPreferencesStorage = defaultStorage
): Promise<HabitPreferencesPayload> {
  const rawPayload = await storage.getItem(HABIT_PREFERENCES_STORAGE_KEY);

  if (!rawPayload) {
    return createDefaultHabitPreferences();
  }

  try {
    return habitPreferencesPayloadSchema.parse(JSON.parse(rawPayload));
  } catch (_error) {
    await storage.removeItem(HABIT_PREFERENCES_STORAGE_KEY);
    return createDefaultHabitPreferences();
  }
}

export async function clearHabitPreferences(
  storage: HabitPreferencesStorage = defaultStorage
): Promise<void> {
  await storage.removeItem(HABIT_PREFERENCES_STORAGE_KEY);
}
