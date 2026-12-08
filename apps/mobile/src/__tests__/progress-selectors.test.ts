import { beginnerCourse } from "../features/curriculum/content/beginnerCourse";
import { ProgressionLedger } from "../features/curriculum/progression/progressionLedger";
import {
  selectLessonXp,
  selectProgressSummary,
  selectTotalXp,
} from "../features/curriculum/progression/progressSummarySelectors";

describe("PROG-01/PROG-02 deterministic progress summary selectors", () => {
  it("returns zero completion and zero XP for an empty ledger", () => {
    const summary = selectProgressSummary(beginnerCourse, {});

    expect(summary).toEqual({
      completedLessons: 0,
      totalLessons: 132,
      completedUnits: 0,
      totalUnits: 44,
      totalXp: 0,
    });
  });

  it("derives cumulative XP deterministically as round(bestAccuracy * 100) per completed lesson", () => {
    const ledger: ProgressionLedger = {
      "lesson-greetings-hello": {
        attempts: 3,
        bestAccuracy: 0.805,
        passed: true,
        completedAt: "2026-03-06T04:20:00.000Z",
      },
      "lesson-greetings-questions": {
        attempts: 4,
        bestAccuracy: 0.624,
        passed: false,
        completedAt: "2026-03-06T04:21:00.000Z",
      },
      "lesson-unknown-out-of-course": {
        attempts: 2,
        bestAccuracy: 0.99,
        passed: true,
        completedAt: "2026-03-06T04:22:00.000Z",
      },
    };

    expect(selectLessonXp("lesson-greetings-hello", ledger)).toBe(81);
    expect(selectLessonXp("lesson-greetings-questions", ledger)).toBe(62);
    expect(selectTotalXp(beginnerCourse, ledger)).toBe(143);
  });

  it("counts a unit as completed only when every lesson in that unit has completedAt", () => {
    const partiallyCompletedUnitLedger: ProgressionLedger = {
      "lesson-greetings-hello": {
        attempts: 3,
        bestAccuracy: 0.9,
        passed: true,
        completedAt: "2026-03-06T04:25:00.000Z",
      },
      "lesson-greetings-questions": {
        attempts: 3,
        bestAccuracy: 0.8,
        passed: true,
        completedAt: "2026-03-06T04:26:00.000Z",
      },
    };
    const fullyCompletedUnitLedger: ProgressionLedger = {
      ...partiallyCompletedUnitLedger,
      "lesson-greetings-review": {
        attempts: 2,
        bestAccuracy: 0.85,
        passed: true,
        completedAt: "2026-03-06T04:27:00.000Z",
      },
    };

    expect(selectProgressSummary(beginnerCourse, partiallyCompletedUnitLedger).completedUnits).toBe(0);
    expect(selectProgressSummary(beginnerCourse, fullyCompletedUnitLedger).completedUnits).toBe(1);
  });

  it("treats records with empty completion timestamps as incomplete and zero XP", () => {
    const ledger: ProgressionLedger = {
      "lesson-greetings-hello": {
        attempts: 2,
        bestAccuracy: 1,
        passed: true,
        completedAt: "",
      },
    };
    const summary = selectProgressSummary(beginnerCourse, ledger);

    expect(selectLessonXp("lesson-greetings-hello", ledger)).toBe(0);
    expect(summary.completedLessons).toBe(0);
    expect(summary.completedUnits).toBe(0);
    expect(summary.totalXp).toBe(0);
  });
});
