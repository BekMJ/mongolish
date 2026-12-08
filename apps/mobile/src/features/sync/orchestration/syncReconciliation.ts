import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  PROGRESSION_LEDGER_STORAGE_KEY,
  readProgressionLedger,
  type ProgressionLedger,
  type ProgressionLedgerStorage,
} from "../../curriculum/progression/progressionLedger";
import {
  persistHabitPreferences,
  readHabitPreferences,
  toHabitPreferencesSnapshot,
  type HabitPreferencesPayload,
  type HabitPreferencesStorage,
} from "../../habits/storage/habitPreferencesStorage";
import {
  buildSharedPersonalizationState,
  createEmptySharedPersonalizationState,
  type SharedPersonalizationState,
} from "../../personalization/storage/sharedPersonalizationState";
import {
  clearMistakeLedger,
  readMistakeLedger,
  type MistakeLedgerStorage,
} from "../../personalization/storage/mistakeLedgerStorage";
import {
  clearSpeakingAttemptEvents,
  readSpeakingAttemptEvents,
  type SpeakingAttemptStorage,
} from "../../speaking/storage/speakingAttemptStorage";
import {
  createEmptySyncSnapshot,
  getSyncAdapter,
  SyncAdapterError,
  type SyncAdapter,
  type SyncRevision,
  type SyncStateSnapshot,
} from "../adapters/syncAdapter";
import {
  readAccountSyncState,
  recordPendingSync,
  recordSuccessfulSync,
  type SyncStateStorage,
} from "../storage/syncStateStorage";
import {
  mergeHabitPreferencesPayloads,
  mergeProgressionLedgers,
  mergeSharedPersonalizationPayloads,
} from "../merge/mergeResolvers";

export type SyncReconciliationTrigger =
  | "bootstrap"
  | "foreground"
  | "habit-preferences"
  | "lesson-progress"
  | "manual-retry";

export type SyncReconciliationResult = {
  status: "synced" | "pending";
  revision: SyncRevision;
  attempts: number;
  didPull: boolean;
  didPush: boolean;
  conflictRetries: number;
};

type RunSyncReconciliationInput = {
  userId: string;
  trigger: SyncReconciliationTrigger;
  adapter?: SyncAdapter;
  syncStateStorage?: SyncStateStorage;
  progressionStorage?: ProgressionLedgerStorage;
  habitStorage?: HabitPreferencesStorage;
  mistakeLedgerStorage?: MistakeLedgerStorage;
  speakingAttemptStorage?: SpeakingAttemptStorage;
  maxConflictRetries?: number;
  now?: () => string;
};

const MAX_CONFLICT_RETRIES = 2;

const createRemoteSafeHabits = (
  habits: HabitPreferencesPayload
): HabitPreferencesPayload => {
  return {
    ...habits,
    reminder: {
      ...habits.reminder,
      lastScheduledNotificationId: null,
    },
  };
};

const restoreDeviceLocalHabitFields = (
  sharedHabits: HabitPreferencesPayload,
  localHabits: HabitPreferencesPayload
): HabitPreferencesPayload => {
  return {
    ...sharedHabits,
    reminder: {
      ...sharedHabits.reminder,
      lastScheduledNotificationId: localHabits.reminder.lastScheduledNotificationId,
    },
  };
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

const areProgressionLedgersEqual = (
  left: ProgressionLedger,
  right: ProgressionLedger
): boolean => {
  return (
    JSON.stringify(sortObjectKeys(left as Record<string, unknown>)) ===
    JSON.stringify(sortObjectKeys(right as Record<string, unknown>))
  );
};

const areHabitPayloadsEqual = (
  left: HabitPreferencesPayload,
  right: HabitPreferencesPayload
): boolean => {
  return (
    JSON.stringify(sortObjectKeys(left as Record<string, unknown>)) ===
    JSON.stringify(sortObjectKeys(right as Record<string, unknown>))
  );
};

const areSharedPersonalizationStatesEqual = (
  left: SharedPersonalizationState,
  right: SharedPersonalizationState
): boolean => {
  return (
    JSON.stringify(sortObjectKeys(left as Record<string, unknown>)) ===
    JSON.stringify(sortObjectKeys(right as Record<string, unknown>))
  );
};

const buildUnsyncedLocalProgression = (
  localProgression: ProgressionLedger,
  confirmedProgression: ProgressionLedger
): ProgressionLedger => {
  return Object.fromEntries(
    Object.entries(localProgression).flatMap(([lessonId, localRecord]) => {
      if (!localRecord) {
        return [];
      }

      const confirmedRecord = confirmedProgression[lessonId];
      const attemptsDelta = Math.max(
        (localRecord.attempts ?? 0) - (confirmedRecord?.attempts ?? 0),
        0
      );
      const bestAccuracyDelta =
        (localRecord.bestAccuracy ?? 0) > (confirmedRecord?.bestAccuracy ?? 0)
          ? localRecord.bestAccuracy
          : 0;
      const passedDelta = localRecord.passed === true && confirmedRecord?.passed !== true;
      const hasDelta = attemptsDelta > 0 || bestAccuracyDelta > 0 || passedDelta;

      if (!hasDelta) {
        return [];
      }

      return [
        [
          lessonId,
          {
            attempts: attemptsDelta,
            bestAccuracy: bestAccuracyDelta,
            passed: passedDelta,
            completedAt: localRecord.completedAt,
          },
        ] as const,
      ];
    })
  );
};

const buildDesiredSharedProgression = (
  localProgression: ProgressionLedger,
  currentSyncState: Awaited<ReturnType<typeof readAccountSyncState>>
): ProgressionLedger => {
  return mergeProgressionLedgers(
    currentSyncState.progression,
    buildUnsyncedLocalProgression(localProgression, currentSyncState.progression)
  );
};

const resolveLocalProgressionForMerge = (
  localProgression: ProgressionLedger,
  currentSyncState: Awaited<ReturnType<typeof readAccountSyncState>>,
  remoteProgression: ProgressionLedger
): ProgressionLedger => {
  const desiredSharedProgression = buildDesiredSharedProgression(
    localProgression,
    currentSyncState
  );

  return buildUnsyncedLocalProgression(desiredSharedProgression, remoteProgression);
};

const buildDesiredSharedHabits = (
  localHabits: HabitPreferencesPayload,
  currentSyncState: Awaited<ReturnType<typeof readAccountSyncState>>
): HabitPreferencesPayload => {
  return mergeHabitPreferencesPayloads(
    currentSyncState.habits,
    createRemoteSafeHabits(localHabits)
  );
};

const resolveLocalHabitsForMerge = (
  localHabits: HabitPreferencesPayload,
  currentSyncState: Awaited<ReturnType<typeof readAccountSyncState>>,
  remoteHabits: HabitPreferencesPayload
): HabitPreferencesPayload => {
  const desiredSharedHabits = buildDesiredSharedHabits(localHabits, currentSyncState);

  if (areHabitPayloadsEqual(desiredSharedHabits, remoteHabits)) {
    return createEmptySyncSnapshot().habits;
  }

  return desiredSharedHabits;
};

const buildDesiredSharedPersonalization = (
  localPersonalization: SharedPersonalizationState,
  currentSyncState: Awaited<ReturnType<typeof readAccountSyncState>>
): SharedPersonalizationState => {
  return mergeSharedPersonalizationPayloads(
    currentSyncState.personalization,
    localPersonalization
  );
};

const resolveLocalPersonalizationForMerge = (
  localPersonalization: SharedPersonalizationState,
  remotePersonalization: SharedPersonalizationState
): SharedPersonalizationState => {
  if (
    areSharedPersonalizationStatesEqual(
      mergeSharedPersonalizationPayloads(remotePersonalization, localPersonalization),
      remotePersonalization
    )
  ) {
    return createEmptySharedPersonalizationState();
  }

  return localPersonalization;
};

const persistProgressionLedgerSnapshot = async (
  ledger: ProgressionLedger,
  storage?: ProgressionLedgerStorage
): Promise<void> => {
  const targetStorage = storage ?? AsyncStorage;

  if (Object.keys(ledger).length === 0) {
    await targetStorage.removeItem(PROGRESSION_LEDGER_STORAGE_KEY);
    return;
  }

  await targetStorage.setItem(PROGRESSION_LEDGER_STORAGE_KEY, JSON.stringify(ledger));
};

const readLocalSnapshot = async (
  progressionStorage?: ProgressionLedgerStorage,
  habitStorage?: HabitPreferencesStorage,
  mistakeLedgerStorage?: MistakeLedgerStorage,
  speakingAttemptStorage?: SpeakingAttemptStorage
): Promise<SyncStateSnapshot> => {
  const [progression, habits, mistakeLedger, speakingAttempts] = await Promise.all([
    readProgressionLedger(progressionStorage),
    readHabitPreferences(habitStorage),
    readMistakeLedger(mistakeLedgerStorage),
    readSpeakingAttemptEvents(speakingAttemptStorage),
  ]);

  return {
    progression,
    habits,
    personalization: buildSharedPersonalizationState({
      mistakeLedger,
      speakingAttempts,
    }),
  };
};

const persistLocalSnapshot = async (
  snapshot: SyncStateSnapshot,
  progressionStorage?: ProgressionLedgerStorage,
  habitStorage?: HabitPreferencesStorage
): Promise<void> => {
  await persistProgressionLedgerSnapshot(snapshot.progression, progressionStorage);
  await persistHabitPreferences(
    toHabitPreferencesSnapshot(snapshot.habits),
    habitStorage,
    snapshot.habits.updatedAt
  );
};

const clearConfirmedLocalPersonalization = async (
  mistakeLedgerStorage?: MistakeLedgerStorage,
  speakingAttemptStorage?: SpeakingAttemptStorage
): Promise<void> => {
  await Promise.all([
    clearMistakeLedger(mistakeLedgerStorage),
    clearSpeakingAttemptEvents(speakingAttemptStorage),
  ]);
};

const shouldPushMergedSnapshot = (
  remoteSnapshot: SyncStateSnapshot,
  mergedSharedSnapshot: SyncStateSnapshot
): boolean => {
  if (
    !areProgressionLedgersEqual(remoteSnapshot.progression, mergedSharedSnapshot.progression)
  ) {
    return true;
  }

  if (!areHabitPayloadsEqual(remoteSnapshot.habits, mergedSharedSnapshot.habits)) {
    return true;
  }

  return !areSharedPersonalizationStatesEqual(
    remoteSnapshot.personalization,
    mergedSharedSnapshot.personalization
  );
};

export async function runSyncReconciliation(
  input: RunSyncReconciliationInput
): Promise<SyncReconciliationResult> {
  const adapter = input.adapter ?? getSyncAdapter();
  const syncStateStorage = input.syncStateStorage;
  const progressionStorage = input.progressionStorage;
  const habitStorage = input.habitStorage;
  const maxConflictRetries = input.maxConflictRetries ?? MAX_CONFLICT_RETRIES;
  const now = input.now ?? (() => new Date().toISOString());
  const startedAt = now();
  const currentSyncState = await readAccountSyncState(input.userId, syncStateStorage);
  const initialLocalSnapshot = await readLocalSnapshot(
    progressionStorage,
    habitStorage,
    input.mistakeLedgerStorage,
    input.speakingAttemptStorage
  );
  let localSnapshot = initialLocalSnapshot;
  let knownRevision = currentSyncState.revision;
  let attempts = 0;
  let conflictRetries = 0;

  for (let attempt = 0; attempt <= maxConflictRetries; attempt += 1) {
    attempts += 1;

    let pulledRemoteState: SyncStateSnapshot & { revision: SyncRevision };

    try {
      const pullResult = await adapter.pullState({
        userId: input.userId,
        knownRevision,
      });
      pulledRemoteState = {
        revision: pullResult.revision,
        progression: pullResult.progression,
        habits: createRemoteSafeHabits(pullResult.habits),
        personalization: pullResult.personalization,
      };
    } catch (error) {
      const queuedAt = now();
      const sharedSnapshot = {
        progression: localSnapshot.progression,
        habits: createRemoteSafeHabits(localSnapshot.habits),
        personalization: localSnapshot.personalization,
      };

      await recordPendingSync(
        {
          userId: input.userId,
          revision: knownRevision,
          progression: sharedSnapshot.progression,
          habits: sharedSnapshot.habits,
          personalization: sharedSnapshot.personalization,
          trigger: input.trigger,
          reason: error instanceof Error ? error.message : "Sync pull failed",
          startedAt,
          queuedAt,
        },
        syncStateStorage
      );

      return {
        status: "pending",
        revision: knownRevision,
        attempts,
        didPull: false,
        didPush: false,
        conflictRetries,
      };
    }

    const mergedProgression = mergeProgressionLedgers(
      pulledRemoteState.progression,
      resolveLocalProgressionForMerge(
        localSnapshot.progression,
        currentSyncState,
        pulledRemoteState.progression
      )
    );
    const mergedSharedHabits = createRemoteSafeHabits(
      mergeHabitPreferencesPayloads(
        pulledRemoteState.habits,
        resolveLocalHabitsForMerge(
          localSnapshot.habits,
          currentSyncState,
          pulledRemoteState.habits
        )
      )
    );
    const mergedSharedPersonalization = mergeSharedPersonalizationPayloads(
      pulledRemoteState.personalization,
      resolveLocalPersonalizationForMerge(
        localSnapshot.personalization,
        pulledRemoteState.personalization
      )
    );
    const mergedLocalHabits = restoreDeviceLocalHabitFields(
      mergedSharedHabits,
      localSnapshot.habits
    );
    const mergedLocalSnapshot = {
      progression: mergedProgression,
      habits: mergedLocalHabits,
      personalization: mergedSharedPersonalization,
    };
    const mergedSharedSnapshot = {
      progression: mergedProgression,
      habits: mergedSharedHabits,
      personalization: mergedSharedPersonalization,
    };
    const needsPush = shouldPushMergedSnapshot(
      {
        progression: pulledRemoteState.progression,
        habits: pulledRemoteState.habits,
        personalization: pulledRemoteState.personalization,
      },
      mergedSharedSnapshot
    );

    if (!needsPush) {
      const completedAt = now();
      await persistLocalSnapshot(mergedLocalSnapshot, progressionStorage, habitStorage);
      await recordSuccessfulSync(
        {
          userId: input.userId,
          revision: pulledRemoteState.revision,
          progression: mergedSharedSnapshot.progression,
          habits: mergedSharedSnapshot.habits,
          personalization: mergedSharedSnapshot.personalization,
          startedAt,
          completedAt,
        },
        syncStateStorage
      );
      await clearConfirmedLocalPersonalization(
        input.mistakeLedgerStorage,
        input.speakingAttemptStorage
      );

      return {
        status: "synced",
        revision: pulledRemoteState.revision,
        attempts,
        didPull: true,
        didPush: false,
        conflictRetries,
      };
    }

    try {
      const pushedState = await adapter.pushState({
        userId: input.userId,
        expectedRevision: pulledRemoteState.revision,
        snapshot: mergedSharedSnapshot,
      });
      const pushedSharedSnapshot = {
        progression: pushedState.progression,
        habits: createRemoteSafeHabits(pushedState.habits),
        personalization: pushedState.personalization,
      };
      const pushedLocalSnapshot = {
        progression: pushedSharedSnapshot.progression,
        habits: restoreDeviceLocalHabitFields(
          pushedSharedSnapshot.habits,
          localSnapshot.habits
        ),
        personalization: pushedSharedSnapshot.personalization,
      };
      const completedAt = now();

      await persistLocalSnapshot(pushedLocalSnapshot, progressionStorage, habitStorage);
      await recordSuccessfulSync(
        {
          userId: input.userId,
          revision: pushedState.revision,
          progression: pushedSharedSnapshot.progression,
          habits: pushedSharedSnapshot.habits,
          personalization: pushedSharedSnapshot.personalization,
          startedAt,
          completedAt,
        },
        syncStateStorage
      );
      await clearConfirmedLocalPersonalization(
        input.mistakeLedgerStorage,
        input.speakingAttemptStorage
      );

      return {
        status: "synced",
        revision: pushedState.revision,
        attempts,
        didPull: true,
        didPush: true,
        conflictRetries,
      };
    } catch (error) {
      if (
        error instanceof SyncAdapterError &&
        error.code === "CONFLICT" &&
        attempt < maxConflictRetries
      ) {
        conflictRetries += 1;
        knownRevision = null;
        localSnapshot = mergedLocalSnapshot;
        continue;
      }
      const queuedAt = now();

      await persistLocalSnapshot(mergedLocalSnapshot, progressionStorage, habitStorage);
      await recordPendingSync(
        {
          userId: input.userId,
          revision: pulledRemoteState.revision,
          progression: mergedSharedSnapshot.progression,
          habits: mergedSharedSnapshot.habits,
          personalization: mergedSharedSnapshot.personalization,
          trigger: input.trigger,
          reason: error instanceof Error ? error.message : "Sync push failed",
          startedAt,
          queuedAt,
          isConflict: error instanceof SyncAdapterError && error.code === "CONFLICT",
        },
        syncStateStorage
      );

      return {
        status: "pending",
        revision: pulledRemoteState.revision,
        attempts,
        didPull: true,
        didPush: false,
        conflictRetries,
      };
    }
  }

  const defaultSnapshot = createEmptySyncSnapshot();
  const queuedAt = now();
  await recordPendingSync(
    {
      userId: input.userId,
      revision: knownRevision,
      progression: defaultSnapshot.progression,
      habits: createRemoteSafeHabits(defaultSnapshot.habits),
      personalization: defaultSnapshot.personalization,
      trigger: input.trigger,
      reason: "Sync reconciliation exceeded the maximum retry budget.",
      startedAt,
      queuedAt,
      isConflict: true,
    },
    syncStateStorage
  );

  return {
    status: "pending",
    revision: knownRevision,
    attempts,
    didPull: false,
    didPush: false,
    conflictRetries,
  };
}
