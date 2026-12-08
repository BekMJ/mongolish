import {
  mergeLessonProgressionRecord,
  mergeProgressionLedgers,
} from "../features/sync/merge/mergeResolvers";
import { ProgressionLedger } from "../features/curriculum/progression/progressionLedger";

const permutationsOf = <Value,>(values: Value[]): Value[][] => {
  if (values.length <= 1) {
    return [values];
  }

  return values.flatMap((value, index) => {
    const rest = values.slice(0, index).concat(values.slice(index + 1));
    return permutationsOf(rest).map((permutation) => [value, ...permutation]);
  });
};

describe("ACCS-04 progression merge resolver", () => {
  it("merges lesson records with monotonic progression rules", () => {
    expect(
      mergeLessonProgressionRecord(
        {
          attempts: 2,
          bestAccuracy: 0.45,
          passed: false,
          completedAt: "2026-03-05T08:00:00.000Z",
        },
        {
          attempts: 3,
          bestAccuracy: 0.9,
          passed: true,
          completedAt: "2026-03-05T09:30:00.000+02:00",
        }
      )
    ).toEqual({
      attempts: 5,
      bestAccuracy: 0.9,
      passed: true,
      completedAt: "2026-03-05T08:00:00.000Z",
    });
  });

  it("normalizes malformed numeric input and keeps a stable merged snapshot", () => {
    const merged = mergeProgressionLedgers(
      {
        "lesson-01": {
          attempts: -5,
          bestAccuracy: 3,
          passed: false,
          completedAt: "",
        },
      },
      {
        "lesson-01": {
          attempts: 1.6,
          bestAccuracy: -1,
          passed: true,
          completedAt: "2026-03-06T10:15:00.000Z",
        },
      }
    );

    expect(merged).toEqual({
      "lesson-01": {
        attempts: 2,
        bestAccuracy: 1,
        passed: true,
        completedAt: "2026-03-06T10:15:00.000Z",
      },
    });
    expect(mergeProgressionLedgers(merged, {})).toEqual(merged);
    expect(mergeProgressionLedgers({}, merged)).toEqual(merged);
  });

  it("remains deterministic across permutation orderings", () => {
    const ledgers: ProgressionLedger[] = [
      {
        alpha: {
          attempts: 1,
          bestAccuracy: 0.4,
          passed: false,
          completedAt: "2026-03-05T08:00:00.000Z",
        },
      },
      {
        alpha: {
          attempts: 2,
          bestAccuracy: 0.85,
          passed: true,
          completedAt: "2026-03-05T10:00:00.000Z",
        },
        beta: {
          attempts: 1,
          bestAccuracy: 0.5,
          passed: false,
          completedAt: "2026-03-05T07:00:00.000Z",
        },
      },
      {
        beta: {
          attempts: 3,
          bestAccuracy: 0.9,
          passed: true,
          completedAt: "2026-03-06T07:00:00.000Z",
        },
      },
      {
        gamma: {
          attempts: 4,
          bestAccuracy: 0.75,
          passed: false,
          completedAt: "2026-03-04T07:00:00.000Z",
        },
      },
    ];

    const expected = ledgers.reduce((accumulator, ledger) => {
      return mergeProgressionLedgers(accumulator, ledger);
    }, {});

    permutationsOf(ledgers).forEach((permutation) => {
      const result = permutation.reduce((accumulator, ledger) => {
        return mergeProgressionLedgers(accumulator, ledger);
      }, {});

      expect(result).toEqual(expected);
    });
  });
});
