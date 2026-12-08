import { beginnerCourse } from "../features/curriculum/content/beginnerCourse";
import {
  buildOfflinePackManifest,
  OFFLINE_PACK_MANIFEST_VERSION,
} from "../features/offline/manifest/offlinePackManifest";
import {
  getOfflinePackStatus,
  markOfflinePackDownloaded,
  markOfflinePackFailed,
  readOfflinePackRecords,
  removeOfflinePack,
  startOfflinePackDownload,
  type OfflinePackStorage,
} from "../features/offline/storage/offlinePackStorage";

const createMemoryStorage = (): OfflinePackStorage => {
  const store = new Map<string, string>();

  return {
    getItem: async (key: string) => store.get(key) ?? null,
    setItem: async (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: async (key: string) => {
      store.delete(key);
    },
  };
};

describe("OFFL-01/OFFL-03 offline pack manifest + storage", () => {
  it("builds deterministic manifest metadata for a unit pack", () => {
    const first = buildOfflinePackManifest({
      course: beginnerCourse,
      unitId: "unit-basics-connection",
    });
    const second = buildOfflinePackManifest({
      course: beginnerCourse,
      unitId: "unit-basics-connection",
    });

    expect(first).toEqual(second);
    expect(first.version).toBe(OFFLINE_PACK_MANIFEST_VERSION);
    expect(first.lessonIds).toEqual([
      "lesson-greetings-hello",
      "lesson-greetings-questions",
      "lesson-greetings-review",
    ]);
    expect(first.audioAssetIds).toEqual([
      "audio-lesson-greetings-hello-listen-1",
      "audio-lesson-greetings-hello-listen-2",
      "audio-lesson-greetings-hello-listen-type-1",
      "audio-lesson-greetings-hello-speak-1",
      "audio-lesson-greetings-questions-listen-1",
      "audio-lesson-greetings-questions-listen-2",
      "audio-lesson-greetings-questions-listen-type-1",
      "audio-lesson-greetings-questions-speak-1",
      "audio-lesson-greetings-review-listen-1",
      "audio-lesson-greetings-review-listen-2",
      "audio-lesson-greetings-review-listen-type-1",
      "audio-lesson-greetings-review-speak-1",
    ]);
    expect(first.estimatedSizeBytes).toBeGreaterThan(0);
    expect(first.checksum).toMatch(/^[a-f0-9]{8}$/);
  });

  it("supports deterministic download, fail, complete, and remove transitions", async () => {
    const storage = createMemoryStorage();
    const manifest = buildOfflinePackManifest({
      course: beginnerCourse,
      unitId: "unit-basics-connection",
    });

    await startOfflinePackDownload(manifest, storage, "2026-03-10T10:10:00.000Z");
    await markOfflinePackFailed(
      manifest.packId,
      "DOWNLOAD_TIMEOUT",
      storage,
      "2026-03-10T10:11:00.000Z"
    );
    await startOfflinePackDownload(manifest, storage, "2026-03-10T10:12:00.000Z");
    await markOfflinePackDownloaded(
      manifest.packId,
      {
        "audio-greeting-1": "/tmp/audio-greeting-1.mp3",
      },
      storage,
      "2026-03-10T10:13:00.000Z"
    );

    let records = await readOfflinePackRecords(storage);

    expect(getOfflinePackStatus(manifest.packId, records)).toBe("downloaded");
    expect(records[manifest.packId]?.errorCode).toBeNull();
    expect(records[manifest.packId]?.downloadedAt).toBe("2026-03-10T10:13:00.000Z");
    expect(records[manifest.packId]?.localAudioPathByAssetId["audio-greeting-1"]).toBe(
      "/tmp/audio-greeting-1.mp3"
    );

    await removeOfflinePack(manifest.packId, storage);
    records = await readOfflinePackRecords(storage);
    expect(getOfflinePackStatus(manifest.packId, records)).toBe("not_downloaded");
  });

  it("enforces bounded active pack limit", async () => {
    const storage = createMemoryStorage();

    await startOfflinePackDownload(
      {
        packId: "unit-a@v1",
        unitId: "unit-a",
        lessonIds: ["lesson-a"],
        audioAssetIds: ["audio-a"],
        estimatedSizeBytes: 1000,
        checksum: "aaaa1111",
        version: OFFLINE_PACK_MANIFEST_VERSION,
      },
      storage,
      "2026-03-10T10:20:00.000Z"
    );
    await startOfflinePackDownload(
      {
        packId: "unit-b@v1",
        unitId: "unit-b",
        lessonIds: ["lesson-b"],
        audioAssetIds: ["audio-b"],
        estimatedSizeBytes: 1000,
        checksum: "bbbb2222",
        version: OFFLINE_PACK_MANIFEST_VERSION,
      },
      storage,
      "2026-03-10T10:21:00.000Z"
    );

    await expect(
      startOfflinePackDownload(
        {
          packId: "unit-c@v1",
          unitId: "unit-c",
          lessonIds: ["lesson-c"],
          audioAssetIds: ["audio-c"],
          estimatedSizeBytes: 1000,
          checksum: "cccc3333",
          version: OFFLINE_PACK_MANIFEST_VERSION,
        },
        storage,
        "2026-03-10T10:22:00.000Z"
      )
    ).rejects.toThrow("OFFLINE_PACK_LIMIT_EXCEEDED");
  });
});
