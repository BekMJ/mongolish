import type { ProgressSummary } from "../../curriculum/progression/progressSummarySelectors";
import type { ProgressionLedger } from "../../curriculum/progression/progressionLedger";
import type { HabitSummary } from "../../habits/selectors/habitSelectors";

const MAX_HEARTS = 5;

export type HomeRewardSummary = {
  xp: number;
  hearts: number;
  maxHearts: number;
  gems: number;
  streakDays: number;
};

export const selectHomeRewardSummary = ({
  habitSummary,
  progressionLedger,
  progressSummary,
}: {
  habitSummary: HabitSummary;
  progressionLedger: ProgressionLedger;
  progressSummary: ProgressSummary;
}): HomeRewardSummary => {
  const records = Object.values(progressionLedger);
  const gems = records.reduce((total, record) => total + (record?.gemsEarned ?? 0), 0);
  const heartsUsedToday = records.reduce((total, record) => {
    if (!record?.completedAt.startsWith(habitSummary.dayKey)) {
      return total;
    }

    return total + (record.heartsUsed ?? 0);
  }, 0);

  return {
    xp: progressSummary.totalXp,
    hearts: Math.max(0, MAX_HEARTS - heartsUsedToday),
    maxHearts: MAX_HEARTS,
    gems,
    streakDays: habitSummary.streakDays,
  };
};
