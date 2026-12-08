import { beginnerCourse } from "../features/curriculum/content/beginnerCourse";
import { selectHomeNextStep } from "../features/home/selectors/homeNextStepSelectors";
import { PracticeRecommendation } from "../features/personalization/selectors/recommendationSelectors";

const createRecommendation = (lessonId: string, rationaleTag: PracticeRecommendation["rationaleTag"]): PracticeRecommendation => ({
  lessonId,
  objectiveKey: "curriculum.objectives.greetingsHello",
  rationaleKey: "home.recommendationReasonProgress",
  rationaleTag,
  titleKey: "curriculum.lessons.greetingsHello.title",
  totalScore: 10,
});

describe("Phase 11 Home next-step selector", () => {
  it("selects the first lesson for a brand new guest learner", () => {
    const result = selectHomeNextStep({
      course: beginnerCourse,
      isGuest: true,
      placementStage: null,
      progressionLedger: {},
      recommendations: [],
    });

    expect(result.source).toBe("first-lesson");
    expect(result.lessonId).toBe("lesson-greetings-hello");
    expect(result.ctaLabel).toBe("Эхний хичээлээ эхлэх");
  });

  it("selects the next unlocked lesson when the learner has progress but no recommendation", () => {
    const result = selectHomeNextStep({
      course: beginnerCourse,
      isGuest: false,
      placementStage: null,
      progressionLedger: {
        "lesson-greetings-hello": {
          attempts: 2,
          bestAccuracy: 0.92,
          completedAt: "2026-03-14T10:00:00.000Z",
          passed: true,
        },
      },
      recommendations: [],
    });

    expect(result.source).toBe("next-unlocked");
    expect(result.lessonId).toBe("lesson-greetings-questions");
    expect(result.ctaLabel).toBe("Дараагийн хичээл рүү");
  });

  it("keeps the journey-aligned next lesson as primary even when a recommendation exists", () => {
    const result = selectHomeNextStep({
      course: beginnerCourse,
      isGuest: false,
      placementStage: null,
      progressionLedger: {
        "lesson-greetings-hello": {
          attempts: 2,
          bestAccuracy: 0.92,
          completedAt: "2026-03-14T10:00:00.000Z",
          passed: true,
        },
      },
      recommendations: [createRecommendation("lesson-routine-start", "mistake")],
    });

    expect(result.source).toBe("next-unlocked");
    expect(result.lessonId).toBe("lesson-greetings-questions");
    expect(result.ctaLabel).toBe("Дараагийн хичээл рүү");
  });

  it("starts a new learner at the placement entry lesson when a higher stage is recommended", () => {
    const result = selectHomeNextStep({
      course: beginnerCourse,
      isGuest: true,
      placementStage: "basic_conversation",
      progressionLedger: {},
      recommendations: [],
    });

    expect(result.source).toBe("placement-start");
    expect(result.lessonId).toBe("lesson-en-classroom-language-input");
    expect(result.ctaLabel).toBe("Тохирсон түвшнээс эхлэх");
  });

  it("uses English Mongolian-path copy when the learner selects English to Mongolian", () => {
    const result = selectHomeNextStep({
      course: beginnerCourse,
      isGuest: true,
      learningDirectionId: "en_to_mn",
      placementStage: null,
      progressionLedger: {},
      recommendations: [],
    });

    expect(result.source).toBe("first-lesson");
    expect(result.ctaLabel).toBe("Start first Mongolian lesson");
    expect(result.supportingCopy).toContain("Mongolian path");
  });

  it("continues within the unlocked placement window before falling back to earlier lessons", () => {
    const result = selectHomeNextStep({
      course: beginnerCourse,
      isGuest: false,
      placementStage: "basic_conversation",
      progressionLedger: {
        "lesson-en-classroom-language-input": {
          attempts: 3,
          bestAccuracy: 0.88,
          completedAt: "2026-03-18T10:00:00.000Z",
          passed: true,
        },
      },
      recommendations: [],
    });

    expect(result.source).toBe("placement-continue");
    expect(result.lessonId).toBe("lesson-en-classroom-language-production");
  });
});
