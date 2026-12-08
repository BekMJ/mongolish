import { Audio, AVPlaybackSource } from "expo-av";
import * as Speech from "expo-speech";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { resolveLessonAudioSource } from "../../offline/resolver/offlineLessonResolver";
import { isGeneratedLessonAudioAssetId } from "./audioAssetRegistry";
import { getLessonLatencyTracker } from "../performance/lessonLatencyTracker";

const DEFAULT_PLAYBACK_RATES = [1, 0.75] as const;

export const LESSON_AUDIO_ERROR_KEYS = {
  missingAsset: "audio.errors.missingAsset",
  playbackUnavailable: "audio.errors.playbackUnavailable",
} as const;

type LessonAudioErrorKey = (typeof LESSON_AUDIO_ERROR_KEYS)[keyof typeof LESSON_AUDIO_ERROR_KEYS];

export type LessonAudioPlaybackState = "idle" | "loading" | "ready" | "playing" | "error";

export type LessonAudioSound = Pick<Audio.Sound, "playFromPositionAsync" | "setRateAsync" | "unloadAsync">;

export type LessonAudioAdapter = {
  createSoundAsync: (source: AVPlaybackSource) => Promise<LessonAudioSound>;
};

type LessonSpeechOptions = {
  language: string;
  rate: number;
};

export type LessonSpeechAdapter = {
  speak: (text: string, options: LessonSpeechOptions) => Promise<void>;
  stop: () => Promise<void>;
};

type UseLessonAudioControllerInput = {
  promptId: string | null;
  assetId: string | null;
  autoplay?: boolean;
  rateOptions?: readonly number[];
  adapter?: LessonAudioAdapter;
  speechAdapter?: LessonSpeechAdapter;
  speechLanguage?: string;
  speechText?: string | null;
};

export type LessonAudioController = {
  canReplay: boolean;
  canRetry: boolean;
  errorKey: LessonAudioErrorKey | null;
  isLoading: boolean;
  playbackState: LessonAudioPlaybackState;
  playbackRate: number;
  replayCount: number;
  replay: () => Promise<void>;
  retryLoad: () => void;
  togglePlaybackRate: () => Promise<void>;
};

const expoLessonAudioAdapter: LessonAudioAdapter = {
  async createSoundAsync(source) {
    await Audio.setAudioModeAsync({
      allowsRecordingIOS: false,
      playsInSilentModeIOS: true,
      shouldDuckAndroid: true,
      staysActiveInBackground: false,
    });

    const { sound } = await Audio.Sound.createAsync(source, {
      shouldPlay: false,
    });

    return sound;
  },
};

const expoLessonSpeechAdapter: LessonSpeechAdapter = {
  async speak(text, options) {
    Speech.stop();
    Speech.speak(text, {
      language: options.language,
      pitch: 1,
      rate: options.rate,
    });
  },
  async stop() {
    Speech.stop();
  },
};

export const normalizePlaybackRates = (rateOptions?: readonly number[]): number[] => {
  const rates = (rateOptions ?? DEFAULT_PLAYBACK_RATES).filter((value) => value > 0);
  const uniqueRates = Array.from(new Set(rates));

  if (!uniqueRates.includes(DEFAULT_PLAYBACK_RATES[0])) {
    uniqueRates.unshift(DEFAULT_PLAYBACK_RATES[0]);
  }

  if (!uniqueRates.includes(DEFAULT_PLAYBACK_RATES[1])) {
    uniqueRates.push(DEFAULT_PLAYBACK_RATES[1]);
  }

  return uniqueRates.slice(0, 2);
};

export const getNextPlaybackRate = (currentRate: number, rates: readonly number[]): number => {
  const currentIndex = rates.findIndex((value) => value === currentRate);

  if (currentIndex < 0) {
    return rates[0] ?? DEFAULT_PLAYBACK_RATES[0];
  }

  return rates[(currentIndex + 1) % rates.length] ?? rates[0] ?? DEFAULT_PLAYBACK_RATES[0];
};

const resolveSpeechRate = (playbackRate: number): number => {
  return playbackRate <= 0.75 ? 0.82 : 1;
};

const unloadAudioSound = async (sound: LessonAudioSound | null): Promise<void> => {
  if (!sound) {
    return;
  }

  try {
    await sound.unloadAsync();
  } catch {
    // Best effort unload; stale instances should never block active playback.
  }
};

export const useLessonAudioController = ({
  promptId,
  assetId,
  autoplay = false,
  rateOptions,
  adapter = expoLessonAudioAdapter,
  speechAdapter = expoLessonSpeechAdapter,
  speechLanguage = "en-US",
  speechText = null,
}: UseLessonAudioControllerInput): LessonAudioController => {
  const playbackRates = useMemo(() => normalizePlaybackRates(rateOptions), [rateOptions]);
  const soundRef = useRef<LessonAudioSound | null>(null);
  const speechPromptRef = useRef<{ language: string; text: string } | null>(null);
  const autoplayedPromptRef = useRef<string | null>(null);
  const listenLatencyBoundaryRef = useRef<string | null>(null);
  const [playbackRate, setPlaybackRate] = useState<number>(
    playbackRates[0] ?? DEFAULT_PLAYBACK_RATES[0]
  );
  const [isLoading, setIsLoading] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [playbackState, setPlaybackState] = useState<LessonAudioPlaybackState>("idle");
  const [errorKey, setErrorKey] = useState<LessonAudioErrorKey | null>(null);
  const [replayCount, setReplayCount] = useState(0);
  const [retryNonce, setRetryNonce] = useState(0);
  const completeListenLatencyBoundary = useCallback((mode: "end" | "discard") => {
    const boundaryId = listenLatencyBoundaryRef.current;

    if (!boundaryId) {
      return;
    }

    const tracker = getLessonLatencyTracker();

    if (mode === "end") {
      tracker.end("listenAudioReadyMs", boundaryId);
    } else {
      tracker.discard("listenAudioReadyMs", boundaryId);
    }

    listenLatencyBoundaryRef.current = null;
  }, []);

  useEffect(() => {
    setPlaybackRate(playbackRates[0] ?? DEFAULT_PLAYBACK_RATES[0]);
  }, [playbackRates, promptId]);

  useEffect(() => {
    let canceled = false;

    const loadPromptAudio = async () => {
      completeListenLatencyBoundary("discard");

      const previousSound = soundRef.current;
      soundRef.current = null;
      speechPromptRef.current = null;
      await unloadAudioSound(previousSound);
      await speechAdapter.stop();

      autoplayedPromptRef.current = null;
      setIsReady(false);
      setErrorKey(null);

      if (!promptId) {
        setIsLoading(false);
        setPlaybackState("idle");
        return;
      }

      const listenBoundaryId = `${promptId}:${assetId ?? "missing-asset"}`;
      listenLatencyBoundaryRef.current = listenBoundaryId;
      getLessonLatencyTracker().begin("listenAudioReadyMs", listenBoundaryId);

      if (!assetId) {
        setErrorKey(LESSON_AUDIO_ERROR_KEYS.missingAsset);
        setIsLoading(false);
        setPlaybackState("error");
        completeListenLatencyBoundary("end");
        return;
      }

      setIsLoading(true);
      setPlaybackState("loading");

      const trimmedSpeechText = speechText?.trim() ?? "";
      const shouldUseSpeech =
        trimmedSpeechText.length > 0 && isGeneratedLessonAudioAssetId(assetId);

      if (shouldUseSpeech) {
        try {
          speechPromptRef.current = {
            language: speechLanguage,
            text: trimmedSpeechText,
          };

          if (autoplay && autoplayedPromptRef.current !== promptId) {
            setPlaybackState("playing");
            await speechAdapter.speak(trimmedSpeechText, {
              language: speechLanguage,
              rate: resolveSpeechRate(playbackRates[0] ?? DEFAULT_PLAYBACK_RATES[0]),
            });
            autoplayedPromptRef.current = promptId;
            if (!canceled) {
              setReplayCount((count) => count + 1);
            }
          }

          if (!canceled) {
            setIsReady(true);
            setIsLoading(false);
            setPlaybackState("ready");
            completeListenLatencyBoundary("end");
          }
        } catch {
          speechPromptRef.current = null;

          if (!canceled) {
            setErrorKey(LESSON_AUDIO_ERROR_KEYS.playbackUnavailable);
            setIsReady(false);
            setIsLoading(false);
            setPlaybackState("error");
            completeListenLatencyBoundary("end");
          }
        }

        return;
      }

      try {
        const source = await resolveLessonAudioSource(assetId);

        if (!source) {
          if (!canceled) {
            setErrorKey(LESSON_AUDIO_ERROR_KEYS.missingAsset);
            setIsReady(false);
            setIsLoading(false);
            setPlaybackState("error");
            completeListenLatencyBoundary("end");
          }
          return;
        }

        const sound = await adapter.createSoundAsync(source);
        const initialRate = playbackRates[0] ?? DEFAULT_PLAYBACK_RATES[0];

        if (canceled) {
          await unloadAudioSound(sound);
          completeListenLatencyBoundary("discard");
          return;
        }

        soundRef.current = sound;
        await sound.setRateAsync(initialRate, true);

        if (autoplay && autoplayedPromptRef.current !== promptId) {
          setPlaybackState("playing");
          await sound.playFromPositionAsync(0);
          autoplayedPromptRef.current = promptId;
          if (!canceled) {
            setReplayCount((count) => count + 1);
          }
        }

        if (!canceled) {
          setIsReady(true);
          setIsLoading(false);
          setPlaybackState("ready");
          completeListenLatencyBoundary("end");
        }
      } catch {
        if (!canceled) {
          setErrorKey(LESSON_AUDIO_ERROR_KEYS.playbackUnavailable);
          setIsReady(false);
          setIsLoading(false);
          setPlaybackState("error");
          completeListenLatencyBoundary("end");
        }
      }
    };

    void loadPromptAudio();

    return () => {
      canceled = true;
      completeListenLatencyBoundary("discard");
      const sound = soundRef.current;
      soundRef.current = null;
      void unloadAudioSound(sound);
      void speechAdapter.stop();
    };
  }, [
    adapter,
    assetId,
    autoplay,
    completeListenLatencyBoundary,
    playbackRates,
    promptId,
    retryNonce,
    speechAdapter,
    speechLanguage,
    speechText,
  ]);

  useEffect(() => {
    const sound = soundRef.current;
    if (!sound) {
      return;
    }

    let active = true;

    const syncRate = async () => {
      try {
        await sound.setRateAsync(playbackRate, true);
      } catch {
        if (active) {
          setErrorKey(LESSON_AUDIO_ERROR_KEYS.playbackUnavailable);
          setPlaybackState("error");
        }
      }
    };

    void syncRate();

    return () => {
      active = false;
    };
  }, [playbackRate]);

  const replay = useCallback(async () => {
    const speechPrompt = speechPromptRef.current;

    if (speechPrompt) {
      try {
        setPlaybackState("playing");
        await speechAdapter.speak(speechPrompt.text, {
          language: speechPrompt.language,
          rate: resolveSpeechRate(playbackRate),
        });
        setReplayCount((count) => count + 1);
        setPlaybackState("ready");
      } catch {
        setErrorKey(LESSON_AUDIO_ERROR_KEYS.playbackUnavailable);
        setPlaybackState("error");
      }
      return;
    }

    const sound = soundRef.current;

    if (!sound) {
      setErrorKey(LESSON_AUDIO_ERROR_KEYS.playbackUnavailable);
      setPlaybackState("error");
      return;
    }

    try {
      setPlaybackState("playing");
      await sound.playFromPositionAsync(0);
      setReplayCount((count) => count + 1);
      setPlaybackState("ready");
    } catch {
      setErrorKey(LESSON_AUDIO_ERROR_KEYS.playbackUnavailable);
      setPlaybackState("error");
    }
  }, [playbackRate, speechAdapter]);

  const retryLoad = useCallback(() => {
    if (!promptId) {
      return;
    }

    setRetryNonce((value) => value + 1);
  }, [promptId]);

  const togglePlaybackRate = useCallback(async () => {
    setPlaybackRate((currentRate) => getNextPlaybackRate(currentRate, playbackRates));
  }, [playbackRates]);

  return {
    canReplay: isReady && !isLoading && errorKey === null && playbackState === "ready",
    canRetry: Boolean(promptId) && errorKey !== null,
    errorKey,
    isLoading,
    playbackState,
    playbackRate,
    replayCount,
    replay,
    retryLoad,
    togglePlaybackRate,
  };
};
