import {
  getCourseRegistryEntry,
  getPlayableCourseForDirection,
  isCoursePlayableForDirection,
} from "../features/curriculum/content/courseRegistry";
import {
  clearPersistedLearningDirection,
  LEARNING_DIRECTION_STORAGE_KEY,
  LearningDirectionStorage,
  persistLearningDirection,
  readPersistedLearningDirection,
} from "../features/curriculum/state/learningDirectionStore";
import {
  DEFAULT_LEARNING_DIRECTION_ID,
  getLearningDirection,
  resolveLearningDirectionId,
} from "../features/curriculum/types/learningDirection";

type InMemoryStorage = LearningDirectionStorage & {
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

describe("v3.4 learning direction foundation", () => {
  it("defaults unknown direction input to the existing Mongolian to English path", () => {
    expect(resolveLearningDirectionId("en_to_mn")).toBe("en_to_mn");
    expect(resolveLearningDirectionId("unknown")).toBe(DEFAULT_LEARNING_DIRECTION_ID);
    expect(getLearningDirection().courseId).toBe("mn-en-beginner");
  });

  it("registers English to Mongolian as a playable starter path", () => {
    expect(getCourseRegistryEntry("mn_to_en").course?.id).toBe("mn-en-beginner");
    expect(isCoursePlayableForDirection("mn_to_en")).toBe(true);
    expect(getCourseRegistryEntry("en_to_mn").course?.id).toBe("en-mn-starter");
    expect(isCoursePlayableForDirection("en_to_mn")).toBe(true);
    expect(getPlayableCourseForDirection("en_to_mn").id).toBe("en-mn-starter");
  });

  it("persists and reads the selected direction for guest or signed-in learners", async () => {
    const storage = createStorage();

    await persistLearningDirection("en_to_mn", storage);

    expect(storage.snapshot()[LEARNING_DIRECTION_STORAGE_KEY]).toBe("en_to_mn");
    await expect(readPersistedLearningDirection(storage)).resolves.toBe("en_to_mn");
  });

  it("falls back to the default direction and clears corrupt stored values", async () => {
    const storage = createStorage();

    await storage.setItem(LEARNING_DIRECTION_STORAGE_KEY, "invalid");

    await expect(readPersistedLearningDirection(storage)).resolves.toBe("mn_to_en");
    expect(storage.snapshot()[LEARNING_DIRECTION_STORAGE_KEY]).toBeUndefined();
  });

  it("clears persisted direction state", async () => {
    const storage = createStorage();

    await persistLearningDirection("en_to_mn", storage);
    await clearPersistedLearningDirection(storage);

    expect(storage.snapshot()[LEARNING_DIRECTION_STORAGE_KEY]).toBeUndefined();
  });
});
