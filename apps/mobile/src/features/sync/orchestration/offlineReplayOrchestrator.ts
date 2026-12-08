import {
  markOfflineOperationsAcked,
  readPendingOfflineOperations,
  type OfflineOperation,
  type OfflineOperationType,
  type OfflineOperationLogStorage,
} from "../../offline/ops/offlineOperationLogStorage";
import {
  persistLessonProgressSnapshot,
  type ProgressionLedgerStorage,
} from "../../curriculum/progression/progressionLedger";
import {
  persistHabitPreferences,
  readHabitPreferences,
  toHabitPreferencesSnapshot,
  type HabitPreferencesStorage,
} from "../../habits/storage/habitPreferencesStorage";
import {
  mergeHabitPreferencesPayloads,
} from "../merge/mergeResolvers";
import {
  persistMistakeEvent,
  type MistakeLedgerStorage,
} from "../../personalization/storage/mistakeLedgerStorage";
import {
  persistSpeakingAttemptEvent,
  type SpeakingAttemptStorage,
} from "../../speaking/storage/speakingAttemptStorage";
import {
  recordPendingSync,
  type SyncStateStorage,
} from "../storage/syncStateStorage";

export type OfflineOperationReplayer = (
  operation: OfflineOperation
) => Promise<"applied" | "skipped">;

export type ReplayPendingOfflineOperationsInput = {
  userId: string;
  replayer?: OfflineOperationReplayer;
  operationStorage?: OfflineOperationLogStorage;
  syncStateStorage?: SyncStateStorage;
  progressionStorage?: ProgressionLedgerStorage;
  habitStorage?: HabitPreferencesStorage;
  mistakeLedgerStorage?: MistakeLedgerStorage;
  speakingAttemptStorage?: SpeakingAttemptStorage;
  now?: () => string;
  maxBatch?: number;
};

export type OfflineReplayResult = {
  status: "noop" | "replayed" | "partial";
  attempted: number;
  replayed: number;
  failed: number;
  pending: number;
  replayedByType: Record<OfflineOperationType, number>;
  failedOperationType: OfflineOperationType | null;
  failedOperationId: string | null;
};

const createReplayTypeCounter = (): Record<OfflineOperationType, number> => ({
  lesson_progress: 0,
  speaking_attempt: 0,
  mistake_event: 0,
  habit_preferences: 0,
});

const createDefaultReplayer = (
  input: Pick<
    ReplayPendingOfflineOperationsInput,
    "progressionStorage" | "habitStorage" | "mistakeLedgerStorage" | "speakingAttemptStorage"
  >
): OfflineOperationReplayer => {
  return async (operation) => {
    switch (operation.type) {
      case "lesson_progress":
        await persistLessonProgressSnapshot(
          {
            lessonId: operation.payload.lessonId,
            record: operation.payload.record,
          },
          input.progressionStorage
        );
        return "applied";
      case "speaking_attempt": {
        const { capturedAt, ...eventInput } = operation.payload.event;
        const result = await persistSpeakingAttemptEvent(
          eventInput,
          input.speakingAttemptStorage,
          capturedAt
        );
        return result.stored ? "applied" : "skipped";
      }
      case "mistake_event": {
        const result = await persistMistakeEvent(
          {
            eventId: operation.payload.eventId,
            lessonId: operation.payload.lessonId,
            exerciseType: operation.payload.exerciseType,
            hintKey: operation.payload.hintKey,
          },
          input.mistakeLedgerStorage,
          operation.payload.capturedAt
        );
        return result.stored ? "applied" : "skipped";
      }
      case "habit_preferences": {
        const currentPreferences = await readHabitPreferences(input.habitStorage);
        const nextPreferences = mergeHabitPreferencesPayloads(
          currentPreferences,
          operation.payload.preferences
        );

        if (JSON.stringify(nextPreferences) === JSON.stringify(currentPreferences)) {
          return "skipped";
        }

        await persistHabitPreferences(
          toHabitPreferencesSnapshot(nextPreferences),
          input.habitStorage,
          nextPreferences.updatedAt
        );
        return "applied";
      }
    }
  };
};

export const replayPendingOfflineOperations = async ({
  userId,
  replayer,
  operationStorage,
  syncStateStorage,
  progressionStorage,
  habitStorage,
  mistakeLedgerStorage,
  speakingAttemptStorage,
  now = () => new Date().toISOString(),
  maxBatch = 100,
}: ReplayPendingOfflineOperationsInput): Promise<OfflineReplayResult> => {
  const resolvedReplayer =
    replayer ??
    createDefaultReplayer({
      progressionStorage,
      habitStorage,
      mistakeLedgerStorage,
      speakingAttemptStorage,
    });
  const pendingOperations = await readPendingOfflineOperations(userId, operationStorage);
  const operationsToReplay = pendingOperations.slice(0, Math.max(1, maxBatch));
  const replayedByType = createReplayTypeCounter();

  if (operationsToReplay.length === 0) {
    return {
      status: "noop",
      attempted: 0,
      replayed: 0,
      failed: 0,
      pending: 0,
      replayedByType,
      failedOperationType: null,
      failedOperationId: null,
    };
  }

  const startedAt = now();
  const ackedOpIds: string[] = [];

  for (const operation of operationsToReplay) {
    try {
      const replayStatus = await resolvedReplayer(operation);
      ackedOpIds.push(operation.opId);
      replayedByType[operation.type] += replayStatus === "applied" ? 1 : 0;
    } catch (error) {
      if (syncStateStorage) {
        await recordPendingSync(
          {
            userId,
            trigger: "offline-replay",
            reason:
              error instanceof Error
                ? `Offline replay failed: ${error.message}`
                : "Offline replay failed with unknown error.",
            startedAt,
            queuedAt: now(),
          },
          syncStateStorage
        );
      }

      await markOfflineOperationsAcked(ackedOpIds, operationStorage, now());
      const remainingPending = await readPendingOfflineOperations(userId, operationStorage);

      return {
        status: "partial",
        attempted: operationsToReplay.length,
        replayed: ackedOpIds.length,
        failed: 1,
        pending: remainingPending.length,
        replayedByType,
        failedOperationType: operation.type,
        failedOperationId: operation.opId,
      };
    }
  }

  await markOfflineOperationsAcked(ackedOpIds, operationStorage, now());
  const remainingPending = await readPendingOfflineOperations(userId, operationStorage);

  return {
    status: "replayed",
    attempted: operationsToReplay.length,
    replayed: ackedOpIds.length,
    failed: 0,
    pending: remainingPending.length,
    replayedByType,
    failedOperationType: null,
    failedOperationId: null,
  };
};
