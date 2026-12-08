import { CurriculumCourse, CurriculumLesson } from "../features/curriculum/types/curriculum";
import { ProgressionLedger } from "../features/curriculum/progression/progressionLedger";
import {
  selectPracticeCategories,
  selectTodayLearningPlan,
} from "../features/practice/selectors/practicePlanSelectors";
import { PracticeRecommendation } from "../features/personalization/selectors/recommendationSelectors";
import { RecommendationSignal } from "../features/personalization/signals/recommendationSignals";

const createLesson = (overrides: Partial<CurriculumLesson>): CurriculumLesson => ({
  id: "lesson-one",
  unitId: "unit-one",
  unitOrder: 1,
  orderInUnit: 1,
  pathOrder: 1,
  nodeType: "lesson",
  titleKey: "curriculum.lessons.one.title",
  objectiveKey: "curriculum.objectives.one",
  prerequisiteLessonIds: [],
  passRule: { minAccuracy: 0.8, minCorrectAnswers: 6 },
  isReview: false,
  isCheckpoint: false,
  skillTags: [],
  introducedItemIds: [],
  reviewItemIds: [],
  difficultyBand: "intro",
  rewardProfile: { baseXp: 10, bonusXp: 5, gems: 3, chestEligible: false },
  prioritizedIntents: ["daily_conversation"],
  ...overrides,
});

const createCourse = (lessons: CurriculumLesson[]): CurriculumCourse => ({
  id: "test-course",
  localePair: { source: "mn", target: "en" },
  metadata: {
    onboardingIntentPolicy: "single_path_prioritized_examples",
    reviewCadence: 3,
    unitLessonCount: { min: 3, max: 3 },
    checkpointLessonAtUnitEnd: true,
  },
  units: [
    {
      id: "unit-one",
      order: 1,
      titleKey: "curriculum.units.one.title",
      lessonIds: lessons.map((lesson) => lesson.id),
    },
  ],
  lessons,
});

const createRecommendation = (
  overrides: Partial<PracticeRecommendation>
): PracticeRecommendation => ({
  lessonId: "lesson-one",
  titleKey: "curriculum.lessons.one.title",
  objectiveKey: "curriculum.objectives.one",
  rationaleTag: "progress",
  rationaleKey: "home.recommendationReasonProgress",
  totalScore: 8,
  ...overrides,
});

const createSignal = (overrides: Partial<RecommendationSignal>): RecommendationSignal => ({
  lessonId: "lesson-one",
  mistakeScore: 0,
  intentScore: 0,
  progressScore: 4,
  speakingScore: 0,
  totalScore: 4,
  reasonTags: ["progress"],
  ...overrides,
});

describe("Phase 40 practice planning selectors", () => {
  it("prioritizes mistake practice over generic progress recommendations", () => {
    const course = createCourse([
      createLesson({ id: "lesson-one", pathOrder: 1 }),
      createLesson({ id: "lesson-two", pathOrder: 2, titleKey: "curriculum.lessons.two.title" }),
    ]);
    const categories = selectPracticeCategories({
      course,
      progressionLedger: {},
      recommendations: [
        createRecommendation({
          lessonId: "lesson-two",
          titleKey: "curriculum.lessons.two.title",
          rationaleTag: "progress",
          totalScore: 12,
        }),
        createRecommendation({
          lessonId: "lesson-one",
          rationaleTag: "mistake",
          totalScore: 20,
        }),
      ],
      signals: [
        createSignal({
          lessonId: "lesson-one",
          mistakeScore: 30,
          totalScore: 34,
          reasonTags: ["mistake", "progress"],
        }),
      ],
    });

    expect(categories[0]).toMatchObject({
      id: "mistakes",
      lessonId: "lesson-one",
      urgency: "high",
    });
    expect(categories.some((category) => category.id === "next_lesson")).toBe(true);
  });

  it("creates weak, due, listening, and grammar categories from item review state", () => {
    const course = createCourse([
      createLesson({
        id: "lesson-review",
        introducedItemIds: ["listen:item", "grammar:item"],
        pathOrder: 1,
        skillTags: ["listening", "grammar"],
      }),
    ]);
    const progressionLedger: ProgressionLedger = {
      "lesson-review": {
        attempts: 1,
        bestAccuracy: 0.9,
        passed: true,
        completedAt: "2026-06-01T00:00:00.000Z",
        itemReviewState: {
          "listen:item": {
            itemId: "listen:item",
            skillDimension: "listening",
            lastSeenAt: "2026-06-01T00:00:00.000Z",
            attempts: 2,
            correctCount: 1,
            mistakeCount: 1,
            strength: 0.42,
            dueAt: "2026-06-10T00:00:00.000Z",
          },
          "grammar:item": {
            itemId: "grammar:item",
            skillDimension: "grammar",
            lastSeenAt: "2026-06-01T00:00:00.000Z",
            attempts: 2,
            correctCount: 1,
            mistakeCount: 2,
            strength: 0.7,
            dueAt: "2026-06-10T00:00:00.000Z",
          },
        },
      },
    };
    const categories = selectPracticeCategories({
      course,
      progressionLedger,
      recommendations: [],
      nowIso: "2026-06-18T00:00:00.000Z",
    });
    const ids = categories.map((category) => category.id);

    expect(ids).toContain("weak_items");
    expect(ids).toContain("due_review");
    expect(ids).toContain("listening");
    expect(ids).toContain("grammar");
  });

  it("chooses different next lesson and review actions when possible", () => {
    const course = createCourse([
      createLesson({ id: "lesson-one", pathOrder: 1 }),
      createLesson({
        id: "lesson-two",
        pathOrder: 2,
        prerequisiteLessonIds: ["lesson-one"],
        titleKey: "curriculum.lessons.two.title",
      }),
    ]);
    const plan = selectTodayLearningPlan({
      course,
      progressionLedger: {
        "lesson-one": {
          attempts: 1,
          bestAccuracy: 0.85,
          passed: true,
          completedAt: "2026-06-01T00:00:00.000Z",
        },
      },
      recommendations: [
        createRecommendation({
          lessonId: "lesson-one",
          rationaleTag: "mistake",
          totalScore: 30,
        }),
      ],
      signals: [
        createSignal({
          lessonId: "lesson-one",
          mistakeScore: 30,
          totalScore: 30,
          reasonTags: ["mistake"],
        }),
      ],
    });

    expect(plan.nextLesson?.lessonId).toBe("lesson-two");
    expect(plan.reviewAction?.lessonId).toBe("lesson-one");
  });

  it("returns a safe fallback category for empty courses", () => {
    const categories = selectPracticeCategories({
      course: createCourse([]),
      progressionLedger: {},
      recommendations: [],
    });

    expect(categories).toHaveLength(1);
    expect(categories[0]).toMatchObject({
      id: "general_review",
      lessonId: null,
      source: "fallback",
    });
  });

  it("works for English-to-Mongolian courses without changing category semantics", () => {
    const course = {
      ...createCourse([createLesson({ id: "mn-lesson-one", pathOrder: 1 })]),
      id: "en-mn-test",
      localePair: { source: "en", target: "mn" } as const,
    };
    const categories = selectPracticeCategories({
      course,
      progressionLedger: {},
      recommendations: [],
    });

    expect(categories.some((category) => category.id === "next_lesson")).toBe(true);
    expect(categories.find((category) => category.id === "next_lesson")?.lessonId).toBe("mn-lesson-one");
  });
});
