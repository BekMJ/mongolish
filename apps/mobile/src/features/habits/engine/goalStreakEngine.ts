import { ProgressionLedger } from "../../curriculum/progression/progressionLedger";
import { HabitGoalPreferences, HabitStreakState } from "../storage/habitPreferencesStorage";

const DAY_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const LESSON_GOAL_MIN = 1;
const LESSON_GOAL_MAX = 5;

const dayKeyFormatterByTimezone = new Map<string, Intl.DateTimeFormat>();

const createDayKeyFormatter = (timeZone: string): Intl.DateTimeFormat => {
  const existing = dayKeyFormatterByTimezone.get(timeZone);

  if (existing) {
    return existing;
  }

  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

  dayKeyFormatterByTimezone.set(timeZone, formatter);
  return formatter;
};

const isDayKey = (value: string | null): value is string => {
  return Boolean(value && DAY_KEY_PATTERN.test(value));
};

const compareDayKeys = (left: string, right: string): number => {
  return left.localeCompare(right);
};

const clampGoal = (goalLessonsPerDay: number): number => {
  const rounded = Number.isFinite(goalLessonsPerDay) ? Math.round(goalLessonsPerDay) : LESSON_GOAL_MIN;
  return Math.max(LESSON_GOAL_MIN, Math.min(LESSON_GOAL_MAX, rounded));
};

const normalizeStreak = (streak: HabitStreakState): HabitStreakState => {
  const currentStreak = Math.max(0, Math.round(streak.currentStreak));
  const longestStreak = Math.max(currentStreak, Math.round(streak.longestStreak));

  return {
    currentStreak,
    longestStreak,
    lastAchievedDayKey: isDayKey(streak.lastAchievedDayKey) ? streak.lastAchievedDayKey : null,
    lastEvaluatedDayKey: isDayKey(streak.lastEvaluatedDayKey) ? streak.lastEvaluatedDayKey : null,
  };
};

export const addDaysToDayKey = (dayKey: string, days: number): string => {
  if (!isDayKey(dayKey)) {
    return dayKey;
  }

  const base = new Date(`${dayKey}T00:00:00.000Z`);
  if (Number.isNaN(base.getTime())) {
    return dayKey;
  }

  base.setUTCDate(base.getUTCDate() + days);
  return base.toISOString().slice(0, 10);
};

export const toLocalDayKey = (
  input: Date | string | number,
  timeZone: string
): string => {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const parts = createDayKeyFormatter(timeZone).formatToParts(date);
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;

  if (!year || !month || !day) {
    return "";
  }

  return `${year}-${month}-${day}`;
};

export const queueNextDayGoalUpdate = (
  goal: HabitGoalPreferences,
  nextLessonsPerDay: number,
  todayDayKey: string
): HabitGoalPreferences => {
  const normalizedLessonsPerDay = clampGoal(nextLessonsPerDay);
  const tomorrowDayKey = addDaysToDayKey(todayDayKey, 1);

  if (normalizedLessonsPerDay === goal.activeLessonsPerDay) {
    return {
      ...goal,
      pendingLessonsPerDay: null,
      pendingEffectiveFromDayKey: null,
    };
  }

  return {
    ...goal,
    pendingLessonsPerDay: normalizedLessonsPerDay,
    pendingEffectiveFromDayKey: tomorrowDayKey,
  };
};

export const resolveGoalForDay = (
  goal: HabitGoalPreferences,
  dayKey: string
): { goal: HabitGoalPreferences; didUpdate: boolean } => {
  const pendingLessonsPerDay = goal.pendingLessonsPerDay;
  const pendingEffectiveFromDayKey = goal.pendingEffectiveFromDayKey;

  if (pendingLessonsPerDay === null && pendingEffectiveFromDayKey === null) {
    return { goal, didUpdate: false };
  }

  if (pendingLessonsPerDay === null || !isDayKey(pendingEffectiveFromDayKey)) {
    return {
      goal: {
        ...goal,
        pendingLessonsPerDay: null,
        pendingEffectiveFromDayKey: null,
      },
      didUpdate: true,
    };
  }

  if (compareDayKeys(dayKey, pendingEffectiveFromDayKey) < 0) {
    return { goal, didUpdate: false };
  }

  return {
    goal: {
      activeLessonsPerDay: pendingLessonsPerDay,
      activeEffectiveFromDayKey: pendingEffectiveFromDayKey,
      pendingLessonsPerDay: null,
      pendingEffectiveFromDayKey: null,
    },
    didUpdate: true,
  };
};

export const selectCompletedLessonIdsForDay = (
  ledger: ProgressionLedger,
  dayKey: string,
  timeZone: string
): string[] => {
  const uniqueLessonIds = new Set<string>();

  Object.entries(ledger).forEach(([lessonId, record]) => {
    if (!record?.completedAt || record.completedAt.trim().length === 0) {
      return;
    }

    if (toLocalDayKey(record.completedAt, timeZone) === dayKey) {
      uniqueLessonIds.add(lessonId);
    }
  });

  return Array.from(uniqueLessonIds.values()).sort();
};

const transitionStreak = (
  streak: HabitStreakState,
  dayKey: string,
  achievedToday: boolean
): { streak: HabitStreakState; didUpdate: boolean } => {
  const normalized = normalizeStreak(streak);
  let nextStreak: HabitStreakState = normalized;
  let didUpdate = false;

  if (normalized.lastAchievedDayKey) {
    const latestCarryDay = addDaysToDayKey(normalized.lastAchievedDayKey, 1);
    if (compareDayKeys(dayKey, latestCarryDay) > 0 && normalized.currentStreak > 0) {
      nextStreak = {
        ...nextStreak,
        currentStreak: 0,
      };
      didUpdate = true;
    }
  }

  if (achievedToday && nextStreak.lastAchievedDayKey !== dayKey) {
    const previousAchievedDay = nextStreak.lastAchievedDayKey;
    const achievedConsecutively =
      previousAchievedDay !== null && addDaysToDayKey(previousAchievedDay, 1) === dayKey;
    const currentStreak = achievedConsecutively ? nextStreak.currentStreak + 1 : 1;

    nextStreak = {
      ...nextStreak,
      currentStreak,
      longestStreak: Math.max(nextStreak.longestStreak, currentStreak),
      lastAchievedDayKey: dayKey,
    };
    didUpdate = true;
  }

  if (!nextStreak.lastEvaluatedDayKey || compareDayKeys(dayKey, nextStreak.lastEvaluatedDayKey) > 0) {
    nextStreak = {
      ...nextStreak,
      lastEvaluatedDayKey: dayKey,
    };
    didUpdate = true;
  }

  return { streak: nextStreak, didUpdate };
};

export type GoalStreakProgress = {
  dayKey: string;
  goalLessonsPerDay: number;
  completedLessonIds: string[];
  completedLessonCount: number;
  remainingLessons: number;
  achievedToday: boolean;
  pendingGoalLessonsPerDay: number | null;
  pendingGoalEffectiveFromDayKey: string | null;
};

export type GoalStreakEvaluation = {
  goal: HabitGoalPreferences;
  streak: HabitStreakState;
  progress: GoalStreakProgress;
  didUpdateGoal: boolean;
  didUpdateStreak: boolean;
};

export const evaluateGoalStreak = (input: {
  ledger: ProgressionLedger;
  goal: HabitGoalPreferences;
  streak: HabitStreakState;
  now?: Date;
  timeZone: string;
}): GoalStreakEvaluation => {
  const now = input.now ?? new Date();
  const dayKey = toLocalDayKey(now, input.timeZone);
  const { goal: resolvedGoal, didUpdate: didUpdateGoal } = resolveGoalForDay(input.goal, dayKey);
  const goalLessonsPerDay = clampGoal(resolvedGoal.activeLessonsPerDay);
  const completedLessonIds = selectCompletedLessonIdsForDay(input.ledger, dayKey, input.timeZone);
  const completedLessonCount = completedLessonIds.length;
  const achievedToday = completedLessonCount >= goalLessonsPerDay;
  const { streak: nextStreak, didUpdate: didUpdateStreak } = transitionStreak(
    input.streak,
    dayKey,
    achievedToday
  );

  return {
    goal: {
      ...resolvedGoal,
      activeLessonsPerDay: goalLessonsPerDay,
    },
    streak: nextStreak,
    progress: {
      dayKey,
      goalLessonsPerDay,
      completedLessonIds,
      completedLessonCount,
      remainingLessons: Math.max(goalLessonsPerDay - completedLessonCount, 0),
      achievedToday,
      pendingGoalLessonsPerDay: resolvedGoal.pendingLessonsPerDay,
      pendingGoalEffectiveFromDayKey: resolvedGoal.pendingEffectiveFromDayKey,
    },
    didUpdateGoal,
    didUpdateStreak,
  };
};
