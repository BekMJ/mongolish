import {
  clearMistakeLedger,
  MISTAKE_LEDGER_STORAGE_KEY,
  MistakeLedgerStorage,
  persistMistakeEvent,
  readMistakeLedger,
} from "../features/personalization/storage/mistakeLedgerStorage";

type InMemoryStorage = MistakeLedgerStorage & {
  snapshot: () => Record<string, string>;
};

const createStorage = (): InMemoryStorage => {
  const store: Record<string, string> = {};

  return {
    getItem: jest.fn(async (key: string) => store[key] ?? null),
    setItem: jest.fn(async (key: string, value: string) => {
      store[key] = value;
    }),
    removeItem: jest.fn(async (key: string) => {
      delete store[key];
    }),
    snapshot: () => ({ ...store }),
  };
};

describe("PERS-01 mistake ledger persistence", () => {
  it("persists mistake counters and suppresses duplicate event ids", async () => {
    const storage = createStorage();

    const first = await persistMistakeEvent(
      {
        eventId: "lesson-greetings-hello:mc-1:1:mistake",
        lessonId: "lesson-greetings-hello",
        exerciseType: "multiple_choice",
        hintKey: "feedback.explanations.selection.wrongChoice",
      },
      storage,
      "2026-03-10T02:00:00.000Z"
    );
    const duplicate = await persistMistakeEvent(
      {
        eventId: "lesson-greetings-hello:mc-1:1:mistake",
        lessonId: "lesson-greetings-hello",
        exerciseType: "multiple_choice",
        hintKey: "feedback.explanations.selection.wrongChoice",
      },
      storage,
      "2026-03-10T02:01:00.000Z"
    );
    const second = await persistMistakeEvent(
      {
        eventId: "lesson-greetings-hello:speak-1:2:mistake",
        lessonId: "lesson-greetings-hello",
        exerciseType: "speak_repeat",
        hintKey: "feedback:speaking.hints.technicalUnavailable",
      },
      storage,
      "2026-03-10T02:02:00.000Z"
    );

    const ledger = await readMistakeLedger(storage);
    const lessonRecord = ledger["lesson-greetings-hello"];

    expect(first.stored).toBe(true);
    expect(duplicate.stored).toBe(false);
    expect(second.stored).toBe(true);
    expect(lessonRecord?.totalMistakes).toBe(2);
    expect(lessonRecord?.byExerciseType.multiple_choice).toBe(1);
    expect(lessonRecord?.byExerciseType.speak_repeat).toBe(1);
    expect(lessonRecord?.recentHintKeys).toContain("feedback:speaking.hints.technicalUnavailable");
  });

  it("clears persisted mistake ledger", async () => {
    const storage = createStorage();
    await persistMistakeEvent(
      {
        eventId: "lesson-greetings-hello:tap-1:1:mistake",
        lessonId: "lesson-greetings-hello",
        exerciseType: "tap_order",
        hintKey: "feedback.explanations.order.wrongOrder",
      },
      storage,
      "2026-03-10T02:05:00.000Z"
    );

    await clearMistakeLedger(storage);
    const ledger = await readMistakeLedger(storage);

    expect(ledger).toEqual({});
    expect(storage.snapshot()[MISTAKE_LEDGER_STORAGE_KEY]).toBeUndefined();
  });
});
