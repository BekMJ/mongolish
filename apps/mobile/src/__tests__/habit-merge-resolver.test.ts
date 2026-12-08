import {
  mergeHabitPreferencesPayloads,
} from "../features/sync/merge/mergeResolvers";
import { createDefaultHabitPreferences, HabitPreferencesPayload } from "../features/habits/storage/habitPreferencesStorage";

const permutationsOf = <Value,>(values: Value[]): Value[][] => {
  if (values.length <= 1) {
    return [values];
  }

  return values.flatMap((value, index) => {
    const rest = values.slice(0, index).concat(values.slice(index + 1));
    return permutationsOf(rest).map((permutation) => [value, ...permutation]);
  });
};

type HabitPayloadOverrides = {
  updatedAt?: HabitPreferencesPayload["updatedAt"];
  goal?: Partial<HabitPreferencesPayload["goal"]>;
  streak?: Partial<HabitPreferencesPayload["streak"]>;
  reminder?: Partial<HabitPreferencesPayload["reminder"]>;
};

const createPayload = (
  overrides: HabitPayloadOverrides = {}
): HabitPreferencesPayload => {
  const baseline = createDefaultHabitPreferences();

  return {
    ...baseline,
    ...overrides,
    goal: {
      ...baseline.goal,
      ...overrides.goal,
    },
    streak: {
      ...baseline.streak,
      ...overrides.streak,
    },
    reminder: {
      ...baseline.reminder,
      ...overrides.reminder,
    },
  };
};

describe("ACCS-04 habit merge resolver", () => {
  it("selects the freshest validated habit payload and repairs streak invariants", () => {
    const olderPayload = createPayload({
      updatedAt: "2026-03-05T10:00:00.000Z",
      goal: {
        activeLessonsPerDay: 2,
      },
      streak: {
        currentStreak: 2,
        longestStreak: 3,
      },
    });
    const newerPayload = createPayload({
      updatedAt: "2026-03-05T10:05:00.000Z",
      goal: {
        activeLessonsPerDay: 4,
      },
      streak: {
        currentStreak: 5,
        longestStreak: 1,
        lastAchievedDayKey: "not-a-day-key" as unknown as string,
      },
      reminder: {
        enabled: true,
        localTime: "21:15",
        timezone: "Asia/Ulaanbaatar",
      },
    });

    expect(mergeHabitPreferencesPayloads(olderPayload, newerPayload)).toEqual({
      ...newerPayload,
      streak: {
        currentStreak: 5,
        longestStreak: 5,
        lastAchievedDayKey: null,
        lastEvaluatedDayKey: null,
      },
    });
  });

  it("is deterministic when timestamps tie and idempotent for repeated winners", () => {
    const left = createPayload({
      updatedAt: "2026-03-05T10:05:00.000Z",
      goal: {
        activeLessonsPerDay: 2,
      },
    });
    const right = createPayload({
      updatedAt: "2026-03-05T10:05:00.000Z",
      goal: {
        activeLessonsPerDay: 4,
      },
      reminder: {
        enabled: true,
        localTime: "20:30",
        timezone: "Asia/Ulaanbaatar",
      },
    });

    const merged = mergeHabitPreferencesPayloads(left, right);

    expect(mergeHabitPreferencesPayloads(left, right)).toEqual(mergeHabitPreferencesPayloads(right, left));
    expect(mergeHabitPreferencesPayloads(merged, merged)).toEqual(merged);
  });

  it("remains deterministic across permutation orderings", () => {
    const payloads = [
      createPayload({
        updatedAt: "2026-03-05T10:01:00.000Z",
        goal: {
          activeLessonsPerDay: 2,
        },
      }),
      createPayload({
        updatedAt: "2026-03-05T10:03:00.000Z",
        reminder: {
          enabled: true,
          localTime: "20:30",
          timezone: "UTC",
        },
      }),
      createPayload({
        updatedAt: "2026-03-05T10:02:00.000Z",
        streak: {
          currentStreak: 3,
          longestStreak: 4,
          lastAchievedDayKey: "2026-03-05",
          lastEvaluatedDayKey: "2026-03-05",
        },
      }),
    ];

    const expected = payloads.reduce((accumulator, payload) => {
      return mergeHabitPreferencesPayloads(accumulator, payload);
    });

    permutationsOf(payloads).forEach((permutation) => {
      const result = permutation.reduce((accumulator, payload) => {
        return mergeHabitPreferencesPayloads(accumulator, payload);
      });

      expect(result).toEqual(expected);
    });
  });
});
