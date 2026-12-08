import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  ONBOARDING_INTENT_STORAGE_KEY,
  OnboardingIntentPayload,
  OnboardingIntentValue,
  onboardingIntentPayloadSchema,
} from "../types/onboardingIntent";

export type OnboardingIntentStorage = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
};

const defaultStorage: OnboardingIntentStorage = AsyncStorage;

const normalizeIntents = (selectedIntents: OnboardingIntentValue[]): OnboardingIntentValue[] => {
  return Array.from(new Set(selectedIntents));
};

const buildPayload = (
  selectedIntents: OnboardingIntentValue[],
  intentSkipped: boolean,
  capturedAt: string
): OnboardingIntentPayload => {
  return onboardingIntentPayloadSchema.parse({
    selected_intents: intentSkipped ? [] : normalizeIntents(selectedIntents),
    intent_skipped: intentSkipped,
    captured_at: capturedAt,
  });
};

export async function persistSelectedIntents(
  selectedIntents: OnboardingIntentValue[],
  storage: OnboardingIntentStorage = defaultStorage,
  capturedAt = new Date().toISOString()
): Promise<OnboardingIntentPayload> {
  const payload = buildPayload(selectedIntents, false, capturedAt);
  await storage.setItem(ONBOARDING_INTENT_STORAGE_KEY, JSON.stringify(payload));
  return payload;
}

export async function persistSkippedIntent(
  storage: OnboardingIntentStorage = defaultStorage,
  capturedAt = new Date().toISOString()
): Promise<OnboardingIntentPayload> {
  const payload = buildPayload([], true, capturedAt);
  await storage.setItem(ONBOARDING_INTENT_STORAGE_KEY, JSON.stringify(payload));
  return payload;
}

export async function readPersistedOnboardingIntent(
  storage: OnboardingIntentStorage = defaultStorage
): Promise<OnboardingIntentPayload | null> {
  const rawPayload = await storage.getItem(ONBOARDING_INTENT_STORAGE_KEY);

  if (!rawPayload) {
    return null;
  }

  try {
    return onboardingIntentPayloadSchema.parse(JSON.parse(rawPayload));
  } catch (_error) {
    await storage.removeItem(ONBOARDING_INTENT_STORAGE_KEY);
    return null;
  }
}

export async function clearPersistedOnboardingIntent(
  storage: OnboardingIntentStorage = defaultStorage
): Promise<void> {
  await storage.removeItem(ONBOARDING_INTENT_STORAGE_KEY);
}
