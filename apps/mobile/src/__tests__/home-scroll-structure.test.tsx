import React from "react";
import { ScrollView } from "react-native";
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
      key: "home-scroll-structure-test-key",
      name: "home",
      params: undefined,
    },
  }) as any;

const createHomeDashboardState = () =>
  {
    const habitPreferences = createDefaultHabitPreferences();

    return {
    coachGuidance: {
      body: "Одоо энэ алхмаас үргэлжлүүлбэл зам дээрээ хэвээр үлдэнэ.",
      eyebrow: "Дараагийн алхам",
      intensity: "medium" as const,
      role: "guide" as const,
      title: "Одоо хийх хамгийн зөв алхам чинь бэлэн байна",
    },
    goalSavingValue: null,
    habitPreferences: {
      ...habitPreferences,
      goal: {
        activeLessonsPerDay: 3,
        activeEffectiveFromDayKey: "2026-03-14",
        pendingLessonsPerDay: null,
        pendingEffectiveFromDayKey: null,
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
      pendingGoalEffectiveFromDayKey: null,
      pendingGoalLessonsPerDay: null,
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
        id: "general_review" as const,
        labelKey: "home.practice.categoryGeneralReview",
        lessonId: "lesson-routine-start",
        objectiveKey: "curriculum.objectives.greetingsHello",
        rationaleKey: "home.practice.reasonGeneralReview",
        source: "progression" as const,
        titleKey: "curriculum.lessons.greetingsHello.title",
        totalScore: 8,
        urgency: "low" as const,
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
    ],
      reminderPermissionState: "undetermined",
      reminderSavingField: null,
      selectedGoalValue: 3,
      sessionMeta: "Synced recently",
      todayPlan: {
        categories: [],
        nextLesson: {
          categoryId: "next_lesson" as const,
          labelKey: "home.practice.categoryNextLesson",
          lessonId: "lesson-greetings-questions",
          objectiveKey: "curriculum.objectives.greetingsQuestions",
          rationaleKey: "home.practice.reasonNextLesson",
          titleKey: "curriculum.lessons.greetingsQuestions.title",
        },
        reviewAction: {
          categoryId: "general_review" as const,
          labelKey: "home.practice.categoryGeneralReview",
          lessonId: "lesson-routine-start",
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

const getDescendantTestIds = (node: renderer.ReactTestInstance) =>
  node
    .findAll((child) => typeof child.props.testID === "string")
    .map((child) => child.props.testID as string);

describe("Phase 11 Home scroll structure", () => {
  beforeEach(() => {
    mockedUseHomeDashboard.mockReturnValue(createHomeDashboardState());
  });

  afterEach(() => {
    mockedUseHomeDashboard.mockReset();
  });

  it("keeps a single vertical scroll owner with the anti-snap-back scroll props", () => {
    const tree = renderHomeScreen();
    const scrollOwners = tree.root.findAll(
      (node) => node.type === ScrollView && node.props.horizontal !== true && node.props.scrollEnabled !== false
    );

    expect(scrollOwners).toHaveLength(1);

    const scrollOwner = tree.root.findByProps({ testID: "home-scroll-view" });

    expect(scrollOwner).toBe(scrollOwners[0]);
    expect(scrollOwner.props.alwaysBounceVertical).toBe(false);
    expect(scrollOwner.props.bounces).toBe(false);
    expect(scrollOwner.props.contentInsetAdjustmentBehavior).toBe("automatic");
    expect(scrollOwner.props.overScrollMode).toBe("never");
    expect(scrollOwner.props.showsVerticalScrollIndicator).toBe(false);
    expect(scrollOwner.props.contentContainerStyle).toBeDefined();

    act(() => {
      tree.unmount();
    });
  });

  it("keeps the hero and section stack in one serial scroll flow", () => {
    const tree = renderHomeScreen();
    expect(tree.root.findByProps({ testID: "home-page-shell" })).toBeDefined();
    expect(tree.root.findByProps({ testID: "home-backdrop" })).toBeDefined();
    const scrollOwner = tree.root.findByProps({ testID: "home-scroll-view" });
    const anchorOrder = getDescendantTestIds(scrollOwner);

    for (const testId of [
      "home-coach-card",
      "home-progress-summary",
      "home-practice-loop-card",
      "home-goal-streak-summary",
      "home-reminder-settings",
      "home-practice-recommendations",
      "home-session-mode",
    ]) {
      expect(scrollOwner.findByProps({ testID: testId })).toBeDefined();
    }

    expect(anchorOrder.indexOf("home-coach-card")).toBeGreaterThanOrEqual(0);
    expect(anchorOrder.indexOf("home-coach-card")).toBeLessThan(
      anchorOrder.indexOf("home-progress-summary")
    );
    expect(anchorOrder.indexOf("home-progress-summary")).toBeLessThan(
      anchorOrder.indexOf("home-practice-loop-card")
    );
    expect(anchorOrder.indexOf("home-practice-loop-card")).toBeLessThan(
      anchorOrder.indexOf("home-goal-streak-summary")
    );
    expect(anchorOrder.indexOf("home-goal-streak-summary")).toBeLessThan(
      anchorOrder.indexOf("home-reminder-settings")
    );
    expect(anchorOrder.indexOf("home-reminder-settings")).toBeLessThan(
      anchorOrder.indexOf("home-practice-recommendations")
    );
    expect(anchorOrder.indexOf("home-practice-recommendations")).toBeLessThan(
      anchorOrder.indexOf("home-session-mode")
    );

    act(() => {
      tree.unmount();
    });
  });
});
