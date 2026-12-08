import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  EnglishExposureValue,
  EnglishSelfAssessmentValue,
  ONBOARDING_PLACEMENT_STORAGE_KEY,
  OnboardingPlacementPayload,
  onboardingPlacementPayloadSchema,
} from "../types/onboardingPlacement";
import { buildPlacementPayload } from "../placement/placementRecommendation";

export type OnboardingPlacementStorage = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
};

const defaultStorage: OnboardingPlacementStorage = AsyncStorage;

export async function persistOnboardingPlacement(
  {
    exposure,
    selfAssessment,
    quizRequired,
    quizScore,
    skillBands,
    confidence,
    answeredQuestionIds,
  }: {
    exposure: EnglishExposureValue;
    selfAssessment: EnglishSelfAssessmentValue;
    quizRequired: boolean;
    quizScore: number | null;
    skillBands?: Record<string, "A0" | "A1" | "A2">;
    confidence?: number;
    answeredQuestionIds?: string[];
  },
  storage: OnboardingPlacementStorage = defaultStorage,
  capturedAt = new Date().toISOString()
): Promise<OnboardingPlacementPayload> {
  const payload = buildPlacementPayload({
    exposure,
    selfAssessment,
    quizRequired,
    quizScore,
    skillBands,
    confidence,
    answeredQuestionIds,
    capturedAt,
  });
  await storage.setItem(ONBOARDING_PLACEMENT_STORAGE_KEY, JSON.stringify(payload));
  return payload;
}

export async function readPersistedOnboardingPlacement(
  storage: OnboardingPlacementStorage = defaultStorage
): Promise<OnboardingPlacementPayload | null> {
  const rawPayload = await storage.getItem(ONBOARDING_PLACEMENT_STORAGE_KEY);

  if (!rawPayload) {
    return null;
  }

  try {
    return onboardingPlacementPayloadSchema.parse(JSON.parse(rawPayload));
  } catch (_error) {
    await storage.removeItem(ONBOARDING_PLACEMENT_STORAGE_KEY);
    return null;
  }
}

export async function clearPersistedOnboardingPlacement(
  storage: OnboardingPlacementStorage = defaultStorage
): Promise<void> {
  await storage.removeItem(ONBOARDING_PLACEMENT_STORAGE_KEY);
}
