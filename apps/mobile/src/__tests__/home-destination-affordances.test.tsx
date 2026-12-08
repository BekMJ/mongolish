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
      key: "home-destination-affordances-key",
      name: "home",
      params: undefined,
    },
  }) as any;

const createDashboardState = (lessonId: string | null = "lesson-greetings-hello") => {
  const habitPreferences = createDefaultHabitPreferences();

  return {
    coachGuidance: {
      body: "Одоо энэ хичээл рүү орвол өнөөдрийн хэмнэлээ хадгална.",
      eyebrow: "Санал болгосон алхам",
      intensity: "medium" as const,
      role: "encourage" as const,
      title: "Одоо энэ хичээл хамгийн их хэрэг болно",
    },
    goalSavingValue: null,
    habitPreferences,
    habitSummary: {
      dayKey: "2026-03-14",
      achievedGoalToday: false,
      completedLessonsToday: 1,
      goalLessonsPerDay: 3,
      longestStreakDays: 5,
      pendingGoalEffectiveFromDayKey: null,
      pendingGoalLessonsPerDay: null,
      remainingLessonsToday: 2,
      streakDays: 3,
    },
    isGuest: true,
    learningDirectionId: "mn_to_en" as const,
    nextStep: {
      badge: "Өнөөдрийн санал",
      ctaLabel: "Санал болгосон хичээл рүү",
      lessonId,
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
        id: "mistakes" as const,
        labelKey: "home.practice.categoryMistakes",
        lessonId: "lesson-routine-start",
        objectiveKey: "curriculum.objectives.routineStart",
        rationaleKey: "home.practice.reasonMistakes",
        source: "recommendation" as const,
        titleKey: "curriculum.lessons.routineStart.title",
        totalScore: 30,
        urgency: "high" as const,
      },
    ],
    recommendations: [
      {
        lessonId: "lesson-routine-start",
        objectiveKey: "curriculum.objectives.routineStart",
        rationaleKey: "home.recommendationReasonProgress",
        rationaleTag: "progress" as const,
        titleKey: "curriculum.lessons.routineStart.title",
        totalScore: 8,
      },
    ],
    reminderPermissionState: "undetermined" as const,
    reminderSavingField: null,
    selectedGoalValue: 1,
    sessionMeta: "guest-001",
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
        categoryId: "mistakes" as const,
        labelKey: "home.practice.categoryMistakes",
        lessonId: "lesson-routine-start",
        objectiveKey: "curriculum.objectives.routineStart",
        rationaleKey: "home.practice.reasonMistakes",
        titleKey: "curriculum.lessons.routineStart.title",
      },
    },
  } satisfies ReturnType<typeof useHomeDashboard>;
};

const renderHomeScreen = (props = createHomeProps()) => {
  let tree!: renderer.ReactTestRenderer;

  act(() => {
    tree = renderer.create(
      <ThemeProvider>
        <HomeScreen {...props} />
      </ThemeProvider>
    );
  });

  return { props, tree };
};

describe("Phase 13 Home destination affordances", () => {
  afterEach(() => {
    mockedUseHomeDashboard.mockReset();
  });

  it("renders a destination rail and deep-links hero and recommendation actions to lesson objectives", () => {
    mockedUseHomeDashboard.mockReturnValue(createDashboardState());
    const { props, tree } = renderHomeScreen();

    expect(tree.root.findByProps({ testID: "home-destination-rail" })).toBeDefined();
    expect(tree.root.findByProps({ testID: "home-destination-curriculum" })).toBeDefined();
    expect(tree.root.findByProps({ testID: "home-destination-next-step" })).toBeDefined();
    expect(tree.root.findByProps({ testID: "home-destination-recommendation" })).toBeDefined();
    expect(tree.root.findByProps({ testID: "home-practice-loop-card" })).toBeDefined();
    expect(tree.root.findByProps({ testID: "home-today-next-cta" })).toBeDefined();
    expect(tree.root.findByProps({ testID: "home-today-review-cta" })).toBeDefined();

    act(() => {
      tree.root.findByProps({ testID: "home-open-curriculum" }).props.onPress();
    });
    expect(props.navigation.navigate).toHaveBeenCalledWith("curriculum", {
      screen: "LessonObjective",
      params: {
        lessonId: "lesson-greetings-hello",
      },
    });

    act(() => {
      tree.root.findByProps({ testID: "home-today-review-cta" }).props.onPress();
    });
    expect(props.navigation.navigate).toHaveBeenCalledWith("curriculum", {
      screen: "LessonObjective",
      params: {
        lessonId: "lesson-routine-start",
      },
    });

    act(() => {
      tree.root.findByProps({ testID: "home-recommendation-item-0" }).props.onPress();
    });
    expect(props.navigation.navigate).toHaveBeenCalledWith("curriculum", {
      screen: "LessonObjective",
      params: {
        lessonId: "lesson-routine-start",
      },
    });

    act(() => {
      tree.unmount();
    });
  });

  it("falls back to the curriculum root when no direct lesson target exists", () => {
    mockedUseHomeDashboard.mockReturnValue(createDashboardState(null));
    const { props, tree } = renderHomeScreen();

    act(() => {
      tree.root.findByProps({ testID: "home-open-curriculum" }).props.onPress();
    });

    expect(props.navigation.navigate).toHaveBeenCalledWith("curriculum");

    act(() => {
      tree.root.findByProps({ testID: "home-destination-curriculum" }).props.onPress();
    });

    expect(props.navigation.navigate).toHaveBeenCalledWith("curriculum");

    act(() => {
      tree.unmount();
    });
  });
});
