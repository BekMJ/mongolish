import { useCallback, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";
import { AppState, AppStateStatus } from "react-native";
import { getPlayableCourseForDirection } from "../../curriculum/content/courseRegistry";
import { readProgressionLedger, ProgressionLedger } from "../../curriculum/progression/progressionLedger";
import { selectProgressSummary } from "../../curriculum/progression/progressSummarySelectors";
import { readPersistedLearningDirection } from "../../curriculum/state/learningDirectionStore";
import type { LearningDirectionId } from "../../curriculum/types/learningDirection";
import { queueNextDayGoalUpdate, toLocalDayKey } from "../../habits/engine/goalStreakEngine";
import {
  reconcileReminderLifecycle,
  updateReminderSettings,
} from "../../habits/notifications/reminderLifecycle";
import { ReminderPermissionState } from "../../habits/notifications/reminderScheduler";
import {
  createDefaultHabitSummary,
  selectHabitSummary,
} from "../../habits/selectors/habitSelectors";
import {
  createDefaultHabitPreferences,
  persistHabitPreferences,
  readHabitPreferences,
} from "../../habits/storage/habitPreferencesStorage";
import { appendOfflineOperation } from "../../offline/ops/offlineOperationLogStorage";
import { readPersistedOnboardingIntent } from "../../onboarding/state/onboardingIntentStore";
import { readPersistedOnboardingPlacement } from "../../onboarding/state/onboardingPlacementStore";
import { OnboardingPlacementPayload } from "../../onboarding/types/onboardingPlacement";
import { selectPracticeRecommendations, PracticeRecommendation } from "../../personalization/selectors/recommendationSelectors";
import { buildRecommendationSignals } from "../../personalization/signals/recommendationSignals";
import {
  PracticeCategory,
  selectPracticeCategories,
  selectTodayLearningPlan,
  TodayLearningPlan,
} from "../../practice/selectors/practicePlanSelectors";
import { readMistakeLedger } from "../../personalization/storage/mistakeLedgerStorage";
import {
  buildSharedPersonalizationState,
  buildUnsyncedSharedPersonalizationState,
} from "../../personalization/storage/sharedPersonalizationState";
import { useSession } from "../../session/providers/SessionProvider";
import { readSpeakingAttemptEvents } from "../../speaking/storage/speakingAttemptStorage";
import { isSyncTransportEnabled } from "../../sync/config/syncFeatureFlags";
import { readLatestSyncHealthDiagnostic } from "../../sync/diagnostics/syncHealthDiagnostics";
import { triggerAuthenticatedSync } from "../../sync/orchestration/syncOrchestrator";
import { mergeSharedPersonalizationPayloads } from "../../sync/merge/mergeResolvers";
import {
  resolveSyncStatusCopy,
  selectSyncStatusViewModel,
  type SyncStatusCopy,
  type SyncStatusViewModel,
} from "../../sync/selectors/syncStatusViewModel";
import { readAccountSyncState } from "../../sync/storage/syncStateStorage";
import { selectHomeCoachGuidance } from "../selectors/homeCoachSelectors";
import { selectHomeNextStep } from "../selectors/homeNextStepSelectors";
import { HomeProgressReaction, selectHomeProgressReaction } from "../selectors/homeReactionSelectors";
import { HomeRewardSummary, selectHomeRewardSummary } from "../selectors/homeRewardSelectors";

type DashboardSnapshot = {
  habitPreferences: ReturnType<typeof createDefaultHabitPreferences>;
  habitSummary: ReturnType<typeof createDefaultHabitSummary>;
  learningDirectionId: LearningDirectionId;
  placement: OnboardingPlacementPayload | null;
  progressSummary: ReturnType<typeof selectProgressSummary>;
  progressionLedger: ProgressionLedger;
  practiceCategories: PracticeCategory[];
  recommendations: PracticeRecommendation[];
  syncStatus: SyncStatusViewModel | null;
  todayPlan: TodayLearningPlan;
};

const createEmptyDashboardSnapshot = (): DashboardSnapshot => ({
  habitPreferences: createDefaultHabitPreferences(),
  habitSummary: createDefaultHabitSummary(),
  learningDirectionId: "mn_to_en",
  placement: null,
  progressSummary: selectProgressSummary(getPlayableCourseForDirection("mn_to_en"), {}),
  progressionLedger: {},
  practiceCategories: selectPracticeCategories({
    course: getPlayableCourseForDirection("mn_to_en"),
    progressionLedger: {},
    recommendations: [],
  }),
  recommendations: [],
  syncStatus: null,
  todayPlan: selectTodayLearningPlan({
    course: getPlayableCourseForDirection("mn_to_en"),
    progressionLedger: {},
    recommendations: [],
  }),
});

export type HomeDashboardState = {
  coachGuidance: ReturnType<typeof selectHomeCoachGuidance>;
  goalSavingValue: number | null;
  habitPreferences: ReturnType<typeof createDefaultHabitPreferences>;
  habitSummary: ReturnType<typeof createDefaultHabitSummary>;
  isGuest: boolean;
  learningDirectionId: LearningDirectionId;
  nextStep: ReturnType<typeof selectHomeNextStep>;
  onSelectGoal: (goalLessonsPerDay: number) => void;
  onSelectReminderTime: (localTime: string) => void;
  onToggleReminder: () => void;
  progressSummary: ReturnType<typeof selectProgressSummary>;
  progressReaction?: HomeProgressReaction | null;
  practiceCategories: PracticeCategory[];
  rewardSummary?: HomeRewardSummary;
  recommendations: PracticeRecommendation[];
  reminderPermissionState: ReminderPermissionState;
  reminderSavingField: "enabled" | "time" | null;
  selectedGoalValue: number;
  sessionMeta: string;
  syncStatus?: SyncStatusViewModel | null;
  syncStatusCopy?: SyncStatusCopy | null;
  syncRetryInFlight?: boolean;
  todayPlan: TodayLearningPlan;
  onRetrySync?: () => void;
};

export function useHomeDashboard(): HomeDashboardState {
  const { state } = useSession();
  const isGuest = state.status === "guest";
  const [progressionLedger, setProgressionLedger] = useState<ProgressionLedger>({});
  const [progressSummary, setProgressSummary] = useState(() =>
    selectProgressSummary(getPlayableCourseForDirection("mn_to_en"), {})
  );
  const [habitSummary, setHabitSummary] = useState(() => createDefaultHabitSummary());
  const [habitPreferences, setHabitPreferences] = useState(() =>
    createDefaultHabitPreferences()
  );
  const [placement, setPlacement] = useState<OnboardingPlacementPayload | null>(null);
  const [learningDirectionId, setLearningDirectionId] = useState<LearningDirectionId>("mn_to_en");
  const [recommendations, setRecommendations] = useState<PracticeRecommendation[]>([]);
  const [practiceCategories, setPracticeCategories] = useState<PracticeCategory[]>(() =>
    createEmptyDashboardSnapshot().practiceCategories
  );
  const [todayPlan, setTodayPlan] = useState<TodayLearningPlan>(() =>
    createEmptyDashboardSnapshot().todayPlan
  );
  const [syncStatus, setSyncStatus] = useState<SyncStatusViewModel | null>(null);
  const [goalSavingValue, setGoalSavingValue] = useState<number | null>(null);
  const [reminderSavingField, setReminderSavingField] = useState<"enabled" | "time" | null>(null);
  const [syncRetryInFlight, setSyncRetryInFlight] = useState(false);
  const [reminderPermissionState, setReminderPermissionState] =
    useState<ReminderPermissionState>("undetermined");

  const sessionMeta =
    state.status === "authenticated"
      ? `user: ${state.authSession.email}`
      : `guest_id: ${state.guestId ?? "pending"}`;
  const nextStep = selectHomeNextStep({
    course: getPlayableCourseForDirection(learningDirectionId),
    isGuest,
    learningDirectionId,
    placementStage: placement?.recommended_stage,
    progressionLedger,
    recommendations,
  });
  const rewardSummary = selectHomeRewardSummary({
    habitSummary,
    progressionLedger,
    progressSummary,
  });

  const applyDashboardSnapshot = useCallback((snapshot: DashboardSnapshot) => {
    setProgressionLedger(snapshot.progressionLedger);
    setProgressSummary(snapshot.progressSummary);
    setHabitSummary(snapshot.habitSummary);
    setHabitPreferences(snapshot.habitPreferences);
    setLearningDirectionId(snapshot.learningDirectionId);
    setPlacement(snapshot.placement);
    setRecommendations(snapshot.recommendations);
    setPracticeCategories(snapshot.practiceCategories);
    setTodayPlan(snapshot.todayPlan);
    setSyncStatus(snapshot.syncStatus);
  }, []);

  const triggerHabitSync = useCallback(() => {
    if (state.status !== "authenticated") {
      return;
    }

    void triggerAuthenticatedSync({
      userId: state.authSession.userId,
      trigger: "habit-preferences",
    }).catch(() => undefined);
  }, [state]);

  const readDashboardState = useCallback(
    async (retryInFlight = false): Promise<DashboardSnapshot> => {
      const [
        ledger,
        storedHabitPreferences,
        onboardingIntent,
        onboardingPlacement,
        speakingAttempts,
        mistakeLedger,
        selectedLearningDirection,
        accountSyncState,
      ] = await Promise.all([
        readProgressionLedger(),
        readHabitPreferences(),
        readPersistedOnboardingIntent(),
        readPersistedOnboardingPlacement(),
        readSpeakingAttemptEvents(),
        readMistakeLedger(),
        readPersistedLearningDirection(),
        state.status === "authenticated"
          ? readAccountSyncState(state.authSession.userId)
          : Promise.resolve(null),
      ]);
      const activeCourse = getPlayableCourseForDirection(selectedLearningDirection);
      const syncDiagnostic =
        state.status === "authenticated"
          ? readLatestSyncHealthDiagnostic(state.authSession.userId)
          : null;

      const habitSelection = selectHabitSummary({
        ledger,
        preferences: storedHabitPreferences,
      });

      const nextHabitPreferences = habitSelection.shouldPersist
        ? await persistHabitPreferences(habitSelection.nextPreferences)
        : storedHabitPreferences;

      const localPersonalization = buildSharedPersonalizationState({
        mistakeLedger,
        speakingAttempts,
        learningDirectionId: selectedLearningDirection,
      });
      const recommendationPersonalization =
        state.status === "authenticated" && accountSyncState
          ? mergeSharedPersonalizationPayloads(
              accountSyncState.personalization,
              buildUnsyncedSharedPersonalizationState(
                localPersonalization,
                accountSyncState.personalization
              )
            )
          : localPersonalization;
      const recommendationSignals = buildRecommendationSignals({
        course: activeCourse,
        progressionLedger: ledger,
        onboardingIntent,
        personalizationState: recommendationPersonalization,
      });
      const recommendations = selectPracticeRecommendations({
        course: activeCourse,
        progressionLedger: ledger,
        signals: recommendationSignals,
        limit: 3,
      });
      const practiceCategories = selectPracticeCategories({
        course: activeCourse,
        progressionLedger: ledger,
        recommendations,
        signals: recommendationSignals,
      });

      return {
        progressionLedger: ledger,
        progressSummary: selectProgressSummary(activeCourse, ledger),
        habitSummary: habitSelection.summary,
        habitPreferences: nextHabitPreferences,
        learningDirectionId: selectedLearningDirection,
        placement: onboardingPlacement,
        recommendations,
        practiceCategories,
        todayPlan: selectTodayLearningPlan({
          course: activeCourse,
          progressionLedger: ledger,
          recommendations,
          signals: recommendationSignals,
        }),
        syncStatus:
          state.status === "authenticated"
            ? selectSyncStatusViewModel({
                accountState: accountSyncState,
                diagnostic: syncDiagnostic,
                retryInFlight,
                transportEnabled: isSyncTransportEnabled(),
              })
            : null,
      };
    },
    [state]
  );

  const onRetrySync = useCallback(() => {
    if (state.status !== "authenticated" || syncRetryInFlight) {
      return;
    }

    const runRetry = async () => {
      setSyncRetryInFlight(true);

      try {
        await triggerAuthenticatedSync({
          userId: state.authSession.userId,
          trigger: "manual-retry",
        });
        applyDashboardSnapshot(await readDashboardState(false));
      } catch (_error) {
        applyDashboardSnapshot(await readDashboardState(false));
      } finally {
        setSyncRetryInFlight(false);
      }
    };

    void runRetry();
  }, [applyDashboardSnapshot, readDashboardState, state, syncRetryInFlight]);

  const onSelectGoal = useCallback(
    (goalLessonsPerDay: number) => {
      const queueGoalUpdate = async () => {
        setGoalSavingValue(goalLessonsPerDay);

        try {
          const storedHabitPreferences = await readHabitPreferences();
          const timeZone =
            storedHabitPreferences.reminder.timezone ??
            Intl.DateTimeFormat().resolvedOptions().timeZone ??
            "UTC";
          const todayDayKey =
            toLocalDayKey(new Date(), timeZone) || new Date().toISOString().slice(0, 10);
          const nextGoal = queueNextDayGoalUpdate(
            storedHabitPreferences.goal,
            goalLessonsPerDay,
            todayDayKey
          );

          const nextPreferences = await persistHabitPreferences({
            ...storedHabitPreferences,
            goal: nextGoal,
          });
          await appendOfflineOperation(
            {
              opId: `offline-op:habit-preferences:${nextPreferences.updatedAt}`,
              userId: null,
              type: "habit_preferences",
              payload: {
                preferences: nextPreferences,
              },
            },
            undefined,
            nextPreferences.updatedAt
          );

          applyDashboardSnapshot(await readDashboardState());
          triggerHabitSync();
        } catch (_error) {
          // Goal persistence errors are non-blocking for the Home dashboard.
        } finally {
          setGoalSavingValue(null);
        }
      };

      void queueGoalUpdate();
    },
    [applyDashboardSnapshot, readDashboardState, triggerHabitSync]
  );

  const onToggleReminder = useCallback(() => {
    const updateReminder = async () => {
      setReminderSavingField("enabled");

      try {
        const lifecycleResult = await updateReminderSettings({
          enabled: !habitPreferences.reminder.enabled,
        });
        applyDashboardSnapshot(await readDashboardState());
        setReminderPermissionState(lifecycleResult.permissionState);
        triggerHabitSync();
      } catch (_error) {
        // Reminder preference writes are non-blocking for goal, streak, and progress loops.
      } finally {
        setReminderSavingField(null);
      }
    };

    void updateReminder();
  }, [applyDashboardSnapshot, habitPreferences.reminder.enabled, readDashboardState, triggerHabitSync]);

  const onSelectReminderTime = useCallback(
    (localTime: string) => {
      const updateReminder = async () => {
        setReminderSavingField("time");

        try {
          const lifecycleResult = await updateReminderSettings({
            localTime,
          });
          applyDashboardSnapshot(await readDashboardState());
          setReminderPermissionState(lifecycleResult.permissionState);
          triggerHabitSync();
        } catch (_error) {
          // Reminder preference writes are non-blocking for goal, streak, and progress loops.
        } finally {
          setReminderSavingField(null);
        }
      };

      void updateReminder();
    },
    [applyDashboardSnapshot, readDashboardState, triggerHabitSync]
  );

  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      const syncDashboard = async () => {
        try {
          const reminderLifecycle = await reconcileReminderLifecycle();
          const dashboardSnapshot = await readDashboardState(syncRetryInFlight);

          if (isActive) {
            applyDashboardSnapshot(dashboardSnapshot);
            setReminderPermissionState(reminderLifecycle.permissionState);
          }

          if (state.status === "authenticated") {
            void triggerAuthenticatedSync({
              userId: state.authSession.userId,
              trigger: "foreground",
            })
              .then(async (result) => {
                if (!isActive || result.status !== "synced") {
                  return;
                }

                const syncedDashboard = await readDashboardState(syncRetryInFlight);

                if (isActive) {
                  applyDashboardSnapshot(syncedDashboard);
                }
              })
              .catch(() => undefined);
          }
        } catch (_error) {
          if (isActive) {
            applyDashboardSnapshot(createEmptyDashboardSnapshot());
            setReminderPermissionState("undetermined");
          }
        }
      };

      void syncDashboard();

      const appStateSubscription = AppState.addEventListener(
        "change",
        (nextState: AppStateStatus) => {
          if (nextState === "active") {
            void syncDashboard();
          }
        }
      );

      return () => {
        isActive = false;
        appStateSubscription?.remove?.();
      };
    }, [applyDashboardSnapshot, readDashboardState, state, syncRetryInFlight])
  );

  const syncStatusCopy = syncStatus ? resolveSyncStatusCopy(syncStatus) : null;

  return {
    coachGuidance: selectHomeCoachGuidance({
      habitSummary,
      isGuest,
      nextStep,
    }),
    goalSavingValue,
    habitPreferences,
    habitSummary,
    isGuest,
    learningDirectionId,
    nextStep,
    onSelectGoal,
    onSelectReminderTime,
    onToggleReminder,
    progressSummary,
    progressReaction: selectHomeProgressReaction({
      habitSummary,
    }),
    practiceCategories,
    rewardSummary,
    recommendations,
    reminderPermissionState,
    reminderSavingField,
    selectedGoalValue:
      habitPreferences.goal.pendingLessonsPerDay ?? habitSummary.goalLessonsPerDay,
    sessionMeta,
    syncStatus,
    syncStatusCopy,
    syncRetryInFlight,
    todayPlan,
    onRetrySync,
  };
}
