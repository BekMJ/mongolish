import type { CoursePack, ContentPackProvider } from "./coursePackTypes";
import { getLocalCoursePack } from "./contentPackProvider";
import type { LearningDirectionId } from "../types/learningDirection";

export type RemoteContentPackClient = {
  fetchCoursePack: (directionId: LearningDirectionId) => Promise<CoursePack | null>;
};

export const isCompatibleRemoteCoursePack = (
  pack: CoursePack | null,
  directionId: LearningDirectionId,
  localVersion: string
): pack is CoursePack => {
  if (!pack || pack.directionId !== directionId || pack.source !== "remote") {
    return false;
  }

  return pack.version.split(".")[0] === localVersion.split(".")[0];
};

export const createHybridContentPackProvider = (
  _client?: RemoteContentPackClient
): ContentPackProvider => ({
  getCoursePack: (directionId) => getLocalCoursePack(directionId),
});
