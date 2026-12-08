import { AVPlaybackSource } from "expo-av";
import { getOnlineLessonAudioSource } from "../../lesson/audio/audioAssetRegistry";
import {
  OfflinePackRecord,
  readOfflinePackRecords,
} from "../storage/offlinePackStorage";

type ReadOfflineRecords = () => Promise<Record<string, OfflinePackRecord>>;

const selectOfflineAudioPath = (
  assetId: string,
  records: Record<string, OfflinePackRecord>
): string | null => {
  const downloadedRecords = Object.values(records)
    .filter((record) => record.status === "downloaded")
    .sort((left, right) => left.manifest.packId.localeCompare(right.manifest.packId));

  for (const record of downloadedRecords) {
    const localPath = record.localAudioPathByAssetId[assetId];

    if (typeof localPath === "string" && localPath.trim().length > 0) {
      return localPath;
    }
  }

  return null;
};

export async function resolveLessonAudioSource(
  assetId: string | null,
  readRecords: ReadOfflineRecords = readOfflinePackRecords
): Promise<AVPlaybackSource | null> {
  if (!assetId) {
    return null;
  }

  try {
    const records = await readRecords();
    const localPath = selectOfflineAudioPath(assetId, records);

    if (localPath) {
      return {
        uri: localPath,
      };
    }
  } catch {
    // Fallback to the online registry when offline storage reads fail.
  }

  return getOnlineLessonAudioSource(assetId);
}
