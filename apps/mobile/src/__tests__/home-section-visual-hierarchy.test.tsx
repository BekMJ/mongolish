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
      key: "home-visual-hierarchy-test-key",
      name: "home",
      params: undefined,
    },
  }) as any;

const createHomeDashboardState = () => {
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
        lessonId: "lesson-greetings-hello",
        objectiveKey: "curriculum.objectives.greetingsHello",
        rationaleKey: "home.practice.reasonNextLesson",
        titleKey: "curriculum.lessons.greetingsHello.title",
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

const expectSectionAnchors = (node: renderer.ReactTestInstance, testIds: string[]) => {
  for (const testID of testIds) {
    expect(node.findByProps({ testID })).toBeDefined();
  }
};

const getDescendantTestIds = (node: renderer.ReactTestInstance) =>
  node
    .findAll((child) => typeof child.props.testID === "string")
    .map((child) => child.props.testID as string);

describe("Phase 12 Home section visual hierarchy", () => {
  beforeEach(() => {
    mockedUseHomeDashboard.mockReturnValue(createHomeDashboardState());
  });

  afterEach(() => {
    mockedUseHomeDashboard.mockReset();
  });

  it("gives each stacked dashboard module explicit hierarchy anchors", () => {
    const tree = renderHomeScreen();

    expectSectionAnchors(tree.root.findByProps({ testID: "home-goal-streak-summary" }), [
      "home-goal-streak-title",
      "home-goal-summary",
      "home-goal-progress",
      "home-streak-value",
      "home-goal-status",
      "home-goal-disclosure-toggle",
    ]);
    expectSectionAnchors(tree.root.findByProps({ testID: "home-reminder-settings" }), [
      "home-reminder-title",
      "home-reminder-summary",
      "home-reminder-toggle",
      "home-reminder-disclosure-toggle",
    ]);
    expectSectionAnchors(tree.root.findByProps({ testID: "home-practice-recommendations" }), [
      "home-recommendation-title",
      "home-recommendation-item-0",
      "home-recommendation-lesson-0",
      "home-recommendation-reason-0",
    ]);

    act(() => {
      tree.unmount();
    });
  });

  it("keeps account and session meta separated below the primary modules", () => {
    const tree = renderHomeScreen();
    const stack = tree.root.findByProps({ testID: "home-section-stack" });
    const goalSection = stack.findByProps({ testID: "home-goal-streak-summary" });
    const reminderSection = stack.findByProps({ testID: "home-reminder-settings" });
    const recommendationSection = stack.findByProps({ testID: "home-practice-recommendations" });
    const accountBar = stack.findByProps({ testID: "home-account-bar" });
    const anchorOrder = getDescendantTestIds(stack);

    expectSectionAnchors(accountBar, ["home-session-mode", "home-session-meta"]);

    expect(goalSection.findAllByProps({ testID: "home-session-mode" })).toHaveLength(0);
    expect(goalSection.findAllByProps({ testID: "home-session-meta" })).toHaveLength(0);
    expect(reminderSection.findAllByProps({ testID: "home-session-mode" })).toHaveLength(0);
    expect(reminderSection.findAllByProps({ testID: "home-session-meta" })).toHaveLength(0);
    expect(recommendationSection.findAllByProps({ testID: "home-session-mode" })).toHaveLength(0);
    expect(recommendationSection.findAllByProps({ testID: "home-session-meta" })).toHaveLength(0);

    expect(anchorOrder.indexOf("home-goal-streak-summary")).toBeGreaterThanOrEqual(0);
    expect(anchorOrder.indexOf("home-goal-streak-summary")).toBeLessThan(anchorOrder.indexOf("home-reminder-settings"));
    expect(anchorOrder.indexOf("home-reminder-settings")).toBeLessThan(
      anchorOrder.indexOf("home-practice-recommendations")
    );
    expect(anchorOrder.indexOf("home-practice-recommendations")).toBeLessThan(anchorOrder.indexOf("home-account-bar"));

    act(() => {
      tree.unmount();
    });
  });
});
