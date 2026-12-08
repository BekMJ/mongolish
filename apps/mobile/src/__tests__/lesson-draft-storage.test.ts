import {
  clearPersistedLessonDraft,
  getLessonDraftStorageKey,
  LESSON_DRAFT_SCHEMA_VERSION,
  LESSON_DRAFT_STORAGE_KEY_PREFIX,
  LessonDraftStorage,
  persistLessonDraft,
  readPersistedLessonDraft,
} from "../features/lesson/storage/lessonDraftStorage";
import { PROGRESSION_LEDGER_STORAGE_KEY } from "../features/curriculum/progression/progressionLedger";

type InMemoryStorage = LessonDraftStorage & {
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

const fixedTimestamp = "2026-03-06T03:30:00.000Z";
const lessonId = "lesson-greetings-hello";

const createSnapshot = () => {
  return {
    lessonId,
    stepIndex: 2,
    status: "feedback" as const,
    attemptsByExerciseId: {
      [`${lessonId}-mc-1`]: 1,
      [`${lessonId}-order-1`]: 2,
      [`${lessonId}-short-1`]: 1,
    },
    feedback: {
      exerciseId: `${lessonId}-short-1`,
      submittedAnswer: "helo",
      attempt: 1,
      isCorrect: false,
      scoreDelta: 0,
      hintKey: "feedback.hints.shortGreeting",
      reinforcementKey: null,
      explanationKey: "feedback.explanations.shortText.punctuationMismatch",
    },
    score: 2,
    completedSteps: 2,
  };
};

describe("LESS-04 lesson draft persistence", () => {
  it("persists and restores a versioned draft payload for a lesson", async () => {
    const storage = createStorage();
    const snapshot = createSnapshot();

    const payload = await persistLessonDraft(snapshot, storage, fixedTimestamp);
    const persisted = await readPersistedLessonDraft(lessonId, storage);

    expect(payload).toEqual({
      ...snapshot,
      version: LESSON_DRAFT_SCHEMA_VERSION,
      capturedAt: fixedTimestamp,
    });
    expect(persisted).toEqual(payload);
  });

  it("keeps draft storage isolated from progression ledger keys", () => {
    const draftStorageKey = getLessonDraftStorageKey(lessonId);

    expect(draftStorageKey).toContain(LESSON_DRAFT_STORAGE_KEY_PREFIX);
    expect(draftStorageKey).toContain(`v${LESSON_DRAFT_SCHEMA_VERSION}`);
    expect(draftStorageKey).not.toBe(PROGRESSION_LEDGER_STORAGE_KEY);
  });

  it("returns null when no draft exists for the lesson", async () => {
    const storage = createStorage();

    const draft = await readPersistedLessonDraft(lessonId, storage);

    expect(draft).toBeNull();
  });

  it("cleans up malformed draft payloads", async () => {
    const storage = createStorage();
    const storageKey = getLessonDraftStorageKey(lessonId);
    await storage.setItem(storageKey, "{not-json");

    const draft = await readPersistedLessonDraft(lessonId, storage);

    expect(draft).toBeNull();
    expect(storage.snapshot()[storageKey]).toBeUndefined();
  });

  it("cleans up incompatible draft payloads", async () => {
    const storage = createStorage();
    const storageKey = getLessonDraftStorageKey(lessonId);
    await storage.setItem(
      storageKey,
      JSON.stringify({
        ...createSnapshot(),
        lessonId,
        version: LESSON_DRAFT_SCHEMA_VERSION + 1,
        capturedAt: fixedTimestamp,
      })
    );

    const draft = await readPersistedLessonDraft(lessonId, storage);

    expect(draft).toBeNull();
    expect(storage.snapshot()[storageKey]).toBeUndefined();
  });

  it("clears persisted draft when requested", async () => {
    const storage = createStorage();
    const snapshot = createSnapshot();
    const storageKey = getLessonDraftStorageKey(lessonId);

    await persistLessonDraft(snapshot, storage, fixedTimestamp);
    await clearPersistedLessonDraft(lessonId, storage);

    expect(storage.snapshot()[storageKey]).toBeUndefined();
  });

  it("persists speak-repeat feedback payloads with structured answer metadata", async () => {
    const storage = createStorage();
    const storageKey = getLessonDraftStorageKey(lessonId);
    const snapshot = {
      ...createSnapshot(),
      stepIndex: 5,
      feedback: {
        exerciseId: `${lessonId}-speak-1`,
        submittedAnswer: {
          status: "recorded" as const,
          attemptIndex: 2,
          recordingUri: "memory://speak-repeat/attempt-2",
          durationMs: 1700,
        },
        attempt: 2,
        isCorrect: true,
        scoreDelta: 1,
        hintKey: null,
        reinforcementKey: "feedback:speaking.reinforcement.improving",
      },
    };

    const payload = await persistLessonDraft(snapshot, storage, fixedTimestamp);
    const restored = await readPersistedLessonDraft(lessonId, storage);

    expect(payload.feedback?.exerciseId).toBe(`${lessonId}-speak-1`);
    expect(restored?.feedback?.exerciseId).toBe(`${lessonId}-speak-1`);
    expect(storage.snapshot()[storageKey]).toBeDefined();
  });
});
