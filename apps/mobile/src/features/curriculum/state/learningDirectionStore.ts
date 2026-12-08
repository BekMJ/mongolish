import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  DEFAULT_LEARNING_DIRECTION_ID,
  LearningDirectionId,
  resolveLearningDirectionId,
} from "../types/learningDirection";

export const LEARNING_DIRECTION_STORAGE_KEY = "nomadlingo.learning.direction.v1";

export type LearningDirectionStorage = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
};

const defaultStorage: LearningDirectionStorage = AsyncStorage;

export async function persistLearningDirection(
  directionId: LearningDirectionId,
  storage: LearningDirectionStorage = defaultStorage
): Promise<LearningDirectionId> {
  const normalizedDirectionId = resolveLearningDirectionId(directionId);

  await storage.setItem(LEARNING_DIRECTION_STORAGE_KEY, normalizedDirectionId);
  return normalizedDirectionId;
}

export async function readPersistedLearningDirection(
  storage: LearningDirectionStorage = defaultStorage
): Promise<LearningDirectionId> {
  const rawDirectionId = await storage.getItem(LEARNING_DIRECTION_STORAGE_KEY);
  const normalizedDirectionId = resolveLearningDirectionId(rawDirectionId);

  if (rawDirectionId && normalizedDirectionId !== rawDirectionId) {
    await storage.removeItem(LEARNING_DIRECTION_STORAGE_KEY);
  }

  return normalizedDirectionId ?? DEFAULT_LEARNING_DIRECTION_ID;
}

export async function clearPersistedLearningDirection(
  storage: LearningDirectionStorage = defaultStorage
): Promise<void> {
  await storage.removeItem(LEARNING_DIRECTION_STORAGE_KEY);
}
