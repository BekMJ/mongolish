import AsyncStorage from "@react-native-async-storage/async-storage";

export const PROGRESSION_LEDGER_STORAGE_KEY = "nomadlingo.progression.ledger.v1";

export type ReviewSkillDimension = "vocabulary" | "grammar" | "listening" | "speaking" | "writing" | "conversation";

export type ItemReviewState = {
  itemId: string;
  skillDimension: ReviewSkillDimension;
  lastSeenAt: string;
  attempts: number;
  correctCount: number;
  mistakeCount: number;
  strength: number;
  dueAt: string;
};

export type LessonProgressionRecord = {
  attempts: number;
  bestAccuracy: number;
  passed: boolean;
  completedAt: string;
  xpEarned?: number;
  gemsEarned?: number;
  heartsUsed?: number;
  checkpointPassed?: boolean;
  itemMistakes?: Record<string, number>;
  itemLastSeenAt?: Record<string, string>;
  itemStrength?: Record<string, number>;
  itemReviewState?: Record<string, ItemReviewState>;
};

export type ProgressionLedger = Partial<Record<string, LessonProgressionRecord>>;

export type ProgressionLedgerStorage = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
};

type PersistLessonProgressInput = {
  lessonId: string;
  attempts: number;
  accuracy: number;
  passed: boolean;
  rewardProfile?: {
    baseXp: number;
    bonusXp: number;
    gems: number;
    chestEligible: boolean;
  };
  introducedItemIds?: string[];
  reviewItemIds?: string[];
  mistakeItemIds?: string[];
  heartsUsed?: number;
  isCheckpoint?: boolean;
};

type PersistLessonProgressSnapshotInput = {
  lessonId: string;
  record: LessonProgressionRecord;
};

const defaultStorage: ProgressionLedgerStorage = AsyncStorage;

const clampAccuracy = (accuracy: number): number => {
  if (Number.isNaN(accuracy) || !Number.isFinite(accuracy)) {
    return 0;
  }

  return Math.max(0, Math.min(1, accuracy));
};

const normalizeAttempts = (attempts: number): number => {
  if (Number.isNaN(attempts) || !Number.isFinite(attempts) || attempts < 0) {
    return 0;
  }

  return Math.round(attempts);
};

const normalizeCount = (value: number | undefined): number => {
  if (!Number.isFinite(value ?? 0) || Number.isNaN(value ?? 0) || (value ?? 0) < 0) {
    return 0;
  }

  return Math.round(value ?? 0);
};

const normalizeStringRecord = (value: unknown): Record<string, string> => {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }

  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>).filter(
      (entry): entry is [string, string] => typeof entry[1] === "string"
    )
  );
};

const normalizeNumberRecord = (value: unknown): Record<string, number> => {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }

  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>).map(([key, child]) => [
      key,
      normalizeCount(typeof child === "number" ? child : 0),
    ])
  );
};

const normalizeReviewSkillDimension = (value: unknown): ReviewSkillDimension => {
  return value === "grammar" ||
    value === "listening" ||
    value === "speaking" ||
    value === "writing" ||
    value === "conversation"
    ? value
    : "vocabulary";
};

const inferReviewSkillDimension = (itemId: string): ReviewSkillDimension => {
  if (itemId.includes("grammar")) return "grammar";
  if (itemId.includes("listen")) return "listening";
  if (itemId.includes("speak")) return "speaking";
  if (itemId.includes("writing")) return "writing";
  if (itemId.includes("conversation")) return "conversation";
  return "vocabulary";
};

const nextDueAt = (completedAt: string, strength: number): string => {
  const dueDate = new Date(completedAt);
  const intervalDays = strength >= 0.85 ? 7 : strength >= 0.65 ? 3 : 1;
  dueDate.setDate(dueDate.getDate() + intervalDays);
  return dueDate.toISOString();
};

const normalizeItemReviewStateRecord = (value: unknown): Record<string, ItemReviewState> => {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }

  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>).flatMap(([itemId, rawState]) => {
      if (!rawState || typeof rawState !== "object" || Array.isArray(rawState)) {
        return [];
      }

      const state = rawState as Partial<ItemReviewState>;
      if (typeof state.lastSeenAt !== "string" || typeof state.dueAt !== "string") {
        return [];
      }

      return [[
        itemId,
        {
          itemId,
          skillDimension: normalizeReviewSkillDimension(state.skillDimension),
          lastSeenAt: state.lastSeenAt,
          attempts: normalizeAttempts(state.attempts ?? 0),
          correctCount: normalizeCount(state.correctCount),
          mistakeCount: normalizeCount(state.mistakeCount),
          strength: clampAccuracy(state.strength ?? 0),
          dueAt: state.dueAt,
        },
      ] as const];
    })
  );
};

const hasOwn = (value: object, key: string): boolean => Object.prototype.hasOwnProperty.call(value, key);

const createDefaultItemStrength = (
  itemIds: string[],
  accuracy: number,
  current: Record<string, number> = {}
): Record<string, number> => {
  const next = { ...current };

  itemIds.forEach((itemId) => {
    next[itemId] = Math.max(next[itemId] ?? 0, clampAccuracy(accuracy));
  });

  return next;
};

const parseLedger = (rawLedger: string | null): ProgressionLedger => {
  if (!rawLedger) {
    return {};
  }

  try {
    const parsed = JSON.parse(rawLedger) as Record<string, LessonProgressionRecord>;

    if (!parsed || typeof parsed !== "object") {
      return {};
    }

    const normalizedEntries = Object.entries(parsed).flatMap(([lessonId, value]) => {
      if (!value || typeof value !== "object") {
        return [];
      }

      if (typeof value.completedAt !== "string") {
        return [];
      }

      const normalizedRecord: LessonProgressionRecord = {
        attempts: normalizeAttempts(value.attempts),
        bestAccuracy: clampAccuracy(value.bestAccuracy),
        passed: value.passed === true,
        completedAt: value.completedAt,
      };

      if (hasOwn(value, "xpEarned")) {
        normalizedRecord.xpEarned = normalizeCount((value as Partial<LessonProgressionRecord>).xpEarned);
      }
      if (hasOwn(value, "gemsEarned")) {
        normalizedRecord.gemsEarned = normalizeCount((value as Partial<LessonProgressionRecord>).gemsEarned);
      }
      if (hasOwn(value, "heartsUsed")) {
        normalizedRecord.heartsUsed = normalizeCount((value as Partial<LessonProgressionRecord>).heartsUsed);
      }
      if (hasOwn(value, "checkpointPassed")) {
        normalizedRecord.checkpointPassed = (value as Partial<LessonProgressionRecord>).checkpointPassed === true;
      }
      if (hasOwn(value, "itemMistakes")) {
        normalizedRecord.itemMistakes = normalizeNumberRecord((value as Partial<LessonProgressionRecord>).itemMistakes);
      }
      if (hasOwn(value, "itemLastSeenAt")) {
        normalizedRecord.itemLastSeenAt = normalizeStringRecord((value as Partial<LessonProgressionRecord>).itemLastSeenAt);
      }
      if (hasOwn(value, "itemStrength")) {
        normalizedRecord.itemStrength = normalizeNumberRecord((value as Partial<LessonProgressionRecord>).itemStrength);
      }
      if (hasOwn(value, "itemReviewState")) {
        normalizedRecord.itemReviewState = normalizeItemReviewStateRecord((value as Partial<LessonProgressionRecord>).itemReviewState);
      }

      return [[lessonId, normalizedRecord] as const];
    });

    return Object.fromEntries(normalizedEntries);
  } catch (_error) {
    return {};
  }
};

export const readProgressionLedger = async (
  storage: ProgressionLedgerStorage = defaultStorage
): Promise<ProgressionLedger> => {
  const rawLedger = await storage.getItem(PROGRESSION_LEDGER_STORAGE_KEY);
  return parseLedger(rawLedger);
};

export const persistLessonProgress = async (
  input: PersistLessonProgressInput,
  storage: ProgressionLedgerStorage = defaultStorage,
  completedAt = new Date().toISOString()
): Promise<LessonProgressionRecord> => {
  const normalizedAttempts = normalizeAttempts(input.attempts);
  const normalizedAccuracy = clampAccuracy(input.accuracy);
  const allItemIds = [...(input.introducedItemIds ?? []), ...(input.reviewItemIds ?? [])];
  const mistakes = input.mistakeItemIds ?? [];
  const existingLedger = await readProgressionLedger(storage);
  const existingRecord = existingLedger[input.lessonId];
  const rewardProfile = input.rewardProfile;
  const earnedXp = rewardProfile
    ? rewardProfile.baseXp + (input.passed ? rewardProfile.bonusXp : 0)
    : Math.round(normalizedAccuracy * 100);
  const itemMistakes = { ...(existingRecord?.itemMistakes ?? {}) };
  const itemLastSeenAt = { ...(existingRecord?.itemLastSeenAt ?? {}) };
  const itemReviewState = { ...(existingRecord?.itemReviewState ?? {}) };

  allItemIds.forEach((itemId) => {
    itemLastSeenAt[itemId] = completedAt;
  });

  mistakes.forEach((itemId) => {
    itemMistakes[itemId] = (itemMistakes[itemId] ?? 0) + 1;
  });

  allItemIds.forEach((itemId) => {
    const previous = itemReviewState[itemId];
    const mistakeCount = previous?.mistakeCount ?? 0;
    const correctCount = previous?.correctCount ?? 0;
    const hadMistake = mistakes.includes(itemId);
    const nextStrength = clampAccuracy(
      (previous?.strength ?? normalizedAccuracy) + (hadMistake ? -0.2 : 0.12 * normalizedAccuracy)
    );

    itemReviewState[itemId] = {
      itemId,
      skillDimension: previous?.skillDimension ?? inferReviewSkillDimension(itemId),
      lastSeenAt: completedAt,
      attempts: (previous?.attempts ?? 0) + 1,
      correctCount: correctCount + (hadMistake ? 0 : 1),
      mistakeCount: mistakeCount + (hadMistake ? 1 : 0),
      strength: nextStrength,
      dueAt: nextDueAt(completedAt, nextStrength),
    };
  });

  const nextRecord: LessonProgressionRecord = {
    attempts: (existingRecord?.attempts ?? 0) + normalizedAttempts,
    bestAccuracy: Math.max(existingRecord?.bestAccuracy ?? 0, normalizedAccuracy),
    passed: (existingRecord?.passed ?? false) || input.passed,
    completedAt,
  };

  if (rewardProfile || existingRecord?.xpEarned !== undefined) {
    nextRecord.xpEarned = Math.max(existingRecord?.xpEarned ?? 0, earnedXp);
  }
  if (rewardProfile || existingRecord?.gemsEarned !== undefined) {
    nextRecord.gemsEarned = Math.max(existingRecord?.gemsEarned ?? 0, input.passed ? rewardProfile?.gems ?? 0 : 0);
  }
  if (input.heartsUsed !== undefined || existingRecord?.heartsUsed !== undefined) {
    nextRecord.heartsUsed = (existingRecord?.heartsUsed ?? 0) + normalizeCount(input.heartsUsed);
  }
  if (input.isCheckpoint !== undefined || existingRecord?.checkpointPassed !== undefined) {
    nextRecord.checkpointPassed = (existingRecord?.checkpointPassed ?? false) || (input.isCheckpoint === true && input.passed);
  }
  if (mistakes.length > 0 || existingRecord?.itemMistakes !== undefined) {
    nextRecord.itemMistakes = itemMistakes;
  }
  if (allItemIds.length > 0 || existingRecord?.itemLastSeenAt !== undefined) {
    nextRecord.itemLastSeenAt = itemLastSeenAt;
  }
  if (allItemIds.length > 0 || existingRecord?.itemStrength !== undefined) {
    nextRecord.itemStrength = createDefaultItemStrength(
      allItemIds,
      normalizedAccuracy,
      existingRecord?.itemStrength
    );
  }
  if (allItemIds.length > 0 || existingRecord?.itemReviewState !== undefined) {
    nextRecord.itemReviewState = itemReviewState;
  }

  const nextLedger = {
    ...existingLedger,
    [input.lessonId]: nextRecord,
  };

  await storage.setItem(PROGRESSION_LEDGER_STORAGE_KEY, JSON.stringify(nextLedger));
  return nextRecord;
};

export const persistLessonProgressSnapshot = async (
  input: PersistLessonProgressSnapshotInput,
  storage: ProgressionLedgerStorage = defaultStorage
): Promise<LessonProgressionRecord> => {
  const existingLedger = await readProgressionLedger(storage);
  const existingRecord = existingLedger[input.lessonId];
  const nextRecord: LessonProgressionRecord = {
    attempts: Math.max(
      normalizeAttempts(existingRecord?.attempts ?? 0),
      normalizeAttempts(input.record.attempts)
    ),
    bestAccuracy: Math.max(
      clampAccuracy(existingRecord?.bestAccuracy ?? 0),
      clampAccuracy(input.record.bestAccuracy)
    ),
    passed: (existingRecord?.passed ?? false) || input.record.passed === true,
    completedAt:
      typeof existingRecord?.completedAt === "string" &&
      existingRecord.completedAt.localeCompare(input.record.completedAt) >= 0
      ? existingRecord.completedAt
      : input.record.completedAt,
  };

  if (existingRecord?.xpEarned !== undefined || input.record.xpEarned !== undefined) {
    nextRecord.xpEarned = Math.max(normalizeCount(existingRecord?.xpEarned), normalizeCount(input.record.xpEarned));
  }
  if (existingRecord?.gemsEarned !== undefined || input.record.gemsEarned !== undefined) {
    nextRecord.gemsEarned = Math.max(normalizeCount(existingRecord?.gemsEarned), normalizeCount(input.record.gemsEarned));
  }
  if (existingRecord?.heartsUsed !== undefined || input.record.heartsUsed !== undefined) {
    nextRecord.heartsUsed = Math.max(normalizeCount(existingRecord?.heartsUsed), normalizeCount(input.record.heartsUsed));
  }
  if (existingRecord?.checkpointPassed !== undefined || input.record.checkpointPassed !== undefined) {
    nextRecord.checkpointPassed = (existingRecord?.checkpointPassed ?? false) || input.record.checkpointPassed === true;
  }
  if (existingRecord?.itemMistakes !== undefined || input.record.itemMistakes !== undefined) {
    nextRecord.itemMistakes = {
      ...(existingRecord?.itemMistakes ?? {}),
      ...(input.record.itemMistakes ?? {}),
    };
  }
  if (existingRecord?.itemLastSeenAt !== undefined || input.record.itemLastSeenAt !== undefined) {
    nextRecord.itemLastSeenAt = {
      ...(existingRecord?.itemLastSeenAt ?? {}),
      ...(input.record.itemLastSeenAt ?? {}),
    };
  }
  if (existingRecord?.itemStrength !== undefined || input.record.itemStrength !== undefined) {
    nextRecord.itemStrength = {
      ...(existingRecord?.itemStrength ?? {}),
      ...(input.record.itemStrength ?? {}),
    };
  }
  if (existingRecord?.itemReviewState !== undefined || input.record.itemReviewState !== undefined) {
    nextRecord.itemReviewState = {
      ...(existingRecord?.itemReviewState ?? {}),
      ...(input.record.itemReviewState ?? {}),
    };
  }
  const nextLedger = {
    ...existingLedger,
    [input.lessonId]: nextRecord,
  };

  await storage.setItem(PROGRESSION_LEDGER_STORAGE_KEY, JSON.stringify(nextLedger));
  return nextRecord;
};

export const clearProgressionLedger = async (
  storage: ProgressionLedgerStorage = defaultStorage
): Promise<void> => {
  await storage.removeItem(PROGRESSION_LEDGER_STORAGE_KEY);
};
