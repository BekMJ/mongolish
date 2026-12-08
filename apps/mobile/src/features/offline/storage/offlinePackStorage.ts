import AsyncStorage from "@react-native-async-storage/async-storage";
import { z } from "zod";
import {
  OFFLINE_PACK_MAX_ACTIVE,
  OFFLINE_PACK_MANIFEST_VERSION,
  OfflinePackManifest,
} from "../manifest/offlinePackManifest";

export const OFFLINE_PACK_STORAGE_KEY = "nomadlingo.offline.packs.v1";

export type OfflinePackStatus =
  | "not_downloaded"
  | "downloading"
  | "downloaded"
  | "failed"
  | "removing";

export type OfflinePackRecord = {
  manifest: OfflinePackManifest;
  status: Exclude<OfflinePackStatus, "not_downloaded">;
  downloadedAt: string | null;
  updatedAt: string;
  errorCode: string | null;
  localAudioPathByAssetId: Record<string, string>;
};

type OfflinePackPayload = {
  version: 1;
  packs: Record<string, OfflinePackRecord>;
};

export type OfflinePackStorage = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
};

const defaultStorage: OfflinePackStorage = AsyncStorage;

const offlinePackManifestSchema: z.ZodType<OfflinePackManifest> = z
  .object({
    packId: z.string().min(1),
    unitId: z.string().min(1),
    lessonIds: z.array(z.string().min(1)).min(1),
    audioAssetIds: z.array(z.string().min(1)),
    estimatedSizeBytes: z.number().int().nonnegative(),
    checksum: z.string().min(1),
    version: z.literal(OFFLINE_PACK_MANIFEST_VERSION),
  })
  .strict();

const offlinePackRecordSchema: z.ZodType<OfflinePackRecord> = z
  .object({
    manifest: offlinePackManifestSchema,
    status: z.enum(["downloading", "downloaded", "failed", "removing"]),
    downloadedAt: z.string().datetime({ offset: true }).nullable(),
    updatedAt: z.string().datetime({ offset: true }),
    errorCode: z.string().min(1).nullable(),
    localAudioPathByAssetId: z.record(z.string().min(1), z.string().min(1)),
  })
  .strict();

const offlinePackPayloadSchema: z.ZodType<OfflinePackPayload> = z
  .object({
    version: z.literal(1),
    packs: z.record(z.string().min(1), offlinePackRecordSchema),
  })
  .strict();

const parsePayload = (rawPayload: string | null): OfflinePackPayload => {
  if (!rawPayload) {
    return {
      version: 1,
      packs: {},
    };
  }

  try {
    return offlinePackPayloadSchema.parse(JSON.parse(rawPayload));
  } catch {
    return {
      version: 1,
      packs: {},
    };
  }
};

const writePayload = async (
  payload: OfflinePackPayload,
  storage: OfflinePackStorage
): Promise<void> => {
  await storage.setItem(OFFLINE_PACK_STORAGE_KEY, JSON.stringify(payload));
};

const countActivePacks = (packs: Record<string, OfflinePackRecord>, excludingPackId?: string): number => {
  return Object.values(packs).filter((record) => {
    if (excludingPackId && record.manifest.packId === excludingPackId) {
      return false;
    }

    return record.status === "downloading" || record.status === "downloaded";
  }).length;
};

export async function readOfflinePackRecords(
  storage: OfflinePackStorage = defaultStorage
): Promise<Record<string, OfflinePackRecord>> {
  const rawPayload = await storage.getItem(OFFLINE_PACK_STORAGE_KEY);
  return parsePayload(rawPayload).packs;
}

export async function startOfflinePackDownload(
  manifest: OfflinePackManifest,
  storage: OfflinePackStorage = defaultStorage,
  updatedAt = new Date().toISOString()
): Promise<OfflinePackRecord> {
  const rawPayload = await storage.getItem(OFFLINE_PACK_STORAGE_KEY);
  const payload = parsePayload(rawPayload);
  const current = payload.packs[manifest.packId];
  const activePackCount = countActivePacks(payload.packs, manifest.packId);

  if (!current && activePackCount >= OFFLINE_PACK_MAX_ACTIVE) {
    throw new Error("OFFLINE_PACK_LIMIT_EXCEEDED");
  }

  const nextRecord: OfflinePackRecord = {
    manifest,
    status: "downloading",
    downloadedAt: current?.downloadedAt ?? null,
    updatedAt,
    errorCode: null,
    localAudioPathByAssetId: current?.localAudioPathByAssetId ?? {},
  };

  await writePayload(
    {
      version: 1,
      packs: {
        ...payload.packs,
        [manifest.packId]: nextRecord,
      },
    },
    storage
  );

  return nextRecord;
}

export async function markOfflinePackDownloaded(
  packId: string,
  localAudioPathByAssetId: Record<string, string>,
  storage: OfflinePackStorage = defaultStorage,
  downloadedAt = new Date().toISOString()
): Promise<OfflinePackRecord | null> {
  const rawPayload = await storage.getItem(OFFLINE_PACK_STORAGE_KEY);
  const payload = parsePayload(rawPayload);
  const current = payload.packs[packId];

  if (!current) {
    return null;
  }

  const nextRecord: OfflinePackRecord = {
    ...current,
    status: "downloaded",
    downloadedAt,
    updatedAt: downloadedAt,
    errorCode: null,
    localAudioPathByAssetId: {
      ...localAudioPathByAssetId,
    },
  };

  await writePayload(
    {
      version: 1,
      packs: {
        ...payload.packs,
        [packId]: nextRecord,
      },
    },
    storage
  );

  return nextRecord;
}

export async function markOfflinePackFailed(
  packId: string,
  errorCode: string,
  storage: OfflinePackStorage = defaultStorage,
  updatedAt = new Date().toISOString()
): Promise<OfflinePackRecord | null> {
  const rawPayload = await storage.getItem(OFFLINE_PACK_STORAGE_KEY);
  const payload = parsePayload(rawPayload);
  const current = payload.packs[packId];

  if (!current) {
    return null;
  }

  const nextRecord: OfflinePackRecord = {
    ...current,
    status: "failed",
    updatedAt,
    errorCode,
  };

  await writePayload(
    {
      version: 1,
      packs: {
        ...payload.packs,
        [packId]: nextRecord,
      },
    },
    storage
  );

  return nextRecord;
}

export async function removeOfflinePack(
  packId: string,
  storage: OfflinePackStorage = defaultStorage
): Promise<void> {
  const rawPayload = await storage.getItem(OFFLINE_PACK_STORAGE_KEY);
  const payload = parsePayload(rawPayload);

  if (!(packId in payload.packs)) {
    return;
  }

  const nextPacks = {
    ...payload.packs,
  };
  delete nextPacks[packId];

  await writePayload(
    {
      version: 1,
      packs: nextPacks,
    },
    storage
  );
}

export const getOfflinePackStatus = (
  packId: string,
  records: Record<string, OfflinePackRecord>
): OfflinePackStatus => {
  return records[packId]?.status ?? "not_downloaded";
};
