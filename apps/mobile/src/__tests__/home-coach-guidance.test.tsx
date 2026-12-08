import { createDefaultHabitSummary } from "../features/habits/selectors/habitSelectors";
import { selectHomeCoachGuidance } from "../features/home/selectors/homeCoachSelectors";
import { HomeNextStep } from "../features/home/selectors/homeNextStepSelectors";

const createNextStep = (overrides?: Partial<HomeNextStep>): HomeNextStep => ({
  badge: "Дараагийн алхам",
  ctaLabel: "Дараагийн хичээл рүү",
  lessonId: "lesson-greetings-questions",
  source: "next-unlocked",
  supportingCopy: "Нээгдсэн дараагийн хичээл тань бэлэн байна.",
  titleFallback: "Дараагийн хичээлээ үргэлжлүүлээрэй",
  titleKey: null,
  ...overrides,
});

describe("Phase 21 Home coach guidance selector", () => {
  it("guides a learner into the placement entry when the next step is a placement start", () => {
    const guidance = selectHomeCoachGuidance({
      habitSummary: createDefaultHabitSummary(),
      isGuest: true,
      nextStep: createNextStep({
        ctaLabel: "Тохирсон түвшнээс эхлэх",
        lessonId: "lesson-routine-start",
        source: "placement-start",
      }),
    });

    expect(guidance.role).toBe("guide");
    expect(guidance.intensity).toBe("medium");
    expect(guidance.eyebrow).toBe("Танд тохирсон эхлэл");
    expect(guidance.title).toContain("эхэл");
  });

  it("switches to routine guidance when the learner still has lessons left today", () => {
    const guidance = selectHomeCoachGuidance({
      habitSummary: {
        ...createDefaultHabitSummary(),
        completedLessonsToday: 1,
        goalLessonsPerDay: 3,
        remainingLessonsToday: 2,
      },
      isGuest: false,
      nextStep: createNextStep(),
    });

    expect(guidance.role).toBe("guide");
    expect(guidance.eyebrow).toBe("Өдрийн зорилго");
    expect(guidance.title).toContain("2 хичээл");
  });

  it("shifts to encouragement after the daily goal is already complete", () => {
    const guidance = selectHomeCoachGuidance({
      habitSummary: {
        ...createDefaultHabitSummary(),
        achievedGoalToday: true,
        completedLessonsToday: 3,
        goalLessonsPerDay: 3,
        remainingLessonsToday: 0,
      },
      isGuest: false,
      nextStep: createNextStep(),
    });

    expect(guidance.role).toBe("encourage");
    expect(guidance.intensity).toBe("low");
    expect(guidance.title).toContain("зорилго");
  });

  it("keeps completed-path guidance in coach territory instead of reaction territory", () => {
    const guidance = selectHomeCoachGuidance({
      habitSummary: {
        ...createDefaultHabitSummary(),
        achievedGoalToday: false,
        completedLessonsToday: 2,
        goalLessonsPerDay: 2,
        remainingLessonsToday: 0,
      },
      isGuest: false,
      nextStep: createNextStep({
        ctaLabel: "Сургалтын зам харах",
        lessonId: null,
        source: "completed-path",
      }),
    });

    expect(guidance.role).toBe("guide");
    expect(guidance.intensity).toBe("low");
    expect(guidance.body).toContain("давтлага");
  });
});
