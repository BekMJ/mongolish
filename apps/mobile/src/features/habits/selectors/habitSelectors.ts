import { ProgressionLedger } from "../../curriculum/progression/progressionLedger";
import {
  GoalStreakEvaluation,
  evaluateGoalStreak,
  toLocalDayKey,
} from "../engine/goalStreakEngine";
import {
  HabitPreferencesPayload,
  HabitPreferencesSnapshot,
} from "../storage/habitPreferencesStorage";

export const LESSON_GOAL_OPTIONS = [1, 2, 3, 4, 5] as const;

export type HabitSummary = {
  dayKey: string;
  goalLessonsPerDay: number;
  completedLessonsToday: number;
  remainingLessonsToday: number;
  achievedGoalToday: boolean;
  streakDays: number;
  longestStreakDays: number;
  pendingGoalLessonsPerDay: number | null;
  pendingGoalEffectiveFromDayKey: string | null;
};

export type HabitSummarySelection = {
  summary: HabitSummary;
  nextPreferences: HabitPreferencesSnapshot;
  shouldPersist: boolean;
  timeZone: string;
};

const fallbackTimezone = "UTC";

export const resolveHabitTimeZone = (payload: HabitPreferencesPayload): string => {
  return payload.reminder.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone ?? fallbackTimezone;
};

const toHabitSummary = (evaluation: GoalStreakEvaluation): HabitSummary => {
  return {
    dayKey: evaluation.progress.dayKey,
    goalLessonsPerDay: evaluation.progress.goalLessonsPerDay,
    completedLessonsToday: evaluation.progress.completedLessonCount,
    remainingLessonsToday: evaluation.progress.remainingLessons,
    achievedGoalToday: evaluation.progress.achievedToday,
    streakDays: evaluation.streak.currentStreak,
    longestStreakDays: evaluation.streak.longestStreak,
    pendingGoalLessonsPerDay: evaluation.progress.pendingGoalLessonsPerDay,
    pendingGoalEffectiveFromDayKey: evaluation.progress.pendingGoalEffectiveFromDayKey,
  };
};

export const selectHabitSummary = (input: {
  ledger: ProgressionLedger;
  preferences: HabitPreferencesPayload;
  now?: Date;
  timeZone?: string;
}): HabitSummarySelection => {
  const now = input.now ?? new Date();
  const timeZone = input.timeZone ?? resolveHabitTimeZone(input.preferences);
  const evaluation = evaluateGoalStreak({
    ledger: input.ledger,
    goal: input.preferences.goal,
    streak: input.preferences.streak,
    now,
    timeZone,
  });

  return {
    summary: toHabitSummary(evaluation),
    nextPreferences: {
      goal: evaluation.goal,
      streak: evaluation.streak,
      reminder: input.preferences.reminder,
    },
    shouldPersist: evaluation.didUpdateGoal || evaluation.didUpdateStreak,
    timeZone,
  };
};

export const createDefaultHabitSummary = (input?: { now?: Date; timeZone?: string }): HabitSummary => {
  const timeZone = input?.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone ?? fallbackTimezone;
  const now = input?.now ?? new Date();

  return {
    dayKey: toLocalDayKey(now, timeZone),
    goalLessonsPerDay: 1,
    completedLessonsToday: 0,
    remainingLessonsToday: 1,
    achievedGoalToday: false,
    streakDays: 0,
    longestStreakDays: 0,
    pendingGoalLessonsPerDay: null,
    pendingGoalEffectiveFromDayKey: null,
  };
};
