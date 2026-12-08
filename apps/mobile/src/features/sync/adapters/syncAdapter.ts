import { z } from "zod";
import type { ProgressionLedger } from "../../curriculum/progression/progressionLedger";
import {
  createDefaultHabitPreferences,
  HABIT_PREFERENCES_SCHEMA_VERSION,
  type HabitPreferencesPayload,
} from "../../habits/storage/habitPreferencesStorage";
import {
  createSupabaseAuthenticatedHeaders,
  SupabaseSessionError,
  type SupabaseManagedConfig,
} from "../../session/services/supabaseSession";
import {
  mergeHabitPreferencesPayloads,
  mergeProgressionLedgers,
} from "../merge/mergeResolvers";
import {
  createEmptySharedPersonalizationState,
  normalizeSharedPersonalizationState,
  type SharedPersonalizationState,
} from "../../personalization/storage/sharedPersonalizationState";
import { mergeSharedPersonalizationPayloads } from "../merge/mergeResolvers";

export type SyncAdapterMode = "mock" | "managed";
export type SyncRevision = string | null;

export type SyncStateSnapshot = {
  progression: ProgressionLedger;
  habits: HabitPreferencesPayload;
  personalization: SharedPersonalizationState;
};

export type PullSyncStateInput = {
  userId: string;
  knownRevision?: SyncRevision;
};

export type PushSyncStateInput = {
  userId: string;
  snapshot: SyncStateSnapshot;
  expectedRevision?: SyncRevision;
};

export type LinkGuestStateInput = {
  userId: string;
  guestId: string;
  snapshot: SyncStateSnapshot;
  idempotencyKey: string;
};

export type PullSyncStateResult = SyncStateSnapshot & {
  revision: SyncRevision;
  changed: boolean;
};

export type PushSyncStateResult = SyncStateSnapshot & {
  revision: string;
  applied: true;
};

export type LinkGuestStateResult = SyncStateSnapshot & {
  revision: SyncRevision;
  linked: boolean;
};

export type SyncAdapter = {
  pullState: (input: PullSyncStateInput) => Promise<PullSyncStateResult>;
  pushState: (input: PushSyncStateInput) => Promise<PushSyncStateResult>;
  linkGuestState: (input: LinkGuestStateInput) => Promise<LinkGuestStateResult>;
};

export type SyncAdapterErrorCode =
  | "CONFLICT"
  | "INVALID_PAYLOAD"
  | "NETWORK_ERROR"
  | "PROVIDER_UNAVAILABLE"
  | "UNAUTHORIZED";

export class SyncAdapterError extends Error {
  readonly code: SyncAdapterErrorCode;

  constructor(code: SyncAdapterErrorCode, message: string) {
    super(message);
    this.name = "SyncAdapterError";
    this.code = code;
  }
}

type ManagedSyncConfig = SupabaseManagedConfig;

type MockSyncRecord = {
  revision: SyncRevision;
  revisionNumber: number;
  snapshot: SyncStateSnapshot;
  linkedKeys: Set<string>;
};

export type MockSyncStore = Map<string, MockSyncRecord>;

type CreateSyncAdapterOptions = {
  mode?: SyncAdapterMode;
  managedConfig?: Partial<ManagedSyncConfig>;
  mockStore?: MockSyncStore;
  seedState?: Array<{
    userId: string;
    revision?: SyncRevision;
    snapshot?: Partial<SyncStateSnapshot>;
    linkedKeys?: string[];
  }>;
};

const DAY_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const REMINDER_TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

const isoDateTimeSchema = z.string().datetime({ offset: true });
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
const lessonProgressSchema = z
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
const syncStateSnapshotSchema: z.ZodType<SyncStateSnapshot> = z
  .object({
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
  })
  .strict();

const createDefaultSyncSnapshot = (): SyncStateSnapshot => {
  return {
    progression: {},
    habits: createDefaultHabitPreferences(),
    personalization: createEmptySharedPersonalizationState(),
  };
};

const normalizeSyncSnapshot = (
  snapshot: Partial<SyncStateSnapshot> | SyncStateSnapshot | undefined
): SyncStateSnapshot => {
  const parsed = syncStateSnapshotSchema.safeParse({
    progression: snapshot?.progression ?? {},
    habits: snapshot?.habits ?? createDefaultHabitPreferences(),
    personalization:
      snapshot?.personalization ?? createEmptySharedPersonalizationState(),
  });

  if (!parsed.success) {
    throw new SyncAdapterError(
      "INVALID_PAYLOAD",
      "Sync snapshot is missing required progression or habit fields."
    );
  }

  return {
    ...parsed.data,
    personalization: normalizeSharedPersonalizationState(parsed.data.personalization),
  };
};

const createMockRevision = (revisionNumber: number): string => {
  return `mock-sync-rev-${revisionNumber}`;
};

const createMockRecord = (seed?: Partial<MockSyncRecord>): MockSyncRecord => {
  return {
    revision: seed?.revision ?? null,
    revisionNumber: seed?.revisionNumber ?? 0,
    snapshot: normalizeSyncSnapshot(seed?.snapshot),
    linkedKeys: new Set(seed?.linkedKeys ?? []),
  };
};

const toPullResult = (
  record: MockSyncRecord,
  knownRevision?: SyncRevision
): PullSyncStateResult => {
  const normalizedRevision = knownRevision ?? null;

  return {
    revision: record.revision,
    changed: record.revision !== normalizedRevision,
    progression: record.snapshot.progression,
    habits: record.snapshot.habits,
    personalization: record.snapshot.personalization,
  };
};

const resolveManagedConfig = (
  customConfig?: Partial<ManagedSyncConfig>
): ManagedSyncConfig | null => {
  const baseUrl = customConfig?.baseUrl ?? process.env.EXPO_PUBLIC_SYNC_BASE_URL ?? "";
  const apiKey = customConfig?.apiKey ?? process.env.EXPO_PUBLIC_SYNC_API_KEY ?? "";

  if (!baseUrl || !apiKey) {
    return null;
  }

  return {
    baseUrl,
    apiKey,
  };
};

export const resolveSyncMode = (
  managedConfig: ManagedSyncConfig | null,
  explicitMode?: SyncAdapterMode
): SyncAdapterMode => {
  if (explicitMode) {
    return explicitMode;
  }

  const envMode = process.env.EXPO_PUBLIC_SYNC_MODE?.toLowerCase();

  if (envMode === "managed") {
    return "managed";
  }

  if (envMode === "mock") {
    return "mock";
  }

  return managedConfig ? "managed" : "mock";
};

const createMockSyncAdapter = (
  mockStore?: MockSyncStore,
  seedState?: CreateSyncAdapterOptions["seedState"]
): SyncAdapter => {
  const records = mockStore ?? new Map<string, MockSyncRecord>();

  seedState?.forEach((seed) => {
    const revisionNumber = (() => {
      if (seed.revision?.startsWith("mock-sync-rev-")) {
        const parsed = Number.parseInt(seed.revision.replace("mock-sync-rev-", ""), 10);
        return Number.isFinite(parsed) ? parsed : 0;
      }

      return 0;
    })();

    records.set(
      seed.userId,
      createMockRecord({
        revision: seed.revision ?? null,
        revisionNumber,
        snapshot: normalizeSyncSnapshot(seed.snapshot),
        linkedKeys: new Set(seed.linkedKeys ?? []),
      })
    );
  });

  const getRecord = (userId: string): MockSyncRecord => {
    return records.get(userId) ?? createMockRecord();
  };

  return {
    async pullState(input) {
      return toPullResult(getRecord(input.userId), input.knownRevision);
    },
    async pushState(input) {
      const currentRecord = getRecord(input.userId);
      const expectedRevision = input.expectedRevision ?? null;

      if (currentRecord.revision !== expectedRevision) {
        throw new SyncAdapterError(
          "CONFLICT",
          "Mock sync adapter rejected push due to a revision conflict."
        );
      }

      const nextRevisionNumber = currentRecord.revisionNumber + 1;
      const nextRecord: MockSyncRecord = {
        revision: createMockRevision(nextRevisionNumber),
        revisionNumber: nextRevisionNumber,
        snapshot: normalizeSyncSnapshot(input.snapshot),
        linkedKeys: currentRecord.linkedKeys,
      };

      records.set(input.userId, nextRecord);

      return {
        revision: nextRecord.revision ?? createMockRevision(nextRevisionNumber),
        applied: true,
        progression: nextRecord.snapshot.progression,
        habits: nextRecord.snapshot.habits,
        personalization: nextRecord.snapshot.personalization,
      };
    },
    async linkGuestState(input) {
      const currentRecord = getRecord(input.userId);
      const linkKey = `${input.guestId}:${input.idempotencyKey}`;

      if (currentRecord.linkedKeys.has(linkKey)) {
        return {
          revision: currentRecord.revision,
          linked: false,
          progression: currentRecord.snapshot.progression,
          habits: currentRecord.snapshot.habits,
          personalization: currentRecord.snapshot.personalization,
        };
      }

      const normalizedSnapshot = normalizeSyncSnapshot(input.snapshot);
      const nextRevisionNumber = currentRecord.revisionNumber + 1;
      const nextRecord: MockSyncRecord = {
        revision: createMockRevision(nextRevisionNumber),
        revisionNumber: nextRevisionNumber,
        snapshot: {
          progression: mergeProgressionLedgers(
            currentRecord.snapshot.progression,
            normalizedSnapshot.progression
          ),
          habits: mergeHabitPreferencesPayloads(
            currentRecord.snapshot.habits,
            normalizedSnapshot.habits
          ),
          personalization: mergeSharedPersonalizationPayloads(
            currentRecord.snapshot.personalization,
            normalizedSnapshot.personalization
          ),
        },
        linkedKeys: new Set([...currentRecord.linkedKeys, linkKey]),
      };

      records.set(input.userId, nextRecord);

      return {
        revision: nextRecord.revision,
        linked: true,
        progression: nextRecord.snapshot.progression,
        habits: nextRecord.snapshot.habits,
        personalization: nextRecord.snapshot.personalization,
      };
    },
  };
};

type ManagedSyncResponse = {
  revision?: string | number | null;
  progression?: ProgressionLedger;
  habits?: HabitPreferencesPayload;
  personalization?: SharedPersonalizationState;
  linked?: boolean;
  applied?: boolean;
  code?: string | null;
};

const normalizeManagedResponseCode = (value: unknown): SyncAdapterErrorCode | null => {
  if (typeof value !== "string") {
    return null;
  }

  const normalized = value.trim().toUpperCase();

  if (
    normalized === "CONFLICT" ||
    normalized === "INVALID_PAYLOAD" ||
    normalized === "NETWORK_ERROR" ||
    normalized === "PROVIDER_UNAVAILABLE" ||
    normalized === "UNAUTHORIZED"
  ) {
    return normalized;
  }

  return null;
};

const normalizeManagedRevision = (value: ManagedSyncResponse["revision"]): SyncRevision => {
  if (value === null || value === undefined) {
    return null;
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }

  if (typeof value === "string" && value.trim().length > 0) {
    return value.trim();
  }

  throw new SyncAdapterError(
    "INVALID_PAYLOAD",
    "Managed sync provider returned an invalid revision value."
  );
};

const parseManagedRevisionNumber = (revision: SyncRevision): number | null => {
  if (revision === null) {
    return null;
  }

  const parsed = Number.parseInt(revision, 10);

  if (!Number.isSafeInteger(parsed) || String(parsed) !== revision) {
    throw new SyncAdapterError(
      "INVALID_PAYLOAD",
      "Managed sync revisions must be integer strings when using Supabase."
    );
  }

  return parsed;
};

const parseManagedSyncResponse = (
  payload: ManagedSyncResponse | null
): SyncStateSnapshot & { revision: SyncRevision } => {
  const parsed = syncStateSnapshotSchema.safeParse({
    progression: payload?.progression ?? {},
    habits: payload?.habits ?? createDefaultHabitPreferences(),
    personalization: payload?.personalization ?? createEmptySharedPersonalizationState(),
  });

  if (!parsed.success) {
    throw new SyncAdapterError(
      "INVALID_PAYLOAD",
      "Managed sync provider returned an invalid sync payload."
    );
  }

  return {
    revision: normalizeManagedRevision(payload?.revision),
    progression: parsed.data.progression,
    habits: parsed.data.habits,
    personalization: normalizeSharedPersonalizationState(parsed.data.personalization),
  };
};

const createManagedSyncAdapter = (config: ManagedSyncConfig): SyncAdapter => {
  const requestSync = async (
    rpcName: "pull_sync_state" | "push_sync_state" | "link_guest_state",
    userId: string,
    body?: Record<string, unknown>
  ): Promise<ManagedSyncResponse> => {
    try {
      const headers = await createSupabaseAuthenticatedHeaders(config, userId);
      const response = await fetch(
        `${config.baseUrl.replace(/\/$/, "")}/rest/v1/rpc/${rpcName}`,
        {
          method: "POST",
          headers,
          body: JSON.stringify(body ?? {}),
        }
      );
      const payload = (await response.json().catch(() => null)) as ManagedSyncResponse | null;

      if (!response.ok) {
        const code = normalizeManagedResponseCode(payload?.code);

        if (response.status === 401 || response.status === 403 || code === "UNAUTHORIZED") {
          throw new SyncAdapterError("UNAUTHORIZED", "Managed sync provider rejected credentials.");
        }

        if (response.status === 409 || code === "CONFLICT") {
          throw new SyncAdapterError("CONFLICT", "Managed sync provider reported a revision conflict.");
        }

        if (response.status === 400 || response.status === 422 || code === "INVALID_PAYLOAD") {
          throw new SyncAdapterError(
            "INVALID_PAYLOAD",
            "Managed sync provider rejected the sync payload."
          );
        }

        if (response.status >= 500) {
          throw new SyncAdapterError(
            "NETWORK_ERROR",
            "Managed sync provider failed while processing the sync request."
          );
        }

        throw new SyncAdapterError(
          "PROVIDER_UNAVAILABLE",
          "Managed sync provider could not process the sync request."
        );
      }

      const responseCode = normalizeManagedResponseCode(payload?.code);

      if (responseCode) {
        if (responseCode === "UNAUTHORIZED") {
          throw new SyncAdapterError("UNAUTHORIZED", "Managed sync provider rejected credentials.");
        }

        if (responseCode === "CONFLICT") {
          throw new SyncAdapterError("CONFLICT", "Managed sync provider reported a revision conflict.");
        }

        if (responseCode === "INVALID_PAYLOAD") {
          throw new SyncAdapterError(
            "INVALID_PAYLOAD",
            "Managed sync provider rejected the sync payload."
          );
        }

        if (responseCode === "NETWORK_ERROR") {
          throw new SyncAdapterError(
            "NETWORK_ERROR",
            "Managed sync provider failed while processing the sync request."
          );
        }

        throw new SyncAdapterError(
          "PROVIDER_UNAVAILABLE",
          "Managed sync provider could not process the sync request."
        );
      }

      return payload ?? {};
    } catch (error) {
      if (error instanceof SyncAdapterError) {
        throw error;
      }

      if (error instanceof SupabaseSessionError) {
        if (error.code === "UNAUTHORIZED") {
          throw new SyncAdapterError("UNAUTHORIZED", error.message);
        }

        if (error.code === "PROVIDER_UNAVAILABLE") {
          throw new SyncAdapterError("PROVIDER_UNAVAILABLE", error.message);
        }

        throw new SyncAdapterError("NETWORK_ERROR", error.message);
      }

      throw new SyncAdapterError(
        "NETWORK_ERROR",
        "Managed sync request failed due to a network issue."
      );
    }
  };

  return {
    async pullState(input) {
      const payload = await requestSync("pull_sync_state", input.userId);
      const parsed = parseManagedSyncResponse(payload);

      return {
        ...parsed,
        changed: parsed.revision !== (input.knownRevision ?? null),
      };
    },
    async pushState(input) {
      const payload = await requestSync("push_sync_state", input.userId, {
        p_expected_revision: parseManagedRevisionNumber(input.expectedRevision ?? null),
        p_progression: input.snapshot.progression,
        p_habits: input.snapshot.habits,
        p_personalization: input.snapshot.personalization,
      });
      const parsed = parseManagedSyncResponse(payload);

      if (!parsed.revision) {
        throw new SyncAdapterError(
          "INVALID_PAYLOAD",
          "Managed sync provider did not return an updated revision."
        );
      }

      return {
        ...parsed,
        revision: parsed.revision,
        applied: true,
      };
    },
    async linkGuestState(input) {
      const payload = await requestSync("link_guest_state", input.userId, {
        p_guest_id: input.guestId,
        p_idempotency_key: input.idempotencyKey,
        p_progression: input.snapshot.progression,
        p_habits: input.snapshot.habits,
        p_personalization: input.snapshot.personalization,
      });
      const parsed = parseManagedSyncResponse(payload);

      return {
        ...parsed,
        linked: payload.linked === true,
      };
    },
  };
};

let adapterSingleton: SyncAdapter | null = null;

export const createSyncAdapter = (options: CreateSyncAdapterOptions = {}): SyncAdapter => {
  const managedConfig = resolveManagedConfig(options.managedConfig);
  const mode = resolveSyncMode(managedConfig, options.mode);

  if (mode === "managed") {
    if (!managedConfig) {
      throw new SyncAdapterError(
        "PROVIDER_UNAVAILABLE",
        "Managed sync mode requires EXPO_PUBLIC_SYNC_BASE_URL and EXPO_PUBLIC_SYNC_API_KEY."
      );
    }

    return createManagedSyncAdapter(managedConfig);
  }

  return createMockSyncAdapter(options.mockStore, options.seedState);
};

export const getSyncAdapter = (): SyncAdapter => {
  if (!adapterSingleton) {
    adapterSingleton = createSyncAdapter();
  }

  return adapterSingleton;
};

export const resetSyncAdapterForTests = (): void => {
  adapterSingleton = null;
};

export const createEmptySyncSnapshot = (): SyncStateSnapshot => {
  return createDefaultSyncSnapshot();
};
