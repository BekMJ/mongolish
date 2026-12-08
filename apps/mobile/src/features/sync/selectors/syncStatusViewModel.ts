import { getSyncFeatureFlags } from "../config/syncFeatureFlags";
import type { SyncHealthDiagnostic } from "../diagnostics/syncHealthDiagnostics";
import type { AccountSyncState } from "../storage/syncStateStorage";

export type SyncStatusKind =
  | "disabled"
  | "healthy"
  | "pending"
  | "attention"
  | "idle";

export type SyncStatusReason =
  | "none"
  | "transport"
  | "conflict"
  | "replay"
  | "initial";

export type SyncStatusViewModel = {
  kind: SyncStatusKind;
  reason: SyncStatusReason;
  retryAvailable: boolean;
  retryInFlight: boolean;
  pendingRetryCount: number;
  conflictCount: number;
  replayPendingCount: number;
  lastSuccessfulSyncAt: string | null;
};

export type SyncStatusCopy = {
  badgeKey: string;
  badgeFallback: string;
  titleKey: string;
  titleFallback: string;
  bodyKey: string;
  bodyFallback: string;
  metaKey: string | null;
  metaFallback: string | null;
  metaParams?: Record<string, number>;
  actionLabelKey: string | null;
  actionLabelFallback: string | null;
};

type SelectSyncStatusViewModelInput = {
  accountState: AccountSyncState | null;
  diagnostic: SyncHealthDiagnostic | null;
  retryInFlight?: boolean;
  transportEnabled?: boolean;
};

const resolveRetryCount = (
  accountState: AccountSyncState | null,
  diagnostic: SyncHealthDiagnostic | null
): number => {
  return Math.max(
    accountState?.pending?.retryCount ?? 0,
    diagnostic?.pendingRetryCount ?? 0
  );
};

const resolveConflictCount = (
  accountState: AccountSyncState | null,
  diagnostic: SyncHealthDiagnostic | null
): number => {
  return Math.max(accountState?.conflictRetryCount ?? 0, diagnostic?.conflictCount ?? 0);
};

const resolveReplayPendingCount = (diagnostic: SyncHealthDiagnostic | null): number => {
  return diagnostic?.replayPending ?? 0;
};

export const selectSyncStatusViewModel = ({
  accountState,
  diagnostic,
  retryInFlight = false,
  transportEnabled = getSyncFeatureFlags().transportEnabled,
}: SelectSyncStatusViewModelInput): SyncStatusViewModel => {
  const pendingRetryCount = resolveRetryCount(accountState, diagnostic);
  const conflictCount = resolveConflictCount(accountState, diagnostic);
  const replayPendingCount = resolveReplayPendingCount(diagnostic);
  const isPending = accountState?.pending !== null || diagnostic?.status === "pending";

  if (!transportEnabled) {
    return {
      kind: "disabled",
      reason: "none",
      retryAvailable: false,
      retryInFlight: false,
      pendingRetryCount,
      conflictCount,
      replayPendingCount,
      lastSuccessfulSyncAt: accountState?.lastSyncAt ?? diagnostic?.lastSuccessfulSyncAt ?? null,
    };
  }

  if (retryInFlight) {
    return {
      kind: "pending",
      reason: "transport",
      retryAvailable: false,
      retryInFlight: true,
      pendingRetryCount,
      conflictCount,
      replayPendingCount,
      lastSuccessfulSyncAt: accountState?.lastSyncAt ?? diagnostic?.lastSuccessfulSyncAt ?? null,
    };
  }

  if (isPending) {
    const isReplayIssue =
      diagnostic?.replayStatus === "partial" || (diagnostic?.replayFailed ?? 0) > 0;
    const isConflictIssue = conflictCount > 0;
    const needsAttention = isReplayIssue || isConflictIssue || pendingRetryCount >= 2;

    return {
      kind: needsAttention ? "attention" : "pending",
      reason: isReplayIssue ? "replay" : isConflictIssue ? "conflict" : "transport",
      retryAvailable: true,
      retryInFlight: false,
      pendingRetryCount,
      conflictCount,
      replayPendingCount,
      lastSuccessfulSyncAt: accountState?.lastSyncAt ?? diagnostic?.lastSuccessfulSyncAt ?? null,
    };
  }

  if (accountState?.lastSyncStatus === "success" || diagnostic?.status === "healthy") {
    return {
      kind: "healthy",
      reason: "none",
      retryAvailable: false,
      retryInFlight: false,
      pendingRetryCount,
      conflictCount,
      replayPendingCount,
      lastSuccessfulSyncAt: accountState?.lastSyncAt ?? diagnostic?.lastSuccessfulSyncAt ?? null,
    };
  }

  return {
    kind: "idle",
    reason: "initial",
    retryAvailable: false,
    retryInFlight: false,
    pendingRetryCount,
    conflictCount,
    replayPendingCount,
    lastSuccessfulSyncAt: accountState?.lastSyncAt ?? diagnostic?.lastSuccessfulSyncAt ?? null,
  };
};

export const resolveSyncStatusCopy = (
  model: SyncStatusViewModel
): SyncStatusCopy => {
  if (model.kind === "disabled") {
    return {
      badgeKey: "syncStatus.disabledBadge",
      badgeFallback: "Унтраалттай",
      titleKey: "syncStatus.disabledTitle",
      titleFallback: "Бүртгэлийн синк идэвхгүй байна",
      bodyKey: "syncStatus.disabledBody",
      bodyFallback: "Одоогоор энэ төхөөрөмж дээр бүртгэлийн синк асаагүй байна.",
      metaKey: null,
      metaFallback: null,
      actionLabelKey: null,
      actionLabelFallback: null,
    };
  }

  if (model.kind === "healthy") {
    return {
      badgeKey: "syncStatus.healthyBadge",
      badgeFallback: "Хэвийн",
      titleKey: "syncStatus.healthyTitle",
      titleFallback: "Таны ахиц синктэй байна",
      bodyKey: "syncStatus.healthyBody",
      bodyFallback:
        "Хичээл, зорилго, санал болгосон дасгалууд таны бүртгэлтэй нийцэж байна.",
      metaKey: "syncStatus.healthyMeta",
      metaFallback: "Сүүлд амжилттай шинэчилсэн",
      actionLabelKey: null,
      actionLabelFallback: null,
    };
  }

  if (model.kind === "idle") {
    return {
      badgeKey: "syncStatus.idleBadge",
      badgeFallback: "Бэлтгэж байна",
      titleKey: "syncStatus.idleTitle",
      titleFallback: "Синк бэлтгэж байна",
      bodyKey: "syncStatus.idleBody",
      bodyFallback: "Анхны шалгалт хийгдэж дуусаагүй байна.",
      metaKey: null,
      metaFallback: null,
      actionLabelKey: null,
      actionLabelFallback: null,
    };
  }

  if (model.kind === "pending") {
    return {
      badgeKey: "syncStatus.pendingBadge",
      badgeFallback: "Хүлээгдэж байна",
      titleKey: model.retryInFlight
        ? "syncStatus.retryingTitle"
        : "syncStatus.pendingTitle",
      titleFallback: model.retryInFlight
        ? "Синкийг дахин шалгаж байна"
        : "Зарим өөрчлөлт дараалалд байна",
      bodyKey: model.retryInFlight
        ? "syncStatus.retryingBody"
        : "syncStatus.pendingBody",
      bodyFallback: model.retryInFlight
        ? "Сүүлийн өөрчлөлтүүдийг дахин синк хийхээр оролдож байна."
        : "Сүүлийн өөрчлөлтүүд холбогдоход автоматаар синк хийнэ.",
      metaKey:
        model.pendingRetryCount > 0 ? "syncStatus.retryCountMeta" : "syncStatus.pendingMeta",
      metaFallback:
        model.pendingRetryCount > 0
          ? "{{count}} удаа дахин оролдсон"
          : "Өөрчлөлтүүд дараалалд байна",
      metaParams:
        model.pendingRetryCount > 0 ? { count: model.pendingRetryCount } : undefined,
      actionLabelKey: model.retryInFlight ? null : "syncStatus.retryCta",
      actionLabelFallback: model.retryInFlight ? null : "Дахин оролдох",
    };
  }

  const bodyByReason =
    model.reason === "replay"
      ? {
          key: "syncStatus.attentionReplayBody",
          fallback:
            "Оффлайн өөрчлөлтийг сэргээх явцад тасалдал гарсан тул дахин оролдлого хэрэгтэй.",
        }
      : model.reason === "conflict"
        ? {
            key: "syncStatus.attentionConflictBody",
            fallback:
              "Хоёр төхөөрөмжийн өөрчлөлтийг нэгтгэхдээ дахин шалгах шаардлагатай байна.",
          }
        : {
            key: "syncStatus.attentionTransportBody",
            fallback:
              "Сүлжээ эсвэл холболтын саатлаас болж бүх өөрчлөлт амжаагүй байна.",
          };

  const meta =
    model.reason === "conflict" && model.conflictCount > 0
      ? {
          key: "syncStatus.conflictMeta",
          fallback: "{{count}} удаа нэгтгэх дахин оролдлого хийсэн",
          params: { count: model.conflictCount },
        }
      : model.reason === "replay" && model.replayPendingCount > 0
        ? {
            key: "syncStatus.replayMeta",
            fallback: "{{count}} оффлайн өөрчлөлт хүлээгдэж байна",
            params: { count: model.replayPendingCount },
          }
        : {
            key: "syncStatus.retryCountMeta",
            fallback: "{{count}} удаа дахин оролдсон",
            params: { count: Math.max(model.pendingRetryCount, 1) },
          };

  return {
    badgeKey: "syncStatus.attentionBadge",
    badgeFallback: "Анхаарах",
    titleKey: "syncStatus.attentionTitle",
    titleFallback: "Синк дахин оролдлого хэрэгтэй байна",
    bodyKey: bodyByReason.key,
    bodyFallback: bodyByReason.fallback,
    metaKey: meta.key,
    metaFallback: meta.fallback,
    metaParams: meta.params,
    actionLabelKey: "syncStatus.retryCta",
    actionLabelFallback: "Дахин оролдох",
  };
};
