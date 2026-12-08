import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  getPlayableCourseForDirection,
  getPlayableCourseForLessonId,
  getPlayableCourseForUnitId,
} from "../../features/curriculum/content/courseRegistry";
import {
  clearPersistedLearningDirection,
  readPersistedLearningDirection,
} from "../../features/curriculum/state/learningDirectionStore";
import { clearMongolianScriptPreference } from "../../features/curriculum/state/scriptPreferenceStore";
import {
  clearProgressionLedger,
  persistLessonProgress,
  readProgressionLedger,
} from "../../features/curriculum/progression/progressionLedger";
import { selectProgressSummary, selectTotalXp } from "../../features/curriculum/progression/progressSummarySelectors";
import {
  buildOfflinePackManifest,
  OFFLINE_PACK_MANIFEST_VERSION,
} from "../../features/offline/manifest/offlinePackManifest";
import {
  clearOfflineOperationLog,
  appendOfflineOperation,
  readOfflineOperationLog,
} from "../../features/offline/ops/offlineOperationLogStorage";
import {
  OFFLINE_PACK_STORAGE_KEY,
  readOfflinePackRecords,
  removeOfflinePack,
  startOfflinePackDownload,
  markOfflinePackDownloaded,
} from "../../features/offline/storage/offlinePackStorage";
import { updateReminderSettings } from "../../features/habits/notifications/reminderLifecycle";
import {
  clearHabitPreferences,
  readHabitPreferences,
} from "../../features/habits/storage/habitPreferencesStorage";
import {
  clearPersistedLessonDraft,
} from "../../features/lesson/storage/lessonDraftStorage";
import { getLessonById } from "../../features/curriculum/selectors/curriculumSelectors";
import { getCurriculumLessonPayload } from "../../features/lesson/content/lessonPayloadProvider";
import {
  clearMistakeLedger,
  persistMistakeEvent,
  readMistakeLedger,
} from "../../features/personalization/storage/mistakeLedgerStorage";
import {
  createAuthAdapter,
  getAuthAdapter,
} from "../../features/auth/services/authAdapter";
import { AuthAdapterError } from "../../features/auth/services/authErrorMap";
import {
  clearPersistedOnboardingIntent,
  persistSkippedIntent,
} from "../../features/onboarding/state/onboardingIntentStore";
import {
  clearPersistedOnboardingPlacement,
} from "../../features/onboarding/state/onboardingPlacementStore";
import {
  clearPersistedSession,
  readPersistedSession,
} from "../../features/session/storage/sessionStorage";
import {
  clearSpeakingAttemptEvents,
  buildSpeakingAttemptId,
  persistSpeakingAttemptEvent,
  readSpeakingAttemptEvents,
} from "../../features/speaking/storage/speakingAttemptStorage";
import {
  isSyncTransportEnabled,
  setSyncTransportEnabledForTests,
} from "../../features/sync/config/syncFeatureFlags";
import {
  captureSyncHealthDiagnostic,
  readLatestSyncHealthDiagnostic,
  resetSyncHealthDiagnosticsForTests,
} from "../../features/sync/diagnostics/syncHealthDiagnostics";
import {
  triggerAuthenticatedSync,
  triggerPersistedSessionSync,
} from "../../features/sync/orchestration/syncOrchestrator";
import {
  persistAccountSyncState,
  readAccountSyncState,
  SYNC_STATE_STORAGE_KEY,
} from "../../features/sync/storage/syncStateStorage";
import type { SessionRoute } from "../../features/session/providers/SessionProvider";
import type { SessionState, AuthSession } from "../../features/session/state/sessionMachine";
import { buildRootNavigationState, navigationRef, type RootNavigationTarget } from "../../navigation/navigationRef";

const DEV_AUTOMATION_SCHEME_PREFIX = "://dev-automation";
const DEV_AUTOMATION_QUERY_KEY = "payload";
const DEV_AUTOMATION_LOG_PREFIX = "[dev-automation]";
let devAutomationMockAuthAdapter = createAuthAdapter({ mode: "mock" });

export type DevAutomationCommand =
  | {
      id: string;
      kind: "session.ensure-auth";
      email: string;
      password: string;
      strategy?: "managed-only" | "managed-then-mock" | "mock-only";
      label?: string;
    }
  | {
      id: string;
      kind: "session.continue-guest";
      label?: string;
    }
  | {
      id: string;
      kind: "session.sign-out";
      label?: string;
    }
  | {
      id: string;
      kind: "state.reset-local";
      label?: string;
    }
  | {
      id: string;
      kind: "navigation.reset";
      target: RootNavigationTarget;
      label?: string;
    }
  | {
      id: string;
      kind: "navigation.go-back";
      label?: string;
    }
  | {
      id: string;
      kind: "offline.pack.download";
      unitId: string;
      label?: string;
    }
  | {
      id: string;
      kind: "offline.pack.remove";
      unitId: string;
      label?: string;
    }
  | {
      id: string;
      kind: "offline.pack.probe-limit";
      label?: string;
    }
  | {
      id: string;
      kind: "lesson.complete-offline";
      lessonId: string;
      attempts?: number;
      accuracy?: number;
      passed?: boolean;
      speakingStatus?: "recorded" | "permission_denied" | "unavailable";
      label?: string;
    }
  | {
      id: string;
      kind: "habit.reminder.set";
      enabled: boolean;
      localTime: string;
      label?: string;
    }
  | {
      id: string;
      kind: "sync.set-transport";
      enabled: boolean | null;
      label?: string;
    }
  | {
      id: string;
      kind: "sync.trigger";
      trigger:
        | "bootstrap"
        | "foreground"
        | "lesson-progress"
        | "habit-preferences"
        | "manual"
        | "manual-retry";
      label?: string;
    }
  | {
      id: string;
      kind: "sync.seed-pending";
      issue?: "transport" | "conflict" | "replay";
      retryCount?: number;
      reason?: string;
      label?: string;
    }
  | {
      id: string;
      kind: "snapshot";
      label?: string;
    };

type DevAutomationDependencies = {
  continueAsGuest: () => Promise<void>;
  sessionSignIn: (session: AuthSession) => Promise<void>;
  sessionSignOut: () => Promise<void>;
  getSessionState: () => SessionState;
  getSessionRoute: () => SessionRoute;
};

type DevAutomationResult = {
  id: string;
  kind: DevAutomationCommand["kind"];
  label: string | null;
  status: "ok";
  result: Record<string, unknown>;
};

const getLabel = (command: DevAutomationCommand): string | null => {
  return typeof command.label === "string" && command.label.trim().length > 0
    ? command.label.trim()
    : null;
};

const parseQueryValue = (value: string): string => {
  return decodeURIComponent(value.replace(/\+/g, "%20"));
};

const parseQuery = (queryString: string): Record<string, string> => {
  return queryString
    .split("&")
    .filter((segment) => segment.length > 0)
    .reduce<Record<string, string>>((accumulator, segment) => {
      const [rawKey, ...rawValueParts] = segment.split("=");
      if (!rawKey) {
        return accumulator;
      }

      accumulator[parseQueryValue(rawKey)] = parseQueryValue(rawValueParts.join("="));
      return accumulator;
    }, {});
};

export const parseDevAutomationUrl = (url: string): DevAutomationCommand | null => {
  if (!url.includes(DEV_AUTOMATION_SCHEME_PREFIX)) {
    return null;
  }

  const queryIndex = url.indexOf("?");
  if (queryIndex < 0) {
    return null;
  }

  const query = parseQuery(url.slice(queryIndex + 1));
  const payload = query[DEV_AUTOMATION_QUERY_KEY];

  if (!payload) {
    return null;
  }

  try {
    const command = JSON.parse(payload) as DevAutomationCommand;
    if (!command || typeof command !== "object" || typeof command.id !== "string" || typeof command.kind !== "string") {
      return null;
    }

    return command;
  } catch (_error) {
    return null;
  }
};

const waitForNavigationReady = async (timeoutMs = 5000): Promise<void> => {
  const startedAt = Date.now();

  while (!navigationRef.isReady()) {
    if (Date.now() - startedAt >= timeoutMs) {
      throw new Error("Navigation container did not become ready in time.");
    }

    await new Promise((resolve) => {
      setTimeout(resolve, 100);
    });
  }
};

const resetNavigation = async (target: RootNavigationTarget): Promise<void> => {
  await waitForNavigationReady();
  navigationRef.resetRoot(buildRootNavigationState(target));
};

const goBackNavigation = async (): Promise<boolean> => {
  await waitForNavigationReady();

  if (!navigationRef.canGoBack()) {
    return false;
  }

  navigationRef.goBack();
  return true;
};

const getUserSyncSnapshot = async (): Promise<Record<string, unknown>> => {
  const persistedSession = await readPersistedSession();
  const auth = persistedSession?.auth ?? null;
  const syncState = auth ? await readAccountSyncState(auth.userId) : null;
  const syncDiagnostic = auth ? readLatestSyncHealthDiagnostic(auth.userId) : null;
  const progression = await readProgressionLedger();
  const habits = await readHabitPreferences();
  const offlinePacks = await readOfflinePackRecords();
  const offlineOperations = await readOfflineOperationLog();
  const learningDirectionId = await readPersistedLearningDirection();
  const activeCourse = getPlayableCourseForDirection(learningDirectionId);
  const progressSummary = selectProgressSummary(activeCourse, progression);

  return {
    session: persistedSession,
    learningDirectionId,
    courseId: activeCourse.id,
    progressSummary,
    totalXp: selectTotalXp(activeCourse, progression),
    progression,
    habits,
    syncState,
    syncDiagnostic,
    syncTransportEnabled: isSyncTransportEnabled(),
    offlinePacks: Object.fromEntries(
      Object.entries(offlinePacks).map(([packId, record]) => [
        packId,
        {
          status: record.status,
          updatedAt: record.updatedAt,
          downloadedAt: record.downloadedAt,
          errorCode: record.errorCode,
        },
      ])
    ),
    offlineOperations: offlineOperations.map((operation) => ({
      opId: operation.opId,
      type: operation.type,
      ackedAt: operation.ackedAt,
    })),
    speakingAttempts: await readSpeakingAttemptEvents(),
    mistakes: await readMistakeLedger(),
    navigationState: navigationRef.getRootState(),
  };
};

const resetLocalState = async (): Promise<void> => {
  await Promise.all([
    clearProgressionLedger(),
    clearHabitPreferences(),
    clearOfflineOperationLog(),
    AsyncStorage.removeItem(OFFLINE_PACK_STORAGE_KEY),
    clearPersistedOnboardingIntent(),
    clearPersistedOnboardingPlacement(),
    clearPersistedLearningDirection(),
    clearMongolianScriptPreference(),
    clearPersistedSession(),
    clearSpeakingAttemptEvents(),
    clearMistakeLedger(),
    AsyncStorage.removeItem(SYNC_STATE_STORAGE_KEY),
    persistSkippedIntent(),
  ]);

  await Promise.all(
    Array.from(
      new Set(
        (["mn_to_en", "en_to_mn"] as const).flatMap((directionId) =>
          getPlayableCourseForDirection(directionId).lessons.map((lesson) => lesson.id)
        )
      )
    ).map(async (lessonId) => {
      await clearPersistedLessonDraft(lessonId);
    })
  );

  setSyncTransportEnabledForTests(null);
  resetSyncHealthDiagnosticsForTests();
};

const ensureAuthSession = async (
  email: string,
  password: string,
  strategy: "managed-only" | "managed-then-mock" | "mock-only" = "managed-only"
): Promise<{ session: AuthSession; created: boolean }> => {
  const credentials = { email, password };
  const tryAdapter = async (
    adapter: ReturnType<typeof createAuthAdapter>
  ): Promise<{ session: AuthSession; created: boolean }> => {
    try {
      const createdSession = await adapter.signUp(credentials);
      return {
        session: createdSession,
        created: true,
      };
    } catch (error) {
      if (!(error instanceof AuthAdapterError) || error.code !== "EMAIL_IN_USE") {
        throw error;
      }
    }

    const existingSession = await adapter.signIn(credentials);
    return {
      session: existingSession,
      created: false,
    };
  };

  if (strategy === "mock-only") {
    return tryAdapter(devAutomationMockAuthAdapter);
  }

  try {
    return await tryAdapter(getAuthAdapter());
  } catch (error) {
    if (
      strategy === "managed-then-mock" &&
      error instanceof AuthAdapterError &&
      (error.code === "NETWORK_ERROR" || error.code === "PROVIDER_UNAVAILABLE")
    ) {
      return tryAdapter(devAutomationMockAuthAdapter);
    }

    throw error;
  }
};

const seedPendingSync = async (input: {
  issue: "transport" | "conflict" | "replay";
  retryCount: number;
  reason: string;
}): Promise<Record<string, unknown>> => {
  const persistedSession = await readPersistedSession();
  const authSession = persistedSession?.auth;

  if (!authSession) {
    throw new Error("Cannot seed pending sync without an authenticated session.");
  }

  const observedAt = new Date().toISOString();
  const nextRetryCount = Math.max(1, input.retryCount);
  const accountState = await readAccountSyncState(authSession.userId);
  const nextAccountState = await persistAccountSyncState(
    authSession.userId,
    {
      ...accountState,
      lastSyncStartedAt: observedAt,
      lastSyncStatus: "pending",
      pending: {
        reason: input.reason,
        trigger: "manual-retry",
        firstQueuedAt: observedAt,
        lastQueuedAt: observedAt,
        retryCount: nextRetryCount,
      },
      lastSyncError: input.reason,
      lastConflictAt:
        input.issue === "conflict" ? observedAt : accountState.lastConflictAt,
      conflictRetryCount:
        input.issue === "conflict"
          ? Math.max(accountState.conflictRetryCount, nextRetryCount)
          : accountState.conflictRetryCount,
    },
    undefined,
    observedAt
  );

  const replayResult =
    input.issue === "replay"
      ? {
          status: "partial" as const,
          attempted: nextRetryCount,
          replayed: 0,
          replayedByType: {
            lesson_progress: 0,
            habit_preferences: 0,
            mistake_event: 0,
            speaking_attempt: 0,
          },
          failed: 1,
          pending: 1,
          failedOperationType: "lesson_progress" as const,
          failedOperationId: `seeded-replay-${observedAt}`,
        }
      : null;

  const diagnostic = await captureSyncHealthDiagnostic({
    userId: authSession.userId,
    trigger: "manual-retry",
    result: {
      status: "pending",
      revision: nextAccountState.revision,
      attempts: nextRetryCount,
      didPull: false,
      didPush: false,
      conflictRetries: input.issue === "conflict" ? nextRetryCount : 0,
    },
    observedAt,
    transportEnabled: true,
    replayResult,
  });

  return {
    userId: authSession.userId,
    issue: input.issue,
    pendingRetryCount: nextRetryCount,
    diagnostic,
  };
};

const buildOverflowProbeManifest = () => {
  return {
    packId: "dev-overflow-probe@v1",
    unitId: "dev-overflow-probe",
    lessonIds: ["lesson-greetings-hello"],
    audioAssetIds: [],
    estimatedSizeBytes: 1024,
    checksum: "dev-overflow-probe",
    version: OFFLINE_PACK_MANIFEST_VERSION,
  };
};

const completeLessonOffline = async (
  lessonId: string,
  attempts: number,
  accuracy: number,
  passed: boolean,
  speakingStatus: "recorded" | "permission_denied" | "unavailable"
): Promise<Record<string, unknown>> => {
  const activeCourse = getPlayableCourseForLessonId(lessonId);
  const lesson = getLessonById(lessonId, activeCourse);
  if (!lesson) {
    throw new Error(`Lesson "${lessonId}" was not found.`);
  }

  const lessonPayload = getCurriculumLessonPayload(lesson);
  const listenExercise = lessonPayload.exercises.find((exercise) => exercise.type === "listen_select");
  const speakingExercise = lessonPayload.exercises.find((exercise) => exercise.type === "speak_repeat");

  if (!listenExercise || !speakingExercise) {
    throw new Error(`Lesson "${lessonId}" does not include the required listen/speak steps.`);
  }

  const beforeLedger = await readProgressionLedger();
  const beforeXp = selectTotalXp(activeCourse, beforeLedger);
  const persistedRecord = await persistLessonProgress({
    lessonId,
    attempts,
    accuracy,
    passed,
  });
  const afterLedger = await readProgressionLedger();
  const afterXp = selectTotalXp(activeCourse, afterLedger);
  const completionSignature = [lessonId, persistedRecord.attempts, persistedRecord.bestAccuracy, passed ? "passed" : "failed"].join(":");

  const speakingAttemptId = buildSpeakingAttemptId(lessonId, speakingExercise.id, 1);
  const speakingCapturedAt = new Date().toISOString();
  const speakingAttempt = await persistSpeakingAttemptEvent(
    {
      attemptId: speakingAttemptId,
      lessonId,
      promptId: speakingExercise.promptKey,
      exerciseId: speakingExercise.id,
      attempt: 1,
      status: speakingStatus,
      band: speakingStatus === "recorded" ? "good" : "improving",
      hintCategory: "clarity",
      reliability: "high",
      source: speakingStatus === "recorded" ? "provider" : "fallback",
      fallbackReason:
        speakingStatus === "recorded"
          ? undefined
          : speakingStatus === "permission_denied"
            ? "permission_denied"
            : "unavailable",
      numericScore: speakingStatus === "recorded" ? 95 : 72,
      hintPolicyKey: speakingExercise.hintPolicyKey,
      recordingUri: null,
      durationMs: null,
    },
    undefined,
    speakingCapturedAt
  );
  await appendOfflineOperation({
    opId: `offline-op:speaking:${speakingAttemptId}`,
    userId: null,
    type: "speaking_attempt",
    payload: {
      event: speakingAttempt.event,
    },
  }, undefined, speakingCapturedAt);

  const mistakeEventId = `${lessonId}:${listenExercise.id}:dev-mistake`;
  const mistakeCapturedAt = new Date().toISOString();
  await persistMistakeEvent(
    {
      eventId: mistakeEventId,
      lessonId,
      exerciseType: listenExercise.type,
      hintKey: "dev.automation.listen.retry",
    },
    undefined,
    mistakeCapturedAt
  );
  await appendOfflineOperation({
    opId: `offline-op:mistake:${mistakeEventId}`,
    userId: null,
    type: "mistake_event",
    payload: {
      eventId: mistakeEventId,
      lessonId,
      exerciseType: listenExercise.type,
      hintKey: "dev.automation.listen.retry",
      capturedAt: mistakeCapturedAt,
    },
  }, undefined, mistakeCapturedAt);

  const progressCapturedAt = new Date().toISOString();
  await appendOfflineOperation({
    opId: `offline-op:progress:${completionSignature}`,
    userId: null,
    type: "lesson_progress",
    payload: {
      lessonId,
      record: persistedRecord,
    },
  }, undefined, progressCapturedAt);

  return {
    lessonId,
    attempts,
    accuracy,
    passed,
    xpDelta: Math.max(0, afterXp - beforeXp),
    totalXp: afterXp,
    record: persistedRecord,
  };
};

export const executeDevAutomationCommand = async (
  command: DevAutomationCommand,
  dependencies: DevAutomationDependencies
): Promise<DevAutomationResult> => {
  const label = getLabel(command);

  switch (command.kind) {
    case "session.ensure-auth": {
      const authResult = await ensureAuthSession(
        command.email,
        command.password,
        command.strategy
      );
      await dependencies.sessionSignIn(authResult.session);
      await resetNavigation({ route: "home" });

      return {
        id: command.id,
        kind: command.kind,
        label,
        status: "ok",
        result: {
          email: authResult.session.email,
          userId: authResult.session.userId,
          created: authResult.created,
          strategy: command.strategy ?? "managed-only",
        },
      };
    }
    case "session.continue-guest": {
      await dependencies.continueAsGuest();
      await resetNavigation({ route: "home" });

      return {
        id: command.id,
        kind: command.kind,
        label,
        status: "ok",
        result: {
          sessionStatus: dependencies.getSessionState().status,
        },
      };
    }
    case "session.sign-out": {
      await dependencies.sessionSignOut();
      await resetNavigation({ route: "home" });

      return {
        id: command.id,
        kind: command.kind,
        label,
        status: "ok",
        result: {
          sessionStatus: dependencies.getSessionState().status,
        },
      };
    }
    case "state.reset-local": {
      if (dependencies.getSessionState().status === "authenticated") {
        await dependencies.sessionSignOut();
      }

      await resetLocalState();
      await resetNavigation({ route: "onboarding" });

      return {
        id: command.id,
        kind: command.kind,
        label,
        status: "ok",
        result: {
          cleared: true,
        },
      };
    }
    case "navigation.reset": {
      await resetNavigation(command.target);

      return {
        id: command.id,
        kind: command.kind,
        label,
        status: "ok",
        result: {
          target: command.target,
        },
      };
    }
    case "navigation.go-back": {
      const didGoBack = await goBackNavigation();

      return {
        id: command.id,
        kind: command.kind,
        label,
        status: "ok",
        result: {
          didGoBack,
          navigationState: navigationRef.getRootState(),
        },
      };
    }
    case "offline.pack.download": {
      const activeCourse = getPlayableCourseForUnitId(command.unitId);
      const manifest = buildOfflinePackManifest({
        course: activeCourse,
        unitId: command.unitId,
      });
      await startOfflinePackDownload(manifest);
      await markOfflinePackDownloaded(manifest.packId, {});

      return {
        id: command.id,
        kind: command.kind,
        label,
        status: "ok",
        result: {
          packId: manifest.packId,
          unitId: command.unitId,
          status: "downloaded",
        },
      };
    }
    case "offline.pack.remove": {
      const activeCourse = getPlayableCourseForUnitId(command.unitId);
      const manifest = buildOfflinePackManifest({
        course: activeCourse,
        unitId: command.unitId,
      });
      await removeOfflinePack(manifest.packId);

      return {
        id: command.id,
        kind: command.kind,
        label,
        status: "ok",
        result: {
          packId: manifest.packId,
          unitId: command.unitId,
          status: "removed",
        },
      };
    }
    case "offline.pack.probe-limit": {
      const manifest = buildOverflowProbeManifest();

      try {
        await startOfflinePackDownload(manifest);
        await removeOfflinePack(manifest.packId);

        return {
          id: command.id,
          kind: command.kind,
          label,
          status: "ok",
          result: {
            rejected: false,
            errorCode: null,
          },
        };
      } catch (error) {
        const errorCode = error instanceof Error ? error.message : "UNKNOWN";
        if (errorCode !== "OFFLINE_PACK_LIMIT_EXCEEDED") {
          throw error;
        }

        return {
          id: command.id,
          kind: command.kind,
          label,
          status: "ok",
          result: {
            rejected: true,
            errorCode,
          },
        };
      }
    }
    case "lesson.complete-offline": {
      const completionResult = await completeLessonOffline(
        command.lessonId,
        command.attempts ?? 1,
        command.accuracy ?? 1,
        command.passed ?? true,
        command.speakingStatus ?? "unavailable"
      );

      return {
        id: command.id,
        kind: command.kind,
        label,
        status: "ok",
        result: completionResult,
      };
    }
    case "habit.reminder.set": {
      const lifecycle = await updateReminderSettings({
        enabled: command.enabled,
        localTime: command.localTime,
      });

      return {
        id: command.id,
        kind: command.kind,
        label,
        status: "ok",
        result: {
          reminder: lifecycle.preferences.reminder,
          permissionState: lifecycle.permissionState,
          status: lifecycle.status,
        },
      };
    }
    case "sync.set-transport": {
      setSyncTransportEnabledForTests(command.enabled);

      return {
        id: command.id,
        kind: command.kind,
        label,
        status: "ok",
        result: {
          enabled: command.enabled,
          effective: isSyncTransportEnabled(),
        },
      };
    }
    case "sync.trigger": {
      const persistedSession = await readPersistedSession();
      const authSession = persistedSession?.auth;
      const syncResult = authSession
        ? await triggerAuthenticatedSync({
            userId: authSession.userId,
            trigger:
              command.trigger === "manual"
                ? "foreground"
                : command.trigger,
          })
        : await triggerPersistedSessionSync(
            command.trigger === "manual" ? "foreground" : command.trigger
          );

      return {
        id: command.id,
        kind: command.kind,
        label,
        status: "ok",
        result: {
          syncResult,
        },
      };
    }
    case "sync.seed-pending": {
      return {
        id: command.id,
        kind: command.kind,
        label,
        status: "ok",
        result: await seedPendingSync({
          issue: command.issue ?? "transport",
          retryCount: command.retryCount ?? 2,
          reason:
            command.reason ??
            (command.issue === "conflict"
              ? "Merge retry required"
              : command.issue === "replay"
                ? "Offline replay requires retry"
                : "Push transport failed"),
        }),
      };
    }
    case "snapshot": {
      return {
        id: command.id,
        kind: command.kind,
        label,
        status: "ok",
        result: {
          route: dependencies.getSessionRoute(),
          stateStatus: dependencies.getSessionState().status,
          snapshot: await getUserSyncSnapshot(),
        },
      };
    }
  }
};

export const logDevAutomationSuccess = (result: DevAutomationResult): void => {
  console.log(`${DEV_AUTOMATION_LOG_PREFIX} ${JSON.stringify(result)}`);
};

export const logDevAutomationFailure = (
  command: DevAutomationCommand,
  error: unknown
): void => {
  console.error(
    `${DEV_AUTOMATION_LOG_PREFIX} ${JSON.stringify({
      id: command.id,
      kind: command.kind,
      label: getLabel(command),
      status: "error",
      error: error instanceof Error ? error.message : "Unknown dev automation error",
    })}`
  );
};
