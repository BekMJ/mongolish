import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { z } from "zod";
import type { AuthSession } from "../state/sessionMachine";

export type SessionSecureStorage = Pick<
  typeof SecureStore,
  "getItemAsync" | "setItemAsync" | "deleteItemAsync"
>;

export const SESSION_STORAGE_KEY = "@nomadlingo/session-v1";
const SESSION_STORAGE_FALLBACK_KEY = "@nomadlingo/session-v1:fallback";

const authSessionSchema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
  userId: z.string().min(1),
  email: z.string().email(),
  issuedAt: z.string().datetime({ offset: true }),
  expiresAt: z.string().datetime({ offset: true }).nullable(),
});

const persistedSessionSchema = z.object({
  guest: z.object({
    id: z.string().min(1).nullable(),
    onboarding_completed: z.boolean(),
  }),
  auth: authSessionSchema.nullable(),
});

export type PersistedSessionRecord = z.infer<typeof persistedSessionSchema>;

const defaultSecureStorage: SessionSecureStorage = SecureStore;
let hasWarnedSecureStoreFallback = false;

const warnSecureStoreFallback = (reason: "read" | "write" | "delete"): void => {
  if (hasWarnedSecureStoreFallback) {
    return;
  }

  hasWarnedSecureStoreFallback = true;
  console.warn(
    `[sessionStorage] SecureStore ${reason} failed in this runtime; falling back to AsyncStorage.`
  );
};

const isDefaultStorage = (storage: SessionSecureStorage): boolean => {
  return storage === defaultSecureStorage;
};

const createDefaultRecord = (): PersistedSessionRecord => ({
  guest: {
    id: null,
    onboarding_completed: false,
  },
  auth: null,
});

const writeRecord = async (
  record: PersistedSessionRecord,
  storage: SessionSecureStorage
): Promise<void> => {
  const serializedRecord = JSON.stringify(record);

  if (!isDefaultStorage(storage)) {
    await storage.setItemAsync(SESSION_STORAGE_KEY, serializedRecord);
    return;
  }

  try {
    await storage.setItemAsync(SESSION_STORAGE_KEY, serializedRecord);
  } catch (_error) {
    warnSecureStoreFallback("write");
  }

  await AsyncStorage.setItem(SESSION_STORAGE_FALLBACK_KEY, serializedRecord);
};

export const generateGuestId = (now = Date.now(), random = Math.random): string => {
  const prefix = now.toString(36);
  const entropy = Math.floor(random() * 1_000_000_000)
    .toString(36)
    .padStart(5, "0");
  return `guest_${prefix}_${entropy}`;
};

export async function readPersistedSession(
  storage: SessionSecureStorage = defaultSecureStorage
): Promise<PersistedSessionRecord | null> {
  const rawPayload = await (async () => {
    if (!isDefaultStorage(storage)) {
      return storage.getItemAsync(SESSION_STORAGE_KEY);
    }

    try {
      const securePayload = await storage.getItemAsync(SESSION_STORAGE_KEY);

      if (securePayload) {
        return securePayload;
      }
    } catch (_error) {
      warnSecureStoreFallback("read");
    }

    return AsyncStorage.getItem(SESSION_STORAGE_FALLBACK_KEY);
  })();

  if (!rawPayload) {
    return null;
  }

  try {
    return persistedSessionSchema.parse(JSON.parse(rawPayload));
  } catch (_error) {
    if (isDefaultStorage(storage)) {
      try {
        await storage.deleteItemAsync(SESSION_STORAGE_KEY);
      } catch (_secureStoreError) {
        warnSecureStoreFallback("delete");
      }

      await AsyncStorage.removeItem(SESSION_STORAGE_FALLBACK_KEY);
    } else {
      await storage.deleteItemAsync(SESSION_STORAGE_KEY);
    }

    return null;
  }
}

export async function persistGuestSession(
  guestId: string,
  onboardingCompleted: boolean,
  storage: SessionSecureStorage = defaultSecureStorage
): Promise<PersistedSessionRecord> {
  const nextRecord: PersistedSessionRecord = {
    guest: {
      id: guestId,
      onboarding_completed: onboardingCompleted,
    },
    auth: null,
  };

  await writeRecord(nextRecord, storage);
  return nextRecord;
}

export async function persistAuthenticatedSession(
  authSession: AuthSession,
  onboardingCompletedOrStorage: boolean | SessionSecureStorage = defaultSecureStorage,
  storageOverride?: SessionSecureStorage
): Promise<PersistedSessionRecord> {
  const onboardingCompleted =
    typeof onboardingCompletedOrStorage === "boolean" ? onboardingCompletedOrStorage : undefined;
  const storage =
    typeof onboardingCompletedOrStorage === "boolean"
      ? storageOverride ?? defaultSecureStorage
      : onboardingCompletedOrStorage;
  const currentRecord = (await readPersistedSession(storage)) ?? createDefaultRecord();
  const nextRecord: PersistedSessionRecord = {
    guest: {
      id: currentRecord.guest.id,
      onboarding_completed: onboardingCompleted ?? currentRecord.guest.onboarding_completed,
    },
    auth: authSessionSchema.parse(authSession),
  };

  await writeRecord(nextRecord, storage);
  return nextRecord;
}

export async function clearAuthenticatedSession(
  fallbackGuestId: string,
  storage: SessionSecureStorage = defaultSecureStorage
): Promise<PersistedSessionRecord> {
  const currentRecord = (await readPersistedSession(storage)) ?? createDefaultRecord();
  const nextRecord: PersistedSessionRecord = {
    guest: {
      id: currentRecord.guest.id ?? fallbackGuestId,
      onboarding_completed: true,
    },
    auth: null,
  };

  await writeRecord(nextRecord, storage);
  return nextRecord;
}

export async function clearPersistedSession(
  storage: SessionSecureStorage = defaultSecureStorage
): Promise<void> {
  if (!isDefaultStorage(storage)) {
    await storage.deleteItemAsync(SESSION_STORAGE_KEY);
    return;
  }

  try {
    await storage.deleteItemAsync(SESSION_STORAGE_KEY);
  } catch (_error) {
    warnSecureStoreFallback("delete");
  }

  await AsyncStorage.removeItem(SESSION_STORAGE_FALLBACK_KEY);
}
