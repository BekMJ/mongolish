import {
  clearPersistedOnboardingPlacement,
  persistOnboardingPlacement,
  readPersistedOnboardingPlacement,
  OnboardingPlacementStorage,
} from "../features/onboarding/state/onboardingPlacementStore";
import { buildPlacementPayload, shouldRequirePlacementQuiz } from "../features/onboarding/placement/placementRecommendation";
import {
  getAdaptivePlacementQuizQuestions,
  getPlacementQuizQuestions,
  scoreAdaptivePlacementQuestions,
} from "../features/onboarding/placement/placementQuestionBank";
import {
  ONBOARDING_PLACEMENT_STORAGE_KEY,
  PLACEMENT_TARGET_LANGUAGE,
} from "../features/onboarding/types/onboardingPlacement";

type InMemoryStorage = OnboardingPlacementStorage & {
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

describe("PLCM-01 onboarding placement persistence", () => {
  const fixedTimestamp = "2026-03-17T12:00:00.000Z";

  it("skips the quiz for clear beginners with no prior exposure", () => {
    expect(shouldRequirePlacementQuiz("none", "complete_beginner")).toBe(false);
    expect(shouldRequirePlacementQuiz("none", "basic_phrases")).toBe(false);
    expect(shouldRequirePlacementQuiz("school", "basic_phrases")).toBe(true);
  });

  it("persists a self-assessment-only recommendation for complete beginners", async () => {
    const storage = createStorage();

    const payload = await persistOnboardingPlacement(
      {
        exposure: "none",
        selfAssessment: "complete_beginner",
        quizRequired: false,
        quizScore: null,
      },
      storage,
      fixedTimestamp
    );

    expect(payload).toEqual({
      target_language: PLACEMENT_TARGET_LANGUAGE,
      exposure: "none",
      self_assessment: "complete_beginner",
      quiz_required: false,
      quiz_score: null,
      recommended_stage: "orientation",
      overall_stage: "orientation",
      skill_bands: {},
      confidence: 0.62,
      answered_question_ids: [],
      recommended_entry_lesson_id: "lesson-greetings-hello",
      placement_source: "self_assessment_only",
      captured_at: fixedTimestamp,
    });
    expect(JSON.parse(storage.snapshot()[ONBOARDING_PLACEMENT_STORAGE_KEY])).toEqual(payload);
  });

  it("caps quiz-based placement to a safe self-assessment upper bound", () => {
    const payload = buildPlacementPayload({
      exposure: "daily_use",
      selfAssessment: "short_conversations",
      quizRequired: true,
      quizScore: 5,
      capturedAt: fixedTimestamp,
    });

    expect(payload.recommended_stage).toBe("basic_conversation");
    expect(payload.placement_source).toBe("self_assessment_plus_quiz");
    expect(payload.target_language).toBe(PLACEMENT_TARGET_LANGUAGE);
  });

  it("uses direction-specific placement quiz prompts", () => {
    const englishPathQuestions = getPlacementQuizQuestions("mn_to_en");
    const mongolianPathQuestions = getPlacementQuizQuestions("en_to_mn");

    expect(englishPathQuestions[0]?.prompt).toContain("`Hello`");
    expect(mongolianPathQuestions[0]?.prompt).toContain("`Сайн уу`");
    expect(mongolianPathQuestions[0]?.choices.map((choice) => choice.label)).toContain("Hello");
  });

  it("builds adaptive English placement evidence with skill bands", () => {
    const questions = getAdaptivePlacementQuizQuestions({
      learningDirectionId: "mn_to_en",
      selfAssessment: "familiar_topics",
    });
    const answers = Object.fromEntries(
      questions.map((question, index) => [
        question.id,
        index % 2 === 0 ? question.correctChoiceId : "wrong",
      ])
    );
    const result = scoreAdaptivePlacementQuestions(questions, answers);

    expect(questions).toHaveLength(12);
    expect(result.quizScore).toBeGreaterThan(0);
    expect(result.answeredQuestionIds).toHaveLength(12);
    expect(result.skillBands.grammar).toBeDefined();
    expect(result.skillBands.listening).toBeDefined();
    expect(result.skillBands.writing).toBeDefined();
    expect(result.confidence).toBeGreaterThan(0.8);
  });

  it("drops invalid placement payloads and clears corrupted storage values", async () => {
    const storage = createStorage();

    await storage.setItem(
      ONBOARDING_PLACEMENT_STORAGE_KEY,
      JSON.stringify({
        target_language: "english",
        exposure: "invalid",
      })
    );

    const parsed = await readPersistedOnboardingPlacement(storage);

    expect(parsed).toBeNull();
    expect(storage.snapshot()[ONBOARDING_PLACEMENT_STORAGE_KEY]).toBeUndefined();
  });

  it("clears persisted placement when requested", async () => {
    const storage = createStorage();

    await persistOnboardingPlacement(
      {
        exposure: "school",
        selfAssessment: "basic_phrases",
        quizRequired: true,
        quizScore: 2,
      },
      storage,
      fixedTimestamp
    );
    await clearPersistedOnboardingPlacement(storage);

    expect(storage.snapshot()[ONBOARDING_PLACEMENT_STORAGE_KEY]).toBeUndefined();
  });
});
