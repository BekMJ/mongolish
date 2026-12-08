import type {
  LessonProgressionRecord,
  ProgressionLedger,
} from "../../curriculum/progression/progressionLedger";
import {
  createDefaultHabitPreferences,
  type HabitPreferencesPayload,
} from "../../habits/storage/habitPreferencesStorage";
import {
  createEmptySharedPersonalizationState,
  mergeSharedPersonalizationStates,
  type SharedPersonalizationState,
} from "../../personalization/storage/sharedPersonalizationState";

const DAY_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const REMINDER_TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

const normalizeAttempts = (value: number | undefined): number => {
  if (!Number.isFinite(value) || !value || value < 0) {
    return 0;
  }

  return Math.round(value);
};

const normalizeAccuracy = (value: number | undefined): number => {
  if (!Number.isFinite(value) || value === undefined) {
    return 0;
  }

  return Math.max(0, Math.min(1, value));
};

const normalizeCount = (value: number | undefined): number => {
  if (!Number.isFinite(value) || value === undefined || value < 0) {
    return 0;
  }

  return Math.round(value);
};

const mergeNumberRecords = (
  left?: Record<string, number>,
  right?: Record<string, number>
): Record<string, number> => {
  const keys = Array.from(new Set([...Object.keys(left ?? {}), ...Object.keys(right ?? {})])).sort();

  return Object.fromEntries(
    keys.map((key) => [key, Math.max(normalizeCount(left?.[key]), normalizeCount(right?.[key]))])
  );
};

const mergeStringRecords = (
  left?: Record<string, string>,
  right?: Record<string, string>
): Record<string, string> => {
  const keys = Array.from(new Set([...Object.keys(left ?? {}), ...Object.keys(right ?? {})])).sort();

  return Object.fromEntries(
    keys.flatMap((key) => {
      const latest = pickLatestCompletedAt(left?.[key], right?.[key]);
      return latest ? [[key, latest] as const] : [];
    })
  );
};

const normalizeIsoTimestamp = (value: string | null | undefined): string | null => {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  const timestamp = Date.parse(trimmed);
  if (Number.isNaN(timestamp)) {
    return null;
  }

  return new Date(timestamp).toISOString();
};

const pickLatestCompletedAt = (
  left: string | null | undefined,
  right: string | null | undefined
): string => {
  const normalizedLeft = normalizeIsoTimestamp(left);
  const normalizedRight = normalizeIsoTimestamp(right);

  if (normalizedLeft && normalizedRight) {
    return Date.parse(normalizedLeft) >= Date.parse(normalizedRight)
      ? normalizedLeft
      : normalizedRight;
  }

  return normalizedLeft ?? normalizedRight ?? "";
};

const normalizeDayKey = (value: string | null): string | null => {
  if (typeof value !== "string" || !DAY_KEY_PATTERN.test(value)) {
    return null;
  }

  return value;
};

const clampLessonsPerDay = (value: number): number => {
  if (!Number.isFinite(value)) {
    return 1;
  }

  return Math.max(1, Math.min(5, Math.round(value)));
};

const normalizeReminderTime = (value: string): string => {
  if (typeof value !== "string" || !REMINDER_TIME_PATTERN.test(value)) {
    return "19:00";
  }

  return value;
};

const normalizeOptionalString = (value: string | null): string | null => {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
};

const normalizeHabitPayload = (payload: HabitPreferencesPayload): HabitPreferencesPayload => {
  const currentStreak = Math.max(0, Math.round(payload.streak.currentStreak));
  const longestStreak = Math.max(currentStreak, Math.max(0, Math.round(payload.streak.longestStreak)));

  return {
    version: payload.version,
    goal: {
      activeLessonsPerDay: clampLessonsPerDay(payload.goal.activeLessonsPerDay),
      activeEffectiveFromDayKey: normalizeDayKey(payload.goal.activeEffectiveFromDayKey),
      pendingLessonsPerDay:
        payload.goal.pendingLessonsPerDay === null
          ? null
          : clampLessonsPerDay(payload.goal.pendingLessonsPerDay),
      pendingEffectiveFromDayKey: normalizeDayKey(payload.goal.pendingEffectiveFromDayKey),
    },
    streak: {
      currentStreak,
      longestStreak,
      lastAchievedDayKey: normalizeDayKey(payload.streak.lastAchievedDayKey),
      lastEvaluatedDayKey: normalizeDayKey(payload.streak.lastEvaluatedDayKey),
    },
    reminder: {
      enabled: payload.reminder.enabled === true,
      localTime: normalizeReminderTime(payload.reminder.localTime),
      timezone: normalizeOptionalString(payload.reminder.timezone),
      lastScheduledNotificationId: normalizeOptionalString(
        payload.reminder.lastScheduledNotificationId
      ),
    },
    updatedAt: normalizeIsoTimestamp(payload.updatedAt) ?? createDefaultHabitPreferences().updatedAt,
  };
};

const comparePayloadOrder = (
  left: HabitPreferencesPayload,
  right: HabitPreferencesPayload
): number => {
  const leftTimestamp = Date.parse(left.updatedAt);
  const rightTimestamp = Date.parse(right.updatedAt);

  if (leftTimestamp !== rightTimestamp) {
    return leftTimestamp - rightTimestamp;
  }

  const leftFingerprint = JSON.stringify(left);
  const rightFingerprint = JSON.stringify(right);
  return leftFingerprint.localeCompare(rightFingerprint);
};

export const mergeLessonProgressionRecord = (
  left?: LessonProgressionRecord | null,
  right?: LessonProgressionRecord | null
): LessonProgressionRecord => {
  const merged: LessonProgressionRecord = {
    attempts: normalizeAttempts(left?.attempts) + normalizeAttempts(right?.attempts),
    bestAccuracy: Math.max(normalizeAccuracy(left?.bestAccuracy), normalizeAccuracy(right?.bestAccuracy)),
    passed: Boolean(left?.passed) || Boolean(right?.passed),
    completedAt: pickLatestCompletedAt(left?.completedAt, right?.completedAt),
  };

  if (left?.xpEarned !== undefined || right?.xpEarned !== undefined) {
    merged.xpEarned = Math.max(normalizeCount(left?.xpEarned), normalizeCount(right?.xpEarned));
  }
  if (left?.gemsEarned !== undefined || right?.gemsEarned !== undefined) {
    merged.gemsEarned = Math.max(normalizeCount(left?.gemsEarned), normalizeCount(right?.gemsEarned));
  }
  if (left?.heartsUsed !== undefined || right?.heartsUsed !== undefined) {
    merged.heartsUsed = Math.max(normalizeCount(left?.heartsUsed), normalizeCount(right?.heartsUsed));
  }
  if (left?.checkpointPassed !== undefined || right?.checkpointPassed !== undefined) {
    merged.checkpointPassed = Boolean(left?.checkpointPassed) || Boolean(right?.checkpointPassed);
  }
  if (left?.itemMistakes !== undefined || right?.itemMistakes !== undefined) {
    merged.itemMistakes = mergeNumberRecords(left?.itemMistakes, right?.itemMistakes);
  }
  if (left?.itemLastSeenAt !== undefined || right?.itemLastSeenAt !== undefined) {
    merged.itemLastSeenAt = mergeStringRecords(left?.itemLastSeenAt, right?.itemLastSeenAt);
  }
  if (left?.itemStrength !== undefined || right?.itemStrength !== undefined) {
    merged.itemStrength = mergeNumberRecords(left?.itemStrength, right?.itemStrength);
  }
  if (left?.itemReviewState !== undefined || right?.itemReviewState !== undefined) {
    merged.itemReviewState = {
      ...(left?.itemReviewState ?? {}),
      ...(right?.itemReviewState ?? {}),
    };
  }

  return merged;
};

export const mergeProgressionLedgers = (
  left: ProgressionLedger = {},
  right: ProgressionLedger = {}
): ProgressionLedger => {
  const lessonIds = Array.from(new Set([...Object.keys(left), ...Object.keys(right)])).sort();

  return Object.fromEntries(
    lessonIds.map((lessonId) => [lessonId, mergeLessonProgressionRecord(left[lessonId], right[lessonId])])
  );
};

export const mergeHabitPreferencesPayloads = (
  left: HabitPreferencesPayload = createDefaultHabitPreferences(),
  right: HabitPreferencesPayload = createDefaultHabitPreferences()
): HabitPreferencesPayload => {
  const normalizedLeft = normalizeHabitPayload(left);
  const normalizedRight = normalizeHabitPayload(right);

  if (comparePayloadOrder(normalizedLeft, normalizedRight) >= 0) {
    return normalizedLeft;
  }

  return normalizedRight;
};

export const mergeSharedPersonalizationPayloads = (
  left: SharedPersonalizationState = createEmptySharedPersonalizationState(),
  right: SharedPersonalizationState = createEmptySharedPersonalizationState()
): SharedPersonalizationState => {
  return mergeSharedPersonalizationStates(left, right);
};
