import React from "react";
import renderer, { act } from "react-test-renderer";
import { createDefaultHabitPreferences } from "../features/habits/storage/habitPreferencesStorage";
import { useHomeDashboard } from "../features/home/hooks/useHomeDashboard";
import { HomeScreen } from "../features/home/screens/HomeScreen";
import { ThemeProvider } from "../ui/theme/ThemeProvider";

jest.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, options?: { defaultValue?: string }) => options?.defaultValue ?? key,
  }),
}));

jest.mock("../features/home/hooks/useHomeDashboard", () => ({
  useHomeDashboard: jest.fn(),
}));

const mockedUseHomeDashboard = useHomeDashboard as jest.MockedFunction<typeof useHomeDashboard>;

const createHomeProps = () =>
  ({
    navigation: {
      navigate: jest.fn(),
    },
    route: {
      key: "home-hero-visual-contract-key",
      name: "home",
      params: undefined,
    },
  }) as any;

const createDashboardState = (isGuest = true) => {
  const habitPreferences = createDefaultHabitPreferences();

  return {
    coachGuidance: {
      body: "Энэ алхмыг хийвэл өнөөдрийн ахиц илүү баттай үргэлжилнэ.",
      eyebrow: "Дараагийн алхам",
      intensity: "medium" as const,
      role: "guide" as const,
      title: "Одоо хийх хамгийн зөв алхам чинь бэлэн байна",
    },
    goalSavingValue: null,
    habitPreferences,
    habitSummary: {
      dayKey: "2026-03-14",
      achievedGoalToday: false,
      completedLessonsToday: 2,
      goalLessonsPerDay: 3,
      longestStreakDays: 5,
      pendingGoalEffectiveFromDayKey: null,
      pendingGoalLessonsPerDay: null,
      remainingLessonsToday: 1,
      streakDays: 3,
    },
    isGuest,
    learningDirectionId: "mn_to_en" as const,
    nextStep: {
      badge: "Өнөөдрийн санал",
      ctaLabel: "Санал болгосон хичээл рүү",
      lessonId: "lesson-greetings-hello",
      source: "recommendation" as const,
      supportingCopy: "Таны ахицад хамгийн ашигтай дараагийн алхмыг санал болгож байна.",
      titleFallback: "Мэндчилгээний эхлэл",
      titleKey: null,
    },
    onSelectGoal: jest.fn(),
    onSelectReminderTime: jest.fn(),
    onToggleReminder: jest.fn(),
    progressSummary: {
      completedLessons: 2,
      completedUnits: 1,
      totalLessons: 6,
      totalUnits: 2,
      totalXp: 200,
    },
    practiceCategories: [
      {
        id: "general_review" as const,
        labelKey: "home.practice.categoryGeneralReview",
        lessonId: "lesson-greetings-hello",
        objectiveKey: "curriculum.objectives.greetingsHello",
        rationaleKey: "home.practice.reasonGeneralReview",
        source: "progression" as const,
        titleKey: "curriculum.lessons.greetingsHello.title",
        totalScore: 8,
        urgency: "low" as const,
      },
    ],
    recommendations: [],
    reminderPermissionState: "undetermined" as const,
    reminderSavingField: null,
    selectedGoalValue: 1,
    sessionMeta: isGuest ? "guest-001" : "learner@example.com",
    todayPlan: {
      categories: [],
      nextLesson: {
        categoryId: "next_lesson" as const,
        labelKey: "home.practice.categoryNextLesson",
        lessonId: "lesson-greetings-hello",
        objectiveKey: "curriculum.objectives.greetingsHello",
        rationaleKey: "home.practice.reasonNextLesson",
        titleKey: "curriculum.lessons.greetingsHello.title",
      },
      reviewAction: {
        categoryId: "general_review" as const,
        labelKey: "home.practice.categoryGeneralReview",
        lessonId: "lesson-greetings-hello",
        objectiveKey: "curriculum.objectives.greetingsHello",
        rationaleKey: "home.practice.reasonGeneralReview",
        titleKey: "curriculum.lessons.greetingsHello.title",
      },
    },
  } satisfies ReturnType<typeof useHomeDashboard>;
};

const renderHomeScreen = () => {
  const props = createHomeProps();
  let tree!: renderer.ReactTestRenderer;

  act(() => {
    tree = renderer.create(
      <ThemeProvider>
        <HomeScreen {...props} />
      </ThemeProvider>
    );
  });

  return tree;
};

describe("Phase 12 Home hero visual contract", () => {
  afterEach(() => {
    mockedUseHomeDashboard.mockReset();
  });

  it("keeps the hero hierarchy anchors and embedded progress summary", () => {
    mockedUseHomeDashboard.mockReturnValue(createDashboardState(false));
    const tree = renderHomeScreen();
    const hero = tree.root.findByProps({ testID: "home-hero-card" });

    expect(hero.findByProps({ testID: "home-next-step-badge" })).toBeDefined();
    expect(hero.findByProps({ testID: "home-learning-direction-label" })).toBeDefined();
    expect(hero.findByProps({ testID: "home-next-step-title" })).toBeDefined();
    expect(hero.findByProps({ testID: "home-next-step-body" })).toBeDefined();
    expect(hero.findByProps({ testID: "home-hero-mascot" })).toBeDefined();
    expect(hero.findByProps({ testID: "home-open-curriculum" })).toBeDefined();
    expect(hero.findByProps({ testID: "home-coach-card" })).toBeDefined();
    expect(hero.findByProps({ testID: "home-coach-card-title" })).toBeDefined();
    expect(hero.findByProps({ testID: "home-coach-card-body" })).toBeDefined();
    expect(hero.findByProps({ testID: "home-progress-summary" })).toBeDefined();
    expect(hero.findByProps({ testID: "home-progress-title" })).toBeDefined();
    expect(hero.findByProps({ testID: "home-progress-track" })).toBeDefined();
    expect(hero.findByProps({ testID: "home-progress-fill" })).toBeDefined();

    act(() => {
      tree.unmount();
    });
  });

  it("keeps the guest auth action inside the hero when guest mode is active", () => {
    mockedUseHomeDashboard.mockReturnValue(createDashboardState(true));
    const tree = renderHomeScreen();
    const hero = tree.root.findByProps({ testID: "home-hero-card" });

    expect(hero.findByProps({ testID: "home-open-auth" })).toBeDefined();
    expect(hero.findByProps({ testID: "home-open-curriculum" })).toBeDefined();

    act(() => {
      tree.unmount();
    });
  });
});
