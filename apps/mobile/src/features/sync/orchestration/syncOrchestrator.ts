import type { ProgressionLedgerStorage } from "../../curriculum/progression/progressionLedger";
import type { HabitPreferencesStorage } from "../../habits/storage/habitPreferencesStorage";
import type { OfflineOperationLogStorage } from "../../offline/ops/offlineOperationLogStorage";
import type { MistakeLedgerStorage } from "../../personalization/storage/mistakeLedgerStorage";
import { readPersistedSession } from "../../session/storage/sessionStorage";
import type { SpeakingAttemptStorage } from "../../speaking/storage/speakingAttemptStorage";
import type { SyncAdapter } from "../adapters/syncAdapter";
import { isSyncTransportEnabled } from "../config/syncFeatureFlags";
import { captureSyncHealthDiagnostic } from "../diagnostics/syncHealthDiagnostics";
import type { SyncStateStorage } from "../storage/syncStateStorage";
import {
  replayPendingOfflineOperations,
  type OfflineOperationReplayer,
} from "./offlineReplayOrchestrator";
import {
  runSyncReconciliation,
  type SyncReconciliationResult,
  type SyncReconciliationTrigger,
} from "./syncReconciliation";

export type TriggerAuthenticatedSyncInput = {
  userId: string;
  trigger: SyncReconciliationTrigger;
  adapter?: SyncAdapter;
  syncStateStorage?: SyncStateStorage;
  operationStorage?: OfflineOperationLogStorage;
  progressionStorage?: ProgressionLedgerStorage;
  habitStorage?: HabitPreferencesStorage;
  mistakeLedgerStorage?: MistakeLedgerStorage;
  speakingAttemptStorage?: SpeakingAttemptStorage;
  replayReplayer?: OfflineOperationReplayer;
  maxConflictRetries?: number;
  now?: () => string;
};

export type TriggeredSyncResult =
  | SyncReconciliationResult
  | {
      status: "skipped";
      reason: "missing-auth-session" | "disabled-by-feature-flag";
    };

const inFlightSyncs = new Map<string, Promise<TriggeredSyncResult>>();

export const triggerAuthenticatedSync = (
  input: TriggerAuthenticatedSyncInput
): Promise<TriggeredSyncResult> => {
  const existingSync = inFlightSyncs.get(input.userId);

  if (existingSync) {
    return existingSync;
  }

  if (!isSyncTransportEnabled()) {
    const skippedResult: TriggeredSyncResult = {
      status: "skipped",
      reason: "disabled-by-feature-flag",
    };

    return captureSyncHealthDiagnostic({
      userId: input.userId,
      trigger: input.trigger,
      result: skippedResult,
      syncStateStorage: input.syncStateStorage,
      observedAt: input.now?.(),
      transportEnabled: false,
    }).then(() => skippedResult);
  }

  const nextSync = replayPendingOfflineOperations({
    userId: input.userId,
    replayer: input.replayReplayer,
    operationStorage: input.operationStorage,
    progressionStorage: input.progressionStorage,
    habitStorage: input.habitStorage,
    mistakeLedgerStorage: input.mistakeLedgerStorage,
    speakingAttemptStorage: input.speakingAttemptStorage,
    syncStateStorage: input.syncStateStorage,
    now: input.now,
  })
    .then(async (replayResult) => {
      if (replayResult.status === "partial") {
        const pendingResult: TriggeredSyncResult = {
          status: "pending",
          revision: null,
          attempts: 0,
          didPull: false,
          didPush: false,
          conflictRetries: 0,
        };

        await captureSyncHealthDiagnostic({
          userId: input.userId,
          trigger: input.trigger,
          result: pendingResult,
          syncStateStorage: input.syncStateStorage,
          observedAt: input.now?.(),
          replayResult,
        });

        return pendingResult;
      }

      const result = await runSyncReconciliation(input);
      await captureSyncHealthDiagnostic({
        userId: input.userId,
        trigger: input.trigger,
        result,
        syncStateStorage: input.syncStateStorage,
        observedAt: input.now?.(),
        replayResult,
      });

      return result as TriggeredSyncResult;
    })
    .finally(() => {
      if (inFlightSyncs.get(input.userId) === nextSync) {
        inFlightSyncs.delete(input.userId);
      }
    });

  inFlightSyncs.set(input.userId, nextSync);
  return nextSync;
};

export const triggerPersistedSessionSync = async (
  trigger: SyncReconciliationTrigger
): Promise<TriggeredSyncResult> => {
  let persistedSession = null;

  try {
    persistedSession = await readPersistedSession();
  } catch (_error) {
    return {
      status: "skipped",
      reason: "missing-auth-session",
    };
  }

  if (!persistedSession?.auth) {
    return {
      status: "skipped",
      reason: "missing-auth-session",
    };
  }

  return triggerAuthenticatedSync({
    userId: persistedSession.auth.userId,
    trigger,
  });
};

export const resetSyncOrchestratorForTests = (): void => {
  inFlightSyncs.clear();
};
