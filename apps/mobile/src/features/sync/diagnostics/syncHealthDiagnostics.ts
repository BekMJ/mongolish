import type { SyncRevision } from "../adapters/syncAdapter";
import type {
  OfflineReplayResult,
} from "../orchestration/offlineReplayOrchestrator";
import type {
  SyncReconciliationResult,
  SyncReconciliationTrigger,
} from "../orchestration/syncReconciliation";
import {
  readAccountSyncState,
  type AccountSyncState,
  type SyncStateStorage,
} from "../storage/syncStateStorage";

export type SyncHealthEmissionResult =
  | SyncReconciliationResult
  | {
      status: "skipped";
      reason: "missing-auth-session" | "disabled-by-feature-flag";
    };

export type SyncHealthStatus = "idle" | "healthy" | "pending" | "disabled";

export type SyncHealthDiagnostic = {
  userId: string;
  trigger: SyncReconciliationTrigger;
  status: SyncHealthStatus;
  resultStatus: SyncHealthEmissionResult["status"];
  skipReason: string | null;
  transportEnabled: boolean;
  revision: SyncRevision;
  observedAt: string;
  lastSyncAttemptedAt: string | null;
  lastSuccessfulSyncAt: string | null;
  pendingReason: string | null;
  pendingTrigger: string | null;
  pendingRetryCount: number;
  retryAttemptCount: number;
  didPull: boolean;
  didPush: boolean;
  conflictCount: number;
  lastConflictAt: string | null;
  replayStatus: OfflineReplayResult["status"] | null;
  replayAttempted: number;
  replayApplied: number;
  replayFailed: number;
  replayPending: number;
  replayFailedOperationType: string | null;
  replayFailedOperationId: string | null;
};

type CreateSyncHealthDiagnosticInput = {
  userId: string;
  trigger: SyncReconciliationTrigger;
  result: SyncHealthEmissionResult;
  accountState: AccountSyncState;
  observedAt: string;
  transportEnabled: boolean;
  replayResult?: OfflineReplayResult | null;
};

type CaptureSyncHealthDiagnosticInput = {
  userId: string;
  trigger: SyncReconciliationTrigger;
  result: SyncHealthEmissionResult;
  syncStateStorage?: SyncStateStorage;
  observedAt?: string;
  transportEnabled?: boolean;
  replayResult?: OfflineReplayResult | null;
};

const diagnosticsByUserId = new Map<string, SyncHealthDiagnostic>();

const resolveConflictCount = (
  result: SyncHealthEmissionResult,
  accountState: AccountSyncState
): number => {
  if (result.status === "skipped") {
    return accountState.conflictRetryCount;
  }

  return Math.max(result.conflictRetries, accountState.conflictRetryCount);
};

const resolveSyncHealthStatus = (
  result: SyncHealthEmissionResult,
  accountState: AccountSyncState,
  transportEnabled: boolean
): SyncHealthStatus => {
  if (!transportEnabled && result.status === "skipped") {
    return "disabled";
  }

  if (result.status === "pending" || accountState.lastSyncStatus === "pending") {
    return "pending";
  }

  if (result.status === "synced" || accountState.lastSyncStatus === "success") {
    return "healthy";
  }

  return "idle";
};

export const createSyncHealthDiagnostic = (
  input: CreateSyncHealthDiagnosticInput
): SyncHealthDiagnostic => {
  const replayApplied = input.replayResult
    ? Object.values(input.replayResult.replayedByType).reduce((total, count) => total + count, 0)
    : 0;

  return {
    userId: input.userId,
    trigger: input.trigger,
    status: resolveSyncHealthStatus(
      input.result,
      input.accountState,
      input.transportEnabled
    ),
    resultStatus: input.result.status,
    skipReason: input.result.status === "skipped" ? input.result.reason : null,
    transportEnabled: input.transportEnabled,
    revision: input.accountState.revision,
    observedAt: input.observedAt,
    lastSyncAttemptedAt: input.accountState.lastSyncStartedAt,
    lastSuccessfulSyncAt: input.accountState.lastSyncAt,
    pendingReason: input.accountState.pending?.reason ?? null,
    pendingTrigger: input.accountState.pending?.trigger ?? null,
    pendingRetryCount: input.accountState.pending?.retryCount ?? 0,
    retryAttemptCount: input.result.status === "skipped" ? 0 : input.result.attempts,
    didPull: input.result.status === "skipped" ? false : input.result.didPull,
    didPush: input.result.status === "skipped" ? false : input.result.didPush,
    conflictCount: resolveConflictCount(input.result, input.accountState),
    lastConflictAt: input.accountState.lastConflictAt,
    replayStatus: input.replayResult?.status ?? null,
    replayAttempted: input.replayResult?.attempted ?? 0,
    replayApplied,
    replayFailed: input.replayResult?.failed ?? 0,
    replayPending: input.replayResult?.pending ?? 0,
    replayFailedOperationType: input.replayResult?.failedOperationType ?? null,
    replayFailedOperationId: input.replayResult?.failedOperationId ?? null,
  };
};

export const captureSyncHealthDiagnostic = async (
  input: CaptureSyncHealthDiagnosticInput
): Promise<SyncHealthDiagnostic> => {
  const observedAt = input.observedAt ?? new Date().toISOString();
  const accountState = await readAccountSyncState(input.userId, input.syncStateStorage);
  const diagnostic = createSyncHealthDiagnostic({
    userId: input.userId,
    trigger: input.trigger,
    result: input.result,
    accountState,
    observedAt,
    transportEnabled: input.transportEnabled ?? true,
    replayResult: input.replayResult,
  });

  diagnosticsByUserId.set(input.userId, diagnostic);
  return diagnostic;
};

export const readLatestSyncHealthDiagnostic = (
  userId: string
): SyncHealthDiagnostic | null => {
  return diagnosticsByUserId.get(userId) ?? null;
};

export const resetSyncHealthDiagnosticsForTests = (): void => {
  diagnosticsByUserId.clear();
};
