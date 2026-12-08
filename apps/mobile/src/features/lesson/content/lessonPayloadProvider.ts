import type { CurriculumLesson } from "../../curriculum/types/curriculum";
import type { MongolianScriptDisplayMode } from "../../curriculum/types/scriptPresentation";
import type { LessonSessionPayload } from "../types/exercise";
import {
  buildMongolianScriptSeedLessonPayload,
  buildSeedLessonPayload,
  isEnglishToMongolianStarterLessonId,
} from "./seedLessonCatalog";

export type LessonPayloadRequest = {
  lessonId: string;
  titleKey: string;
  objectiveKey: string;
  mongolianScriptMode?: MongolianScriptDisplayMode | null;
};

export type LessonPayloadProvider = {
  getPayload: (request: LessonPayloadRequest) => LessonSessionPayload;
};

export const localSeedLessonPayloadProvider: LessonPayloadProvider = {
  getPayload: ({ lessonId, titleKey, objectiveKey }) => {
    const payloadBuilder = isEnglishToMongolianStarterLessonId(lessonId)
      ? buildMongolianScriptSeedLessonPayload
      : buildSeedLessonPayload;

    return payloadBuilder({
      lessonId,
      titleKey,
      objectiveKey,
    });
  },
};

export const getLessonPayload = (
  request: LessonPayloadRequest,
  provider: LessonPayloadProvider = localSeedLessonPayloadProvider
): LessonSessionPayload => {
  return provider.getPayload(request);
};

export const getCurriculumLessonPayload = (
  lesson: Pick<CurriculumLesson, "id" | "titleKey" | "objectiveKey">,
  options: {
    mongolianScriptMode?: MongolianScriptDisplayMode | null;
    provider?: LessonPayloadProvider;
  } = {}
): LessonSessionPayload => {
  return getLessonPayload(
    {
      lessonId: lesson.id,
      titleKey: lesson.titleKey,
      objectiveKey: lesson.objectiveKey,
      mongolianScriptMode: options.mongolianScriptMode ?? null,
    },
    options.provider
  );
};
