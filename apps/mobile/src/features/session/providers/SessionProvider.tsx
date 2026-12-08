import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, ReactNode, useContext, useMemo, useReducer } from "react";
import { clearLocalAccountData } from "../../account/services/localAccountData";
import {
  createGuestDeletionResult,
  requestAuthenticatedAccountDeletion,
  type AccountDeletionRequestResult,
} from "../../account/services/accountDeletionRequest";
import { readProgressionLedger, PROGRESSION_LEDGER_STORAGE_KEY } from "../../curriculum/progression/progressionLedger";
import {
  createDefaultHabitPreferences,
  persistHabitPreferences,
  readHabitPreferences,
  toHabitPreferencesSnapshot,
} from "../../habits/storage/habitPreferencesStorage";
import {
  buildSharedPersonalizationState,
  hasSharedPersonalizationHistory,
} from "../../personalization/storage/sharedPersonalizationState";
import { readMistakeLedger } from "../../personalization/storage/mistakeLedgerStorage";
import {
  mergeHabitPreferencesPayloads,
  mergeProgressionLedgers,
  mergeSharedPersonalizationPayloads,
} from "../../sync/merge/mergeResolvers";
import { getSyncAdapter } from "../../sync/adapters/syncAdapter";
import { isSyncTransportEnabled } from "../../sync/config/syncFeatureFlags";
import {
  readAccountSyncState,
  recordGuestMergeFailure,
  recordSuccessfulGuestLink,
} from "../../sync/storage/syncStateStorage";
import { readSpeakingAttemptEvents } from "../../speaking/storage/speakingAttemptStorage";
import {
  AuthSession,
  initialSessionState,
  sessionReducer,
  SessionState,
} from "../state/sessionMachine";
import {
  clearAuthenticatedSession,
  clearPersistedSession,
  generateGuestId,
  persistAuthenticatedSession,
  persistGuestSession,
} from "../storage/sessionStorage";
import { useSessionBootstrap } from "../hooks/useSessionBootstrap";

export type SessionRoute = "loading" | "onboarding" | "auth" | "home";

type SessionContextValue = {
  state: SessionState;
  route: SessionRoute;
  completeOnboarding: () => Promise<void>;
  continueAsGuest: () => Promise<void>;
  deleteAccount: () => Promise<AccountDeletionRequestResult>;
  signIn: (session: AuthSession) => Promise<void>;
  signOut: () => Promise<void>;
  invalidateSession: (errorKey: string) => Promise<void>;
  clearSessionError: () => void;
};

const SessionContext = createContext<SessionContextValue | null>(null);

const resolveSessionRoute = (state: SessionState): SessionRoute => {
  if (state.status === "bootstrapping") {
    return "loading";
  }

  if (state.status === "authenticated") {
    return state.onboardingCompleted ? "home" : "onboarding";
  }

  return state.onboardingCompleted ? "home" : "onboarding";
};

type SessionProviderProps = {
  children: ReactNode;
};

const defaultHabitSnapshotSignature = JSON.stringify(
  toHabitPreferencesSnapshot(createDefaultHabitPreferences())
);

const persistProgressionLedgerSnapshot = async (ledger: Record<string, unknown>): Promise<void> => {
  if (Object.keys(ledger).length === 0) {
    await AsyncStorage.removeItem(PROGRESSION_LEDGER_STORAGE_KEY);
    return;
  }

  await AsyncStorage.setItem(PROGRESSION_LEDGER_STORAGE_KEY, JSON.stringify(ledger));
};

const sortObjectKeys = (value: Record<string, unknown>): Record<string, unknown> => {
  return Object.fromEntries(
    Object.entries(value)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, child]) => {
        if (child && typeof child === "object" && !Array.isArray(child)) {
          return [key, sortObjectKeys(child as Record<string, unknown>)];
        }

        return [key, child];
      })
  );
};

const areObjectsEqual = (
  left: Record<string, unknown>,
  right: Record<string, unknown>
): boolean => {
  return JSON.stringify(sortObjectKeys(left)) === JSON.stringify(sortObjectKeys(right));
};

const createRemoteSafeHabits = (
  habits: Awaited<ReturnType<typeof readHabitPreferences>>
) => {
  return {
    ...habits,
    reminder: {
      ...habits.reminder,
      lastScheduledNotificationId: null,
    },
  };
};

const restoreDeviceLocalHabitFields = (
  sharedHabits: Awaited<ReturnType<typeof readHabitPreferences>>,
  localHabits: Awaited<ReturnType<typeof readHabitPreferences>>
) => {
  return {
    ...sharedHabits,
    reminder: {
      ...sharedHabits.reminder,
      lastScheduledNotificationId: localHabits.reminder.lastScheduledNotificationId,
    },
  };
};

const hasGuestHistory = (
  progression: Awaited<ReturnType<typeof readProgressionLedger>>,
  habits: Awaited<ReturnType<typeof readHabitPreferences>>,
  personalization: ReturnType<typeof buildSharedPersonalizationState>
): boolean => {
  if (Object.keys(progression).length > 0) {
    return true;
  }

  if (JSON.stringify(toHabitPreferencesSnapshot(habits)) !== defaultHabitSnapshotSignature) {
    return true;
  }

  return hasSharedPersonalizationHistory(personalization);
};

const reconcileGuestAccountLink = async (
  authSession: AuthSession,
  guestId: string
): Promise<void> => {
  const mergeStartedAt = new Date().toISOString();

  try {
    const accountState = await readAccountSyncState(authSession.userId);
    const isRetryPending = accountState.mergePending?.guestId === guestId;
    const alreadyLinked = accountState.linkedGuestIds.includes(guestId) && !isRetryPending;

    if (alreadyLinked) {
      await persistProgressionLedgerSnapshot(accountState.progression);
      await persistHabitPreferences(
        toHabitPreferencesSnapshot(accountState.habits),
        undefined,
        accountState.habits.updatedAt
      );
      return;
    }

    const localProgression = await readProgressionLedger();
    const localHabits = await readHabitPreferences();
    const [mistakeLedger, speakingAttempts] = await Promise.all([
      readMistakeLedger(),
      readSpeakingAttemptEvents(),
    ]);
    const localPersonalization = buildSharedPersonalizationState({
      mistakeLedger,
      speakingAttempts,
    });

    if (
      !hasGuestHistory(localProgression, localHabits, localPersonalization) &&
      !isRetryPending
    ) {
      return;
    }

    let mergedProgression = mergeProgressionLedgers(accountState.progression, localProgression);
    let mergedHabits = createRemoteSafeHabits(
      mergeHabitPreferencesPayloads(accountState.habits, createRemoteSafeHabits(localHabits))
    );
    let mergedPersonalization = mergeSharedPersonalizationPayloads(
      accountState.personalization,
      localPersonalization
    );
    let nextRevision = accountState.revision;

    if (isSyncTransportEnabled()) {
      const linkResult = await getSyncAdapter().linkGuestState({
        userId: authSession.userId,
        guestId,
        idempotencyKey: `${authSession.userId}:${guestId}`,
        snapshot: {
          progression: localProgression,
          habits: createRemoteSafeHabits(localHabits),
          personalization: localPersonalization,
        },
      });

      mergedProgression = linkResult.progression;
      mergedHabits = createRemoteSafeHabits(linkResult.habits);
      mergedPersonalization = linkResult.personalization;
      nextRevision = linkResult.revision;

      if (
        Object.keys(accountState.progression).length > 0 &&
        areObjectsEqual(
          linkResult.progression as Record<string, unknown>,
          localProgression as Record<string, unknown>
        )
      ) {
        mergedProgression = mergeProgressionLedgers(
          accountState.progression,
          localProgression
        );
      }

      if (
        hasSharedPersonalizationHistory(accountState.personalization) &&
        areObjectsEqual(
          linkResult.personalization as Record<string, unknown>,
          localPersonalization as Record<string, unknown>
        )
      ) {
        mergedPersonalization = mergeSharedPersonalizationPayloads(
          accountState.personalization,
          localPersonalization
        );
      }
    }

    await persistProgressionLedgerSnapshot(mergedProgression);
    await persistHabitPreferences(
      toHabitPreferencesSnapshot(restoreDeviceLocalHabitFields(mergedHabits, localHabits)),
      undefined,
      mergedHabits.updatedAt
    );
    await recordSuccessfulGuestLink({
      userId: authSession.userId,
      guestId,
      progression: mergedProgression,
      habits: mergedHabits,
      personalization: mergedPersonalization,
      revision: nextRevision,
      startedAt: mergeStartedAt,
    });
  } catch (error) {
    try {
      await recordGuestMergeFailure({
      userId: authSession.userId,
      guestId,
      reason: error instanceof Error ? error.message : "Guest link merge failed",
      startedAt: mergeStartedAt,
    });
    } catch (_syncError) {
      // Best-effort retry metadata should never block auth completion.
    }
  }
};

export function SessionProvider({ children }: SessionProviderProps) {
  const [state, dispatch] = useReducer(sessionReducer, initialSessionState);
  const route = resolveSessionRoute(state);

  useSessionBootstrap(dispatch);

  const value = useMemo<SessionContextValue>(() => {
    const continueAsGuest = async () => {
      const guestId = state.guestId ?? generateGuestId();
      await persistGuestSession(guestId, true);
      dispatch({ type: "COMPLETE_ONBOARDING_AS_GUEST", guestId });
    };

    const completeOnboarding = async () => {
      if (state.status === "authenticated") {
        const nextRecord = await persistAuthenticatedSession(state.authSession, true);
        dispatch({
          type: "COMPLETE_ONBOARDING_AUTHENTICATED",
          authSession: state.authSession,
          guestId: nextRecord.guest.id,
        });
        return;
      }

      await continueAsGuest();
    };

    const signIn = async (authSession: AuthSession) => {
      const nextRecord = await persistAuthenticatedSession(authSession, state.onboardingCompleted);

      if (nextRecord.guest.id) {
        await reconcileGuestAccountLink(authSession, nextRecord.guest.id);
      }

      dispatch({
        type: "SIGN_IN_SUCCEEDED",
        authSession,
        guestId: nextRecord.guest.id,
        onboardingCompleted: nextRecord.guest.onboarding_completed,
      });
    };

    const signOut = async () => {
      const fallbackGuestId = state.guestId ?? generateGuestId();
      const nextRecord = await clearAuthenticatedSession(fallbackGuestId);
      dispatch({
        type: "SIGN_OUT_TO_GUEST",
        guestId: nextRecord.guest.id ?? fallbackGuestId,
        onboardingCompleted: nextRecord.guest.onboarding_completed,
      });
    };

    const deleteAccount = async () => {
      const deletionResult =
        state.status === "authenticated"
          ? await requestAuthenticatedAccountDeletion(state.authSession)
          : createGuestDeletionResult();

      await clearLocalAccountData();
      await clearPersistedSession();
      dispatch({ type: "ACCOUNT_DELETED" });

      return deletionResult;
    };

    const invalidateSession = async (errorKey: string) => {
      const fallbackGuestId = state.guestId ?? generateGuestId();
      const nextRecord = await clearAuthenticatedSession(fallbackGuestId);
      dispatch({
        type: "SESSION_INVALIDATED",
        guestId: nextRecord.guest.id ?? fallbackGuestId,
        errorKey,
      });
    };

    const clearSessionError = () => {
      dispatch({ type: "CLEAR_SESSION_ERROR" });
    };

    return {
      state,
      route,
      completeOnboarding,
      continueAsGuest,
      deleteAccount,
      signIn,
      signOut,
      invalidateSession,
      clearSessionError,
    };
  }, [route, state]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const context = useContext(SessionContext);

  if (!context) {
    throw new Error("useSession must be used within SessionProvider");
  }

  return context;
}
