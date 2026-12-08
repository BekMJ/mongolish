import AsyncStorage from "@react-native-async-storage/async-storage";
import { z } from "zod";
import type {
  LessonProgressionRecord,
  ProgressionLedger,
} from "../../curriculum/progression/progressionLedger";
import {
  createDefaultHabitPreferences,
  HABIT_PREFERENCES_SCHEMA_VERSION,
  type HabitPreferencesPayload,
} from "../../habits/storage/habitPreferencesStorage";
import {
  createEmptySharedPersonalizationState,
  normalizeSharedPersonalizationState,
  type SharedPersonalizationState,
} from "../../personalization/storage/sharedPersonalizationState";
import type { SyncRevision } from "../adapters/syncAdapter";

export const SYNC_STATE_STORAGE_KEY = "nomadlingo.sync.state.v1";
export const SYNC_STATE_SCHEMA_VERSION = 2;

export type SyncStateStorage = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
};

export type GuestMergePendingState = {
  guestId: string;
  reason: string;
  firstFailedAt: string;
  lastFailedAt: string;
  retryCount: number;
};

export type PendingSyncState = {
  reason: string;
  trigger: string;
  firstQueuedAt: string;
  lastQueuedAt: string;
  retryCount: number;
};

export type SyncStatus = "idle" | "success" | "pending";

export type AccountSyncState = {
  linkedGuestIds: string[];
  mergePending: GuestMergePendingState | null;
  lastMergeStartedAt: string | null;
  lastMergeCompletedAt: string | null;
  progression: ProgressionLedger;
  habits: HabitPreferencesPayload;
  personalization: SharedPersonalizationState;
  revision: SyncRevision;
  lastSyncStartedAt: string | null;
  lastSyncAt: string | null;
  lastSyncStatus: SyncStatus;
  pending: PendingSyncState | null;
  lastSyncError: string | null;
  lastConflictAt: string | null;
  conflictRetryCount: number;
};

export type SyncStatePayload = {
  version: typeof SYNC_STATE_SCHEMA_VERSION;
  accounts: Record<string, AccountSyncState>;
  updatedAt: string;
};

type LegacyAccountSyncState = {
  linkedGuestIds: string[];
  mergePending: GuestMergePendingState | null;
  lastMergeStartedAt: string | null;
  lastMergeCompletedAt: string | null;
  progression: ProgressionLedger;
  habits: HabitPreferencesPayload;
};

type LegacySyncStatePayload = {
  version: 1;
  accounts: Record<string, LegacyAccountSyncState>;
  updatedAt: string;
};

type RecordSuccessfulGuestLinkInput = {
  userId: string;
  guestId: string;
  progression: ProgressionLedger;
  habits: HabitPreferencesPayload;
  personalization: SharedPersonalizationState;
  revision?: SyncRevision;
  startedAt: string;
  completedAt?: string;
};

type RecordGuestMergeFailureInput = {
  userId: string;
  guestId: string;
  reason: string;
  startedAt: string;
  failedAt?: string;
};

type RecordSuccessfulSyncInput = {
  userId: string;
  revision: SyncRevision;
  progression: ProgressionLedger;
  habits: HabitPreferencesPayload;
  personalization: SharedPersonalizationState;
  startedAt: string;
  completedAt?: string;
};

type RecordPendingSyncInput = {
  userId: string;
  revision?: SyncRevision;
  progression?: ProgressionLedger;
  habits?: HabitPreferencesPayload;
  personalization?: SharedPersonalizationState;
  trigger: string;
  reason: string;
  startedAt: string;
  queuedAt?: string;
  isConflict?: boolean;
};

const DAY_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const REMINDER_TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

const defaultStorage: SyncStateStorage = AsyncStorage;
const ISO_EPOCH = new Date(0).toISOString();

const isoDateTimeSchema = z.string().datetime({ offset: true });
const optionalIsoDateTimeSchema = isoDateTimeSchema.nullable();
const itemReviewStateSchema = z
  .object({
    itemId: z.string().min(1),
    skillDimension: z.enum(["vocabulary", "grammar", "listening", "speaking", "writing", "conversation"]),
    lastSeenAt: z.string().min(1),
    attempts: z.number().int().nonnegative(),
    correctCount: z.number().int().nonnegative(),
    mistakeCount: z.number().int().nonnegative(),
    strength: z.number().min(0).max(1),
    dueAt: z.string().min(1),
  })
  .strict();
const lessonProgressSchema: z.ZodType<LessonProgressionRecord> = z
  .object({
    attempts: z.number().int().nonnegative(),
    bestAccuracy: z.number().min(0).max(1),
    passed: z.boolean(),
    completedAt: z.string(),
    xpEarned: z.number().int().nonnegative().optional(),
    gemsEarned: z.number().int().nonnegative().optional(),
    heartsUsed: z.number().int().nonnegative().optional(),
    checkpointPassed: z.boolean().optional(),
    itemMistakes: z.record(z.string(), z.number().int().nonnegative()).optional(),
    itemLastSeenAt: z.record(z.string(), z.string()).optional(),
    itemStrength: z.record(z.string(), z.number().min(0).max(1)).optional(),
    itemReviewState: z.record(z.string(), itemReviewStateSchema).optional(),
  })
  .strict();
const progressionLedgerSchema: z.ZodType<ProgressionLedger> = z.record(
  z.string(),
  lessonProgressSchema
);
const dayKeySchema = z.string().regex(DAY_KEY_PATTERN);
const habitPayloadSchema: z.ZodType<HabitPreferencesPayload> = z
  .object({
    version: z.literal(HABIT_PREFERENCES_SCHEMA_VERSION),
    goal: z
      .object({
        activeLessonsPerDay: z.number().int().min(1).max(5),
        activeEffectiveFromDayKey: dayKeySchema.nullable(),
        pendingLessonsPerDay: z.number().int().min(1).max(5).nullable(),
        pendingEffectiveFromDayKey: dayKeySchema.nullable(),
      })
      .strict(),
    streak: z
      .object({
        currentStreak: z.number().int().nonnegative(),
        longestStreak: z.number().int().nonnegative(),
        lastAchievedDayKey: dayKeySchema.nullable(),
        lastEvaluatedDayKey: dayKeySchema.nullable(),
      })
      .strict(),
    reminder: z
      .object({
        enabled: z.boolean(),
        localTime: z.string().regex(REMINDER_TIME_PATTERN),
        timezone: z.string().min(1).nullable(),
        lastScheduledNotificationId: z.string().min(1).nullable(),
      })
      .strict(),
    updatedAt: isoDateTimeSchema,
  })
  .strict();
const guestMergePendingStateSchema: z.ZodType<GuestMergePendingState> = z
  .object({
    guestId: z.string().min(1),
    reason: z.string().min(1),
    firstFailedAt: isoDateTimeSchema,
    lastFailedAt: isoDateTimeSchema,
    retryCount: z.number().int().positive(),
  })
  .strict();
const pendingSyncStateSchema: z.ZodType<PendingSyncState> = z
  .object({
    reason: z.string().min(1),
    trigger: z.string().min(1),
    firstQueuedAt: isoDateTimeSchema,
    lastQueuedAt: isoDateTimeSchema,
    retryCount: z.number().int().positive(),
  })
  .strict();
const syncStatusSchema = z.enum(["idle", "success", "pending"]);
const legacyAccountSyncStateSchema: z.ZodType<LegacyAccountSyncState> = z
  .object({
    linkedGuestIds: z.array(z.string().min(1)),
    mergePending: guestMergePendingStateSchema.nullable(),
    lastMergeStartedAt: optionalIsoDateTimeSchema,
    lastMergeCompletedAt: optionalIsoDateTimeSchema,
    progression: progressionLedgerSchema,
    habits: habitPayloadSchema,
  })
  .strict();
const accountSyncStateSchema: z.ZodType<AccountSyncState> = z
  .object({
    linkedGuestIds: z.array(z.string().min(1)),
    mergePending: guestMergePendingStateSchema.nullable(),
    lastMergeStartedAt: optionalIsoDateTimeSchema,
    lastMergeCompletedAt: optionalIsoDateTimeSchema,
    progression: progressionLedgerSchema,
    habits: habitPayloadSchema,
    personalization: z.custom<SharedPersonalizationState>((value) => {
      try {
        normalizeSharedPersonalizationState(value as SharedPersonalizationState);
        return true;
      } catch {
        return false;
      }
    }),
    revision: z.string().min(1).nullable(),
    lastSyncStartedAt: optionalIsoDateTimeSchema,
    lastSyncAt: optionalIsoDateTimeSchema,
    lastSyncStatus: syncStatusSchema,
    pending: pendingSyncStateSchema.nullable(),
    lastSyncError: z.string().min(1).nullable(),
    lastConflictAt: optionalIsoDateTimeSchema,
    conflictRetryCount: z.number().int().nonnegative(),
  })
  .strict();
const legacySyncStatePayloadSchema: z.ZodType<LegacySyncStatePayload> = z
  .object({
    version: z.literal(1),
    accounts: z.record(z.string(), legacyAccountSyncStateSchema),
    updatedAt: isoDateTimeSchema,
  })
  .strict();
const syncStatePayloadSchema: z.ZodType<SyncStatePayload> = z
  .object({
    version: z.literal(SYNC_STATE_SCHEMA_VERSION),
    accounts: z.record(z.string(), accountSyncStateSchema),
    updatedAt: isoDateTimeSchema,
  })
  .strict();

const sortUniqueStrings = (values: string[]): string[] => {
  return Array.from(new Set(values)).sort((left, right) => left.localeCompare(right));
};

export const createDefaultAccountSyncState = (): AccountSyncState => {
  return {
    linkedGuestIds: [],
    mergePending: null,
    lastMergeStartedAt: null,
    lastMergeCompletedAt: null,
    progression: {},
    habits: createDefaultHabitPreferences(),
    personalization: createEmptySharedPersonalizationState(),
    revision: null,
    lastSyncStartedAt: null,
    lastSyncAt: null,
    lastSyncStatus: "idle",
    pending: null,
    lastSyncError: null,
    lastConflictAt: null,
    conflictRetryCount: 0,
  };
};

const createDefaultSyncState = (): SyncStatePayload => {
  return {
    version: SYNC_STATE_SCHEMA_VERSION,
    accounts: {},
    updatedAt: ISO_EPOCH,
  };
};

const normalizeAccountSyncState = (input: AccountSyncState): AccountSyncState => {
  return accountSyncStateSchema.parse({
    ...createDefaultAccountSyncState(),
    ...input,
    linkedGuestIds: sortUniqueStrings(input.linkedGuestIds),
    personalization: normalizeSharedPersonalizationState(input.personalization),
  });
};

const migrateLegacyAccountState = (input: LegacyAccountSyncState): AccountSyncState => {
  return normalizeAccountSyncState({
    ...createDefaultAccountSyncState(),
    ...input,
  });
};

const parseSyncStatePayload = (input: unknown): SyncStatePayload => {
  const current = syncStatePayloadSchema.safeParse(input);

  if (current.success) {
    return current.data;
  }

  const legacy = legacySyncStatePayloadSchema.safeParse(input);

  if (legacy.success) {
    return {
      version: SYNC_STATE_SCHEMA_VERSION,
      accounts: Object.fromEntries(
        Object.entries(legacy.data.accounts).map(([userId, accountState]) => {
          return [userId, migrateLegacyAccountState(accountState)];
        })
      ),
      updatedAt: legacy.data.updatedAt,
    };
  }

  throw new Error("Invalid sync state payload");
};

const writeSyncState = async (
  payload: SyncStatePayload,
  storage: SyncStateStorage
): Promise<void> => {
  const normalizedPayload = syncStatePayloadSchema.parse(payload);
  await storage.setItem(SYNC_STATE_STORAGE_KEY, JSON.stringify(normalizedPayload));
};

export async function readSyncState(
  storage: SyncStateStorage = defaultStorage
): Promise<SyncStatePayload> {
  const rawPayload = await storage.getItem(SYNC_STATE_STORAGE_KEY);

  if (!rawPayload) {
    return createDefaultSyncState();
  }

  try {
    return parseSyncStatePayload(JSON.parse(rawPayload));
  } catch (_error) {
    await storage.removeItem(SYNC_STATE_STORAGE_KEY);
    return createDefaultSyncState();
  }
}

export async function readAccountSyncState(
  userId: string,
  storage: SyncStateStorage = defaultStorage
): Promise<AccountSyncState> {
  const syncState = await readSyncState(storage);
  return syncState.accounts[userId] ?? createDefaultAccountSyncState();
}

export async function persistAccountSyncState(
  userId: string,
  accountState: AccountSyncState,
  storage: SyncStateStorage = defaultStorage,
  updatedAt = new Date().toISOString()
): Promise<AccountSyncState> {
  const currentSyncState = await readSyncState(storage);
  const normalizedAccountState = normalizeAccountSyncState(accountState);
  const nextSyncState = syncStatePayloadSchema.parse({
    version: SYNC_STATE_SCHEMA_VERSION,
    accounts: {
      ...currentSyncState.accounts,
      [userId]: normalizedAccountState,
    },
    updatedAt,
  });

  await writeSyncState(nextSyncState, storage);
  return normalizedAccountState;
}

export async function recordSuccessfulGuestLink(
  input: RecordSuccessfulGuestLinkInput,
  storage: SyncStateStorage = defaultStorage
): Promise<AccountSyncState> {
  const currentAccountState = await readAccountSyncState(input.userId, storage);
  const completedAt = input.completedAt ?? new Date().toISOString();

  return persistAccountSyncState(
    input.userId,
    {
      ...currentAccountState,
      linkedGuestIds: [...currentAccountState.linkedGuestIds, input.guestId],
      mergePending: null,
      lastMergeStartedAt: input.startedAt,
      lastMergeCompletedAt: completedAt,
      progression: input.progression,
      habits: input.habits,
      personalization: input.personalization,
      revision: input.revision ?? currentAccountState.revision,
      lastSyncStatus: "success",
      lastSyncAt: completedAt,
      lastSyncStartedAt: input.startedAt,
      pending: null,
      lastSyncError: null,
    },
    storage,
    completedAt
  );
}

export async function recordGuestMergeFailure(
  input: RecordGuestMergeFailureInput,
  storage: SyncStateStorage = defaultStorage
): Promise<AccountSyncState> {
  const currentAccountState = await readAccountSyncState(input.userId, storage);
  const failedAt = input.failedAt ?? new Date().toISOString();
  const existingPending =
    currentAccountState.mergePending?.guestId === input.guestId
      ? currentAccountState.mergePending
      : null;

  return persistAccountSyncState(
    input.userId,
    {
      ...currentAccountState,
      mergePending: {
        guestId: input.guestId,
        reason: input.reason,
        firstFailedAt: existingPending?.firstFailedAt ?? failedAt,
        lastFailedAt: failedAt,
        retryCount: (existingPending?.retryCount ?? 0) + 1,
      },
      lastMergeStartedAt: input.startedAt,
    },
    storage,
    failedAt
  );
}

export async function recordSuccessfulSync(
  input: RecordSuccessfulSyncInput,
  storage: SyncStateStorage = defaultStorage
): Promise<AccountSyncState> {
  const currentAccountState = await readAccountSyncState(input.userId, storage);
  const completedAt = input.completedAt ?? new Date().toISOString();

  return persistAccountSyncState(
    input.userId,
    {
      ...currentAccountState,
      progression: input.progression,
      habits: input.habits,
      personalization: input.personalization,
      revision: input.revision ?? currentAccountState.revision,
      lastSyncStartedAt: input.startedAt,
      lastSyncAt: completedAt,
      lastSyncStatus: "success",
      pending: null,
      lastSyncError: null,
      lastConflictAt: null,
      conflictRetryCount: 0,
    },
    storage,
    completedAt
  );
}

export async function recordPendingSync(
  input: RecordPendingSyncInput,
  storage: SyncStateStorage = defaultStorage
): Promise<AccountSyncState> {
  const currentAccountState = await readAccountSyncState(input.userId, storage);
  const queuedAt = input.queuedAt ?? new Date().toISOString();
  const existingPending =
    currentAccountState.pending?.trigger === input.trigger ? currentAccountState.pending : null;

  return persistAccountSyncState(
    input.userId,
    {
      ...currentAccountState,
      progression: input.progression ?? currentAccountState.progression,
      habits: input.habits ?? currentAccountState.habits,
      personalization:
        input.personalization ?? currentAccountState.personalization,
      revision:
        input.revision === undefined ? currentAccountState.revision : input.revision,
      lastSyncStartedAt: input.startedAt,
      lastSyncStatus: "pending",
      pending: {
        reason: input.reason,
        trigger: input.trigger,
        firstQueuedAt: existingPending?.firstQueuedAt ?? queuedAt,
        lastQueuedAt: queuedAt,
        retryCount: (existingPending?.retryCount ?? 0) + 1,
      },
      lastSyncError: input.reason,
      lastConflictAt: input.isConflict ? queuedAt : currentAccountState.lastConflictAt,
      conflictRetryCount:
        input.isConflict
          ? currentAccountState.conflictRetryCount + 1
          : currentAccountState.conflictRetryCount,
    },
    storage,
    queuedAt
  );
}
