import { AVPlaybackSource } from "expo-av";

const LESSON_AUDIO_URIS = {
  "audio-greeting-1": "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
  "audio-support-1": "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
  "audio-speaking-greeting-1": "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
} as const;

const GENERATED_LESSON_AUDIO_URI = "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3";

export const isGeneratedLessonAudioAssetId = (assetId: string): boolean => {
  return assetId.startsWith("audio-lesson-");
};

export const LESSON_AUDIO_ASSET_REGISTRY: Readonly<Record<string, AVPlaybackSource>> = Object.freeze({
  "audio-greeting-1": { uri: LESSON_AUDIO_URIS["audio-greeting-1"] },
  "audio-support-1": { uri: LESSON_AUDIO_URIS["audio-support-1"] },
  "audio-speaking-greeting-1": { uri: LESSON_AUDIO_URIS["audio-speaking-greeting-1"] },
});

export const getOnlineLessonAudioSource = (assetId: string): AVPlaybackSource | null => {
  if (isGeneratedLessonAudioAssetId(assetId)) {
    return { uri: GENERATED_LESSON_AUDIO_URI };
  }

  return LESSON_AUDIO_ASSET_REGISTRY[assetId] ?? null;
};

export const getLessonAudioSource = (assetId: string): AVPlaybackSource | null => {
  return getOnlineLessonAudioSource(assetId);
};
