import {
  buildSpeakingAttemptId,
  clearSpeakingAttemptEvents,
  persistSpeakingAttemptEvent,
  readSpeakingAttemptEvents,
  SPEAKING_ATTEMPT_STORAGE_KEY,
  SpeakingAttemptStorage,
} from "../features/speaking/storage/speakingAttemptStorage";

type InMemoryStorage = SpeakingAttemptStorage & {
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

describe("SPKG-03 speaking attempt persistence", () => {
  it("persists deterministic speaking attempt events and prevents duplicate attempt ids", async () => {
    const storage = createStorage();
    const attemptId = buildSpeakingAttemptId("lesson-greetings-hello", "lesson-greetings-hello-speak-1", 2);

    const firstWrite = await persistSpeakingAttemptEvent(
      {
        attemptId,
        lessonId: "lesson-greetings-hello",
        promptId: "prompts.speakingGreeting",
        exerciseId: "lesson-greetings-hello-speak-1",
        attempt: 2,
        status: "recorded",
        band: "improving",
        hintCategory: "clarity",
        reliability: "medium",
        source: "heuristic",
        numericScore: 71,
        hintPolicyKey: "speaking.greeting.basic",
        recordingUri: "memory://speak-repeat/attempt-2",
        durationMs: 1700,
      },
      storage,
      "2026-03-09T22:59:00.000Z"
    );

    const { capturedAt: _capturedAt, ...duplicateInput } = firstWrite.event;
    const duplicateWrite = await persistSpeakingAttemptEvent(
      duplicateInput,
      storage,
      "2026-03-09T23:00:00.000Z"
    );
    const events = await readSpeakingAttemptEvents(storage);

    expect(firstWrite.stored).toBe(true);
    expect(firstWrite.total).toBe(1);
    expect(duplicateWrite.stored).toBe(false);
    expect(duplicateWrite.total).toBe(1);
    expect(events).toHaveLength(1);
    expect(events[0]?.attemptId).toBe(attemptId);
  });

  it("clears persisted speaking events", async () => {
    const storage = createStorage();
    const attemptId = buildSpeakingAttemptId("lesson-greetings-hello", "lesson-greetings-hello-speak-1", 1);

    await persistSpeakingAttemptEvent(
      {
        attemptId,
        lessonId: "lesson-greetings-hello",
        promptId: "prompts.speakingGreeting",
        exerciseId: "lesson-greetings-hello-speak-1",
        attempt: 1,
        status: "permission_denied",
        band: "needs_work",
        hintCategory: "technical",
        reliability: "low",
        source: "fallback",
        fallbackReason: "permission_denied",
        numericScore: 0,
        hintPolicyKey: "speaking.greeting.basic",
        recordingUri: null,
        durationMs: null,
      },
      storage,
      "2026-03-09T23:05:00.000Z"
    );

    await clearSpeakingAttemptEvents(storage);
    const events = await readSpeakingAttemptEvents(storage);

    expect(events).toEqual([]);
    expect(storage.snapshot()[SPEAKING_ATTEMPT_STORAGE_KEY]).toBeUndefined();
  });
});
