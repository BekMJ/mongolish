import {
  OFFLINE_PACK_MANIFEST_VERSION,
  OfflinePackManifest,
} from "../features/offline/manifest/offlinePackManifest";
import { resolveLessonAudioSource } from "../features/offline/resolver/offlineLessonResolver";
import { OfflinePackRecord } from "../features/offline/storage/offlinePackStorage";

const createManifest = (packId: string): OfflinePackManifest => {
  return {
    packId,
    unitId: packId.replace("@v1", ""),
    lessonIds: ["lesson-greetings-hello"],
    audioAssetIds: ["audio-greeting-1"],
    estimatedSizeBytes: 1024,
    checksum: "deadbeef",
    version: OFFLINE_PACK_MANIFEST_VERSION,
  };
};

const createDownloadedRecord = (
  packId: string,
  localAudioPathByAssetId: Record<string, string>
): OfflinePackRecord => {
  return {
    manifest: createManifest(packId),
    status: "downloaded",
    downloadedAt: "2026-03-10T11:00:00.000Z",
    updatedAt: "2026-03-10T11:00:00.000Z",
    errorCode: null,
    localAudioPathByAssetId,
  };
};

describe("OFFL-02 offline lesson resolver", () => {
  it("prefers downloaded local audio paths over online asset registry URLs", async () => {
    const source = await resolveLessonAudioSource(
      "audio-greeting-1",
      async () => ({
        "unit-basics-connection@v1": createDownloadedRecord("unit-basics-connection@v1", {
          "audio-greeting-1": "file:///offline/audio-greeting-1.mp3",
        }),
      })
    );

    expect(source).toEqual({
      uri: "file:///offline/audio-greeting-1.mp3",
    });
  });

  it("falls back to online registry when downloaded local paths are unavailable", async () => {
    const source = await resolveLessonAudioSource(
      "audio-greeting-1",
      async () => ({
        "unit-basics-connection@v1": createDownloadedRecord("unit-basics-connection@v1", {}),
      })
    );

    expect(source).toEqual({
      uri: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
    });
  });

  it("keeps deterministic local resolution regardless of record insertion order", async () => {
    const first = await resolveLessonAudioSource(
      "audio-greeting-1",
      async () => ({
        "z-unit@v1": createDownloadedRecord("z-unit@v1", {
          "audio-greeting-1": "file:///offline/z-unit.mp3",
        }),
        "a-unit@v1": createDownloadedRecord("a-unit@v1", {
          "audio-greeting-1": "file:///offline/a-unit.mp3",
        }),
      })
    );
    const second = await resolveLessonAudioSource(
      "audio-greeting-1",
      async () => ({
        "a-unit@v1": createDownloadedRecord("a-unit@v1", {
          "audio-greeting-1": "file:///offline/a-unit.mp3",
        }),
        "z-unit@v1": createDownloadedRecord("z-unit@v1", {
          "audio-greeting-1": "file:///offline/z-unit.mp3",
        }),
      })
    );

    expect(first).toEqual({
      uri: "file:///offline/a-unit.mp3",
    });
    expect(second).toEqual(first);
  });
});
