import { ProgressionLedger } from "../features/curriculum/progression/progressionLedger";
import {
  addDaysToDayKey,
  evaluateGoalStreak,
  queueNextDayGoalUpdate,
  toLocalDayKey,
} from "../features/habits/engine/goalStreakEngine";
import { selectHabitSummary } from "../features/habits/selectors/habitSelectors";
import { createDefaultHabitPreferences } from "../features/habits/storage/habitPreferencesStorage";

describe("PROG-03/PROG-04 deterministic goal and streak engine", () => {
  it("derives local day keys correctly around midnight boundaries", () => {
    expect(toLocalDayKey("2026-03-06T15:50:00.000Z", "Asia/Ulaanbaatar")).toBe("2026-03-06");
    expect(toLocalDayKey("2026-03-06T16:10:00.000Z", "Asia/Ulaanbaatar")).toBe("2026-03-07");
  });

  it("increments streak exactly once when same local day remains achieved", () => {
    const ledger: ProgressionLedger = {
      "lesson-greetings-hello": {
        attempts: 3,
        bestAccuracy: 0.95,
        passed: true,
        completedAt: "2026-03-06T16:10:00.000Z",
      },
      "lesson-greetings-questions": {
        attempts: 2,
        bestAccuracy: 0.88,
        passed: true,
        completedAt: "2026-03-06T17:30:00.000Z",
      },
    };
    const firstEvaluation = evaluateGoalStreak({
      ledger,
      goal: {
        activeLessonsPerDay: 1,
        activeEffectiveFromDayKey: "2026-03-06",
        pendingLessonsPerDay: null,
        pendingEffectiveFromDayKey: null,
      },
      streak: {
        currentStreak: 2,
        longestStreak: 2,
        lastAchievedDayKey: "2026-03-06",
        lastEvaluatedDayKey: "2026-03-06",
      },
      now: new Date("2026-03-06T18:00:00.000Z"),
      timeZone: "Asia/Ulaanbaatar",
    });
    const secondEvaluation = evaluateGoalStreak({
      ledger,
      goal: firstEvaluation.goal,
      streak: firstEvaluation.streak,
      now: new Date("2026-03-06T19:00:00.000Z"),
      timeZone: "Asia/Ulaanbaatar",
    });

    expect(firstEvaluation.progress.dayKey).toBe("2026-03-07");
    expect(firstEvaluation.progress.achievedToday).toBe(true);
    expect(firstEvaluation.streak.currentStreak).toBe(3);
    expect(firstEvaluation.streak.lastAchievedDayKey).toBe("2026-03-07");
    expect(secondEvaluation.streak.currentStreak).toBe(3);
    expect(secondEvaluation.didUpdateStreak).toBe(false);
  });

  it("breaks streak after a missed day and restarts from one on the next achieved day", () => {
    const missedDayEvaluation = evaluateGoalStreak({
      ledger: {},
      goal: {
        activeLessonsPerDay: 2,
        activeEffectiveFromDayKey: "2026-03-02",
        pendingLessonsPerDay: null,
        pendingEffectiveFromDayKey: null,
      },
      streak: {
        currentStreak: 4,
        longestStreak: 5,
        lastAchievedDayKey: "2026-03-05",
        lastEvaluatedDayKey: "2026-03-05",
      },
      now: new Date("2026-03-07T12:00:00.000Z"),
      timeZone: "UTC",
    });
    const restartEvaluation = evaluateGoalStreak({
      ledger: {
        "lesson-greetings-hello": {
          attempts: 2,
          bestAccuracy: 0.91,
          passed: true,
          completedAt: "2026-03-07T08:00:00.000Z",
        },
        "lesson-greetings-questions": {
          attempts: 2,
          bestAccuracy: 0.9,
          passed: true,
          completedAt: "2026-03-07T09:00:00.000Z",
        },
      },
      goal: {
        activeLessonsPerDay: 2,
        activeEffectiveFromDayKey: "2026-03-02",
        pendingLessonsPerDay: null,
        pendingEffectiveFromDayKey: null,
      },
      streak: {
        currentStreak: 4,
        longestStreak: 5,
        lastAchievedDayKey: "2026-03-05",
        lastEvaluatedDayKey: "2026-03-05",
      },
      now: new Date("2026-03-07T12:00:00.000Z"),
      timeZone: "UTC",
    });

    expect(missedDayEvaluation.streak.currentStreak).toBe(0);
    expect(restartEvaluation.streak.currentStreak).toBe(1);
    expect(restartEvaluation.streak.lastAchievedDayKey).toBe("2026-03-07");
    expect(restartEvaluation.streak.longestStreak).toBe(5);
  });

  it("queues goal changes for tomorrow and activates them on the effective local day", () => {
    const today = "2026-03-06";
    const queued = queueNextDayGoalUpdate(
      {
        activeLessonsPerDay: 1,
        activeEffectiveFromDayKey: "2026-03-01",
        pendingLessonsPerDay: null,
        pendingEffectiveFromDayKey: null,
      },
      4,
      today
    );
    const beforeEffective = evaluateGoalStreak({
      ledger: {
        "lesson-greetings-hello": {
          attempts: 1,
          bestAccuracy: 0.8,
          passed: true,
          completedAt: "2026-03-06T10:00:00.000Z",
        },
      },
      goal: queued,
      streak: {
        currentStreak: 0,
        longestStreak: 0,
        lastAchievedDayKey: null,
        lastEvaluatedDayKey: null,
      },
      now: new Date("2026-03-06T12:00:00.000Z"),
      timeZone: "UTC",
    });
    const afterEffective = evaluateGoalStreak({
      ledger: {
        "lesson-greetings-hello": {
          attempts: 1,
          bestAccuracy: 0.8,
          passed: true,
          completedAt: "2026-03-07T10:00:00.000Z",
        },
        "lesson-greetings-questions": {
          attempts: 1,
          bestAccuracy: 0.8,
          passed: true,
          completedAt: "2026-03-07T11:00:00.000Z",
        },
      },
      goal: queued,
      streak: {
        currentStreak: 0,
        longestStreak: 0,
        lastAchievedDayKey: null,
        lastEvaluatedDayKey: null,
      },
      now: new Date("2026-03-07T12:00:00.000Z"),
      timeZone: "UTC",
    });

    expect(queued.pendingEffectiveFromDayKey).toBe(addDaysToDayKey(today, 1));
    expect(beforeEffective.progress.goalLessonsPerDay).toBe(1);
    expect(beforeEffective.progress.pendingGoalLessonsPerDay).toBe(4);
    expect(afterEffective.progress.goalLessonsPerDay).toBe(4);
    expect(afterEffective.goal.pendingLessonsPerDay).toBeNull();
    expect(afterEffective.goal.pendingEffectiveFromDayKey).toBeNull();
  });

  it("produces selector output with persistence signal when day reconciliation mutates state", () => {
    const preferences = createDefaultHabitPreferences();
    const queuedGoal = queueNextDayGoalUpdate(preferences.goal, 3, "2026-03-06");
    const selection = selectHabitSummary({
      ledger: {},
      preferences: {
        ...preferences,
        goal: queuedGoal,
      },
      now: new Date("2026-03-07T01:00:00.000Z"),
      timeZone: "UTC",
    });

    expect(selection.summary.goalLessonsPerDay).toBe(3);
    expect(selection.summary.pendingGoalLessonsPerDay).toBeNull();
    expect(selection.nextPreferences.goal.activeLessonsPerDay).toBe(3);
    expect(selection.shouldPersist).toBe(true);
  });
});
