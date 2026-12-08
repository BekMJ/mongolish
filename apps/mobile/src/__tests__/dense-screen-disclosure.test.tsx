import React from "react";
import renderer, { act } from "react-test-renderer";
import { createDefaultHabitPreferences } from "../features/habits/storage/habitPreferencesStorage";
import { useHomeDashboard } from "../features/home/hooks/useHomeDashboard";
import { HomeScreen } from "../features/home/screens/HomeScreen";
import { ThemeProvider } from "../ui/theme/ThemeProvider";

jest.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, options?: { defaultValue?: string; time?: string }) => {
      if (options?.defaultValue) {
        return options.defaultValue.replace("{{time}}", options.time ?? "");
      }

      return key;
    },
  }),
}));

jest.mock("../features/home/hooks/useHomeDashboard", () => ({
  useHomeDashboard: jest.fn(),
}));

jest.mock("../ui/motion/useMotionPreferences", () => {
  const actual = jest.requireActual("../ui/motion/useMotionPreferences");

  return {
    ...actual,
    useMotionPreferences: () => ({
      allowsMotion: false,
      durations: {
        quick: 0,
        standard: 0,
        emphasis: 0,
        transition: 0,
      },
      distances: {
        entrance: 0,
      },
    }),
  };
});

const mockedUseHomeDashboard = useHomeDashboard as jest.MockedFunction<typeof useHomeDashboard>;

const createHomeProps = () =>
  ({
    navigation: {
      navigate: jest.fn(),
    },
    route: {
      key: "home-dense-disclosure-test-key",
      name: "home",
      params: undefined,
    },
  }) as any;

const createHomeDashboardState = () => {
  const habitPreferences = createDefaultHabitPreferences();

  return {
    coachGuidance: {
      body: "Одоо энэ алхмаас үргэлжлүүлбэл өнөөдрийн зорилгодоо ойртно.",
      eyebrow: "Өдрийн зорилго",
      intensity: "medium" as const,
      role: "guide" as const,
      title: "Өнөөдрийн зорилгод 2 хичээл дутуу байна",
    },
    goalSavingValue: null,
    habitPreferences: {
      ...habitPreferences,
      goal: {
        activeLessonsPerDay: 3,
        activeEffectiveFromDayKey: "2026-03-14",
        pendingLessonsPerDay: 4,
        pendingEffectiveFromDayKey: "2026-03-15",
      },
      reminder: {
        ...habitPreferences.reminder,
        enabled: false,
        localTime: "19:00",
      },
    },
    habitSummary: {
      dayKey: "2026-03-14",
      achievedGoalToday: false,
      completedLessonsToday: 1,
      goalLessonsPerDay: 3,
      longestStreakDays: 6,
      pendingGoalEffectiveFromDayKey: "2026-03-15",
      pendingGoalLessonsPerDay: 4,
      remainingLessonsToday: 2,
      streakDays: 4,
    },
    isGuest: false,
    learningDirectionId: "mn_to_en" as const,
    nextStep: {
      badge: "Next",
      ctaLabel: "Open curriculum",
      lessonId: "lesson-greetings-questions",
      source: "next-unlocked",
      supportingCopy: "Keep your streak moving with the next lesson.",
      titleFallback: "Continue your lesson path",
      titleKey: null,
    },
    onSelectGoal: jest.fn(),
    onSelectReminderTime: jest.fn(),
    onToggleReminder: jest.fn(),
    progressSummary: {
      completedLessons: 1,
      completedUnits: 1,
      totalLessons: 12,
      totalUnits: 4,
      totalXp: 120,
    },
    practiceCategories: [
      {
        id: "mistakes" as const,
        labelKey: "home.practice.categoryMistakes",
        lessonId: "lesson-routine-start",
        objectiveKey: "curriculum.objectives.greetingsHello",
        rationaleKey: "home.practice.reasonMistakes",
        source: "recommendation" as const,
        titleKey: "curriculum.lessons.greetingsHello.title",
        totalScore: 30,
        urgency: "high" as const,
      },
    ],
    recommendations: [
      {
        lessonId: "lesson-routine-start",
        objectiveKey: "curriculum.objectives.greetingsHello",
        rationaleKey: "home.recommendationReasonProgress",
        rationaleTag: "progress",
        titleKey: "curriculum.lessons.greetingsHello.title",
        totalScore: 10,
      },
      {
        lessonId: "lesson-routine-support",
        objectiveKey: "curriculum.objectives.routineSupport",
        rationaleKey: "home.recommendationReasonIntent",
        rationaleTag: "intent",
        titleKey: "curriculum.lessons.routineSupport.title",
        totalScore: 9,
      },
    ],
    reminderPermissionState: "denied",
    reminderSavingField: null,
    selectedGoalValue: 3,
    sessionMeta: "Synced recently",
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
        objectiveKey: "curriculum.objectives.greetingsHello",
        rationaleKey: "home.practice.reasonMistakes",
        titleKey: "curriculum.lessons.greetingsHello.title",
      },
    },
  } satisfies ReturnType<typeof useHomeDashboard>;
};

describe("Phase 17 dense-screen disclosure", () => {
  beforeEach(() => {
    mockedUseHomeDashboard.mockReturnValue(createHomeDashboardState());
  });

  afterEach(() => {
    mockedUseHomeDashboard.mockReset();
  });

  it("keeps secondary detail collapsed until the user asks for it", () => {
    const props = createHomeProps();
    let tree!: renderer.ReactTestRenderer;

    act(() => {
      tree = renderer.create(
        <ThemeProvider>
          <HomeScreen {...props} />
        </ThemeProvider>
      );
    });

    expect(tree.root.findAllByProps({ testID: "home-goal-details" })).toHaveLength(0);
    expect(tree.root.findAllByProps({ testID: "home-reminder-details" })).toHaveLength(0);
    expect(tree.root.findAllByProps({ testID: "home-recommendation-details" })).toHaveLength(0);

    act(() => {
      tree.root.findByProps({ testID: "home-goal-disclosure-toggle" }).props.onPress();
      tree.root.findByProps({ testID: "home-reminder-disclosure-toggle" }).props.onPress();
      tree.root.findByProps({ testID: "home-recommendation-disclosure-toggle" }).props.onPress();
    });

    expect(tree.root.findByProps({ testID: "home-goal-details" })).toBeDefined();
    expect(tree.root.findByProps({ testID: "home-reminder-details" })).toBeDefined();
    expect(tree.root.findByProps({ testID: "home-recommendation-details" })).toBeDefined();

    act(() => {
      tree.unmount();
    });
  });
});
