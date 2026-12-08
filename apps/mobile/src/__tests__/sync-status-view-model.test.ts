import { createDefaultAccountSyncState } from "../features/sync/storage/syncStateStorage";
import {
  resolveSyncStatusCopy,
  selectSyncStatusViewModel,
} from "../features/sync/selectors/syncStatusViewModel";

describe("RELY-02 sync status view model", () => {
  it("maps a clean successful sync to the healthy contract", () => {
    const accountState = {
      ...createDefaultAccountSyncState(),
      lastSyncStatus: "success" as const,
      lastSyncAt: "2026-04-08T12:00:00.000Z",
    };

    const model = selectSyncStatusViewModel({
      accountState,
      diagnostic: null,
      transportEnabled: true,
    });
    const copy = resolveSyncStatusCopy(model);

    expect(model).toMatchObject({
      kind: "healthy",
      reason: "none",
      retryAvailable: false,
    });
    expect(copy).toMatchObject({
      badgeKey: "syncStatus.healthyBadge",
      titleKey: "syncStatus.healthyTitle",
      metaKey: "syncStatus.healthyMeta",
    });
  });

  it("maps a pending replay failure to the attention contract with retry", () => {
    const accountState = {
      ...createDefaultAccountSyncState(),
      lastSyncStatus: "pending" as const,
      pending: {
        reason: "Offline replay failed: boom",
        trigger: "offline-replay",
        firstQueuedAt: "2026-04-08T12:00:00.000Z",
        lastQueuedAt: "2026-04-08T12:02:00.000Z",
        retryCount: 2,
      },
    };

    const model = selectSyncStatusViewModel({
      accountState,
      diagnostic: {
        userId: "user-replay",
        trigger: "foreground",
        status: "pending",
        resultStatus: "pending",
        skipReason: null,
        transportEnabled: true,
        revision: null,
        observedAt: "2026-04-08T12:02:00.000Z",
        lastSyncAttemptedAt: "2026-04-08T12:00:00.000Z",
        lastSuccessfulSyncAt: null,
        pendingReason: "Offline replay failed: boom",
        pendingTrigger: "offline-replay",
        pendingRetryCount: 2,
        retryAttemptCount: 0,
        didPull: false,
        didPush: false,
        conflictCount: 0,
        lastConflictAt: null,
        replayStatus: "partial",
        replayAttempted: 1,
        replayApplied: 0,
        replayFailed: 1,
        replayPending: 1,
        replayFailedOperationType: "lesson_progress",
        replayFailedOperationId: "offline-op:replay:block",
      },
      transportEnabled: true,
    });
    const copy = resolveSyncStatusCopy(model);

    expect(model).toMatchObject({
      kind: "attention",
      reason: "replay",
      retryAvailable: true,
      replayPendingCount: 1,
    });
    expect(copy).toMatchObject({
      badgeKey: "syncStatus.attentionBadge",
      bodyKey: "syncStatus.attentionReplayBody",
      actionLabelKey: "syncStatus.retryCta",
      metaKey: "syncStatus.replayMeta",
    });
  });

  it("uses the pending contract while a manual retry is in flight", () => {
    const model = selectSyncStatusViewModel({
      accountState: createDefaultAccountSyncState(),
      diagnostic: null,
      retryInFlight: true,
      transportEnabled: true,
    });
    const copy = resolveSyncStatusCopy(model);

    expect(model).toMatchObject({
      kind: "pending",
      retryInFlight: true,
      retryAvailable: false,
    });
    expect(copy).toMatchObject({
      titleKey: "syncStatus.retryingTitle",
      actionLabelKey: null,
    });
  });

  it("maps disabled transport to the disabled contract", () => {
    const model = selectSyncStatusViewModel({
      accountState: null,
      diagnostic: null,
      transportEnabled: false,
    });

    expect(model).toMatchObject({
      kind: "disabled",
      retryAvailable: false,
    });
  });
});
