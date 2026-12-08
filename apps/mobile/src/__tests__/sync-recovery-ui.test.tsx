import React from "react";
import renderer, { act } from "react-test-renderer";
import { HomeScreen } from "../features/home/screens/HomeScreen";
import { useHomeDashboard } from "../features/home/hooks/useHomeDashboard";
import { createSyncAdapter } from "../features/sync/adapters/syncAdapter";
import { SyncStatusCard } from "../ui/components/SyncStatusCard";
import { renderWithTheme } from "./renderWithTheme";

jest.mock("../features/home/hooks/useHomeDashboard", () => ({
  useHomeDashboard: jest.fn(),
}));

jest.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string, options?: { defaultValue?: string }) => options?.defaultValue ?? key,
  }),
}));

jest.mock("../ui/motion/useEntranceMotion", () => ({
  useEntranceMotion: () => ({}),
}));

jest.mock("../ui/motion/useProgressAnimation", () => ({
  useProgressAnimation: () => "100%",
}));

const mockedUseHomeDashboard = useHomeDashboard as jest.MockedFunction<typeof useHomeDashboard>;

const createHomeProps = () =>
  ({
    navigation: {
      navigate: jest.fn(),
    },
    route: {
      key: "home-sync-recovery-test",
      name: "home",
      params: undefined,
    },
  }) as any;

describe("RELY-02/RELY-03 sync recovery UI", () => {
  beforeEach(() => {
    mockedUseHomeDashboard.mockReset();
  });

  it("renders the shared sync card action and forwards presses", () => {
    const onPressAction = jest.fn();
    let tree: ReturnType<typeof renderWithTheme>;

    act(() => {
      tree = renderWithTheme(
        <SyncStatusCard
          actionLabel="Дахин оролдох"
          badgeLabel="Анхаарах"
          body="Синк дахин оролдлого хэрэгтэй байна."
          onPressAction={onPressAction}
          testID="sync-card"
          title="Ахицын синк"
          tone="danger"
        />
      );
    });

    act(() => {
      tree!.root.findByProps({ testID: "sync-card-action" }).props.onPress();
    });

    expect(tree!.root.findByProps({ testID: "sync-card-title" }).props.children).toBe(
      "Ахицын синк"
    );
    expect(onPressAction).toHaveBeenCalledTimes(1);
  });

  it("rejects explicit managed sync mode when required managed credentials are absent", () => {
    expect(() => createSyncAdapter({ mode: "managed", managedConfig: {} })).toThrow(
      "Managed sync mode requires EXPO_PUBLIC_SYNC_BASE_URL and EXPO_PUBLIC_SYNC_API_KEY."
    );
  });

  it("shows a retry affordance on Home when sync needs attention", () => {
    const onRetrySync = jest.fn();
    let tree: ReturnType<typeof renderWithTheme>;

    mockedUseHomeDashboard.mockReturnValue({
      coachGuidance: {
        body: "Body",
        eyebrow: "Coach",
        intensity: "medium",
        role: "encourage",
        title: "Title",
      },
      goalSavingValue: null,
      habitPreferences: {
        version: 1,
        updatedAt: "2026-04-08T12:00:00.000Z",
        goal: {
          activeLessonsPerDay: 1,
          activeEffectiveFromDayKey: null,
          pendingLessonsPerDay: null,
          pendingEffectiveFromDayKey: null,
        },
        streak: {
          currentStreak: 0,
          longestStreak: 0,
          lastAchievedDayKey: null,
          lastEvaluatedDayKey: null,
        },
        reminder: {
          enabled: false,
          localTime: "19:00",
          timezone: null,
          lastScheduledNotificationId: null,
        },
      },
      habitSummary: {
        dayKey: "2026-04-08",
        achievedGoalToday: false,
        completedLessonsToday: 0,
        goalLessonsPerDay: 1,
        longestStreakDays: 0,
        pendingGoalEffectiveFromDayKey: null,
        pendingGoalLessonsPerDay: null,
        remainingLessonsToday: 1,
        streakDays: 0,
      },
      isGuest: false,
      learningDirectionId: "mn_to_en",
      nextStep: {
        badge: "Дараагийн алхам",
        ctaLabel: "Эхлэх",
        lessonId: "lesson-greetings-hello",
        source: "next-unlocked",
        supportingCopy: "Supporting copy",
        titleFallback: "Next",
        titleKey: null,
      },
      onRetrySync,
      onSelectGoal: jest.fn(),
      onSelectReminderTime: jest.fn(),
      onToggleReminder: jest.fn(),
      progressSummary: {
        completedLessons: 0,
        completedUnits: 0,
        totalLessons: 1,
        totalUnits: 1,
        totalXp: 0,
      },
      progressReaction: null,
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
      reminderPermissionState: "undetermined",
      reminderSavingField: null,
      selectedGoalValue: 1,
      sessionMeta: "user: learner@example.com",
      syncRetryInFlight: false,
      syncStatus: {
        kind: "attention",
        reason: "replay",
        retryAvailable: true,
        retryInFlight: false,
        pendingRetryCount: 2,
        conflictCount: 0,
        replayPendingCount: 1,
        lastSuccessfulSyncAt: null,
      },
      syncStatusCopy: {
        badgeKey: "syncStatus.attentionBadge",
        badgeFallback: "Анхаарах",
        titleKey: "syncStatus.attentionTitle",
        titleFallback: "Синк дахин оролдлого хэрэгтэй байна",
        bodyKey: "syncStatus.attentionReplayBody",
        bodyFallback: "Оффлайн өөрчлөлтүүдийг дахин шалгах хэрэгтэй байна.",
        metaKey: "syncStatus.replayMeta",
        metaFallback: "{{count}} оффлайн өөрчлөлт хүлээгдэж байна",
        metaParams: { count: 1 },
        actionLabelKey: "syncStatus.retryCta",
        actionLabelFallback: "Дахин оролдох",
      },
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
    });

    act(() => {
      tree = renderWithTheme(<HomeScreen {...createHomeProps()} />);
    });

    act(() => {
      tree!.root.findByProps({ testID: "home-sync-status-action" }).props.onPress();
    });

    expect(tree!.root.findByProps({ testID: "home-sync-status" })).toBeTruthy();
    expect(onRetrySync).toHaveBeenCalledTimes(1);

    act(() => {
      tree!.unmount();
    });
  });

  it("does not render the shared sync card when the learner is still in guest mode", () => {
    let tree: ReturnType<typeof renderWithTheme>;

    mockedUseHomeDashboard.mockReturnValue({
      coachGuidance: {
        body: "Body",
        eyebrow: "Coach",
        intensity: "medium",
        role: "encourage",
        title: "Title",
      },
      goalSavingValue: null,
      habitPreferences: {
        version: 1,
        updatedAt: "2026-04-08T12:00:00.000Z",
        goal: {
          activeLessonsPerDay: 1,
          activeEffectiveFromDayKey: null,
          pendingLessonsPerDay: null,
          pendingEffectiveFromDayKey: null,
        },
        streak: {
          currentStreak: 0,
          longestStreak: 0,
          lastAchievedDayKey: null,
          lastEvaluatedDayKey: null,
        },
        reminder: {
          enabled: false,
          localTime: "19:00",
          timezone: null,
          lastScheduledNotificationId: null,
        },
      },
      habitSummary: {
        dayKey: "2026-04-08",
        achievedGoalToday: false,
        completedLessonsToday: 0,
        goalLessonsPerDay: 1,
        longestStreakDays: 0,
        pendingGoalEffectiveFromDayKey: null,
        pendingGoalLessonsPerDay: null,
        remainingLessonsToday: 1,
        streakDays: 0,
      },
      isGuest: true,
      learningDirectionId: "mn_to_en",
      nextStep: {
        badge: "Дараагийн алхам",
        ctaLabel: "Эхлэх",
        lessonId: "lesson-greetings-hello",
        source: "next-unlocked",
        supportingCopy: "Supporting copy",
        titleFallback: "Next",
        titleKey: null,
      },
      onRetrySync: jest.fn(),
      onSelectGoal: jest.fn(),
      onSelectReminderTime: jest.fn(),
      onToggleReminder: jest.fn(),
      progressSummary: {
        completedLessons: 0,
        completedUnits: 0,
        totalLessons: 1,
        totalUnits: 1,
        totalXp: 0,
      },
      progressReaction: null,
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
      reminderPermissionState: "undetermined",
      reminderSavingField: null,
      selectedGoalValue: 1,
      sessionMeta: "guest_id: demo-guest",
      syncRetryInFlight: false,
      syncStatus: null,
      syncStatusCopy: null,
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
    });

    act(() => {
      tree = renderWithTheme(<HomeScreen {...createHomeProps()} />);
    });

    expect(() => tree!.root.findByProps({ testID: "home-sync-status" })).toThrow();

    act(() => {
      tree!.unmount();
    });
  });
});
