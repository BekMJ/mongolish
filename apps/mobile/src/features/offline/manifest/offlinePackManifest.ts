import { getLessonsByUnit } from "../../curriculum/selectors/curriculumSelectors";
import { CurriculumCourse } from "../../curriculum/types/curriculum";
import { getCurriculumLessonPayload } from "../../lesson/content/lessonPayloadProvider";

export const OFFLINE_PACK_MANIFEST_VERSION = 1;
export const OFFLINE_PACK_MAX_ACTIVE = 2;

export type OfflinePackManifest = {
  packId: string;
  unitId: string;
  lessonIds: string[];
  audioAssetIds: string[];
  estimatedSizeBytes: number;
  checksum: string;
  version: number;
};

type BuildOfflinePackManifestInput = {
  course: CurriculumCourse;
  unitId: string;
  version?: number;
};

const createPackId = (unitId: string, version: number): string => {
  return `${unitId}@v${version}`;
};

const extractAudioAssetIds = (
  course: CurriculumCourse,
  lessonIds: string[]
): string[] => {
  const collected = new Set<string>();

  for (const lessonId of lessonIds) {
    const lesson = course.lessons.find((entry) => entry.id === lessonId);
    if (!lesson) {
      continue;
    }

    const payload = getCurriculumLessonPayload(lesson);

    for (const exercise of payload.exercises) {
      if (exercise.type === "listen_select" || exercise.type === "listen_type") {
        collected.add(exercise.audio.assetId);
      }

      if (exercise.type === "speak_repeat") {
        collected.add(exercise.referenceAudio.assetId);
      }
    }
  }

  return Array.from(collected).sort((left, right) => left.localeCompare(right));
};

const estimatePackSizeBytes = (lessonCount: number, audioCount: number): number => {
  const lessonEnvelopeBytes = lessonCount * 32000;
  const audioEnvelopeBytes = audioCount * 2200000;
  const metadataEnvelopeBytes = 18000;

  return lessonEnvelopeBytes + audioEnvelopeBytes + metadataEnvelopeBytes;
};

const toDeterministicChecksum = (input: string): string => {
  let hash = 0;

  for (let index = 0; index < input.length; index += 1) {
    hash = (hash * 31 + input.charCodeAt(index)) >>> 0;
  }

  return hash.toString(16).padStart(8, "0");
};

export const buildOfflinePackManifest = ({
  course,
  unitId,
  version = OFFLINE_PACK_MANIFEST_VERSION,
}: BuildOfflinePackManifestInput): OfflinePackManifest => {
  const unit = course.units.find((entry) => entry.id === unitId);

  if (!unit) {
    throw new Error(`Unit "${unitId}" was not found in the curriculum course.`);
  }

  const lessonIds = getLessonsByUnit(unit.id, course).map((lesson) => lesson.id);
  const audioAssetIds = extractAudioAssetIds(course, lessonIds);
  const estimatedSizeBytes = estimatePackSizeBytes(lessonIds.length, audioAssetIds.length);
  const checksumSeed = [
    unitId,
    version.toString(),
    lessonIds.join("|"),
    audioAssetIds.join("|"),
    estimatedSizeBytes.toString(),
  ].join("::");

  return {
    packId: createPackId(unitId, version),
    unitId,
    lessonIds,
    audioAssetIds,
    estimatedSizeBytes,
    checksum: toDeterministicChecksum(checksumSeed),
    version,
  };
};

export const formatPackSizeMb = (bytes: number): string => {
  return (bytes / (1024 * 1024)).toFixed(1);
};
