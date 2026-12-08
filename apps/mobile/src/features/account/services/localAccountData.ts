import AsyncStorage from "@react-native-async-storage/async-storage";
import { LEARNING_DIRECTION_STORAGE_KEY } from "../../curriculum/state/learningDirectionStore";
import { MONGOLIAN_SCRIPT_PREFERENCE_STORAGE_KEY } from "../../curriculum/state/scriptPreferenceStore";
import { PROGRESSION_LEDGER_STORAGE_KEY } from "../../curriculum/progression/progressionLedger";
import { HABIT_PREFERENCES_STORAGE_KEY } from "../../habits/storage/habitPreferencesStorage";
import { LESSON_DRAFT_STORAGE_KEY_PREFIX } from "../../lesson/storage/lessonDraftStorage";
import { OFFLINE_OPERATION_LOG_STORAGE_KEY } from "../../offline/ops/offlineOperationLogStorage";
import { OFFLINE_PACK_STORAGE_KEY } from "../../offline/storage/offlinePackStorage";
import { ONBOARDING_INTENT_STORAGE_KEY } from "../../onboarding/types/onboardingIntent";
import { ONBOARDING_PLACEMENT_STORAGE_KEY } from "../../onboarding/types/onboardingPlacement";
import { MISTAKE_LEDGER_STORAGE_KEY } from "../../personalization/storage/mistakeLedgerStorage";
import { SPEAKING_ATTEMPT_STORAGE_KEY } from "../../speaking/storage/speakingAttemptStorage";
import { SYNC_STATE_STORAGE_KEY } from "../../sync/storage/syncStateStorage";

type AccountDataStorage = Pick<
  typeof AsyncStorage,
  "getAllKeys" | "multiRemove" | "removeItem"
>;

const FIXED_USER_DATA_KEYS = [
  HABIT_PREFERENCES_STORAGE_KEY,
  LEARNING_DIRECTION_STORAGE_KEY,
  MISTAKE_LEDGER_STORAGE_KEY,
  MONGOLIAN_SCRIPT_PREFERENCE_STORAGE_KEY,
  OFFLINE_OPERATION_LOG_STORAGE_KEY,
  OFFLINE_PACK_STORAGE_KEY,
  ONBOARDING_INTENT_STORAGE_KEY,
  ONBOARDING_PLACEMENT_STORAGE_KEY,
  PROGRESSION_LEDGER_STORAGE_KEY,
  SPEAKING_ATTEMPT_STORAGE_KEY,
  SYNC_STATE_STORAGE_KEY,
];

const USER_DATA_PREFIXES = [LESSON_DRAFT_STORAGE_KEY_PREFIX];

export const clearLocalAccountData = async (
  storage: AccountDataStorage = AsyncStorage
): Promise<void> => {
  const existingKeys = await storage.getAllKeys();
  const prefixedKeys = existingKeys.filter((key) =>
    USER_DATA_PREFIXES.some((prefix) => key.startsWith(prefix))
  );
  const keysToRemove = Array.from(new Set([...FIXED_USER_DATA_KEYS, ...prefixedKeys]));

  if (typeof storage.multiRemove === "function") {
    await storage.multiRemove(keysToRemove);
    return;
  }

  await Promise.all(keysToRemove.map((key) => storage.removeItem(key)));
};
