import { Audio } from "expo-av";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useEffect, useMemo, useRef, useState } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { AppButton } from "../../../ui/components/AppButton";
import { AppScreenShell } from "../../../ui/components/AppScreenShell";
import { SectionHeading } from "../../../ui/components/SectionHeading";
import { triggerSemanticHaptic } from "../../../ui/feedback/haptics";
import { useEntranceMotion } from "../../../ui/motion/useEntranceMotion";
import { useProgressAnimation } from "../../../ui/motion/useProgressAnimation";
import { SurfaceCard } from "../../../ui/components/SurfaceCard";
import { MascotReactionSurface } from "../../../ui/mascot/MascotReactionSurface";
import { useAppTheme } from "../../../ui/theme/ThemeProvider";
import { getPlayableCourseForLessonId } from "../../curriculum/content/courseRegistry";
import { CurriculumStackParamList } from "../../curriculum/navigation/CurriculumStack";
import { readMongolianScriptPreference } from "../../curriculum/state/scriptPreferenceStore";
import {
  MongolianScriptDisplayMode,
  resolveMongolianScriptDisplayMode,
} from "../../curriculum/types/scriptPresentation";
import {
  persistLessonProgress,
  readProgressionLedger,
} from "../../curriculum/progression/progressionLedger";
import { selectTotalXp } from "../../curriculum/progression/progressSummarySelectors";
import { getLessonById } from "../../curriculum/selectors/curriculumSelectors";
import {
  getLessonLatencyTracker,
  reportSharedLessonLatencySnapshot,
} from "../performance/lessonLatencyTracker";
import { ExerciseRenderer, SpeakRepeatPermissionState } from "../components/ExerciseRenderer";
import { LessonScreenShell } from "../components/LessonScreenShell";
import { useLessonAudioController } from "../audio/useLessonAudioController";
import { calculateAccuracy, evaluateLessonPass } from "../grading/accuracy";
import {
  LessonSessionState,
  continueAfterFeedback,
  createLessonSessionState,
  finishLessonSession,
  getCurrentExercise,
  retryExercise,
  submitExerciseAnswer,
} from "../runtime/lessonEngine";
import { selectCurrentLessonSequenceEntry } from "../sequencing/lessonSequence";
import { getCurriculumLessonPayload } from "../content/lessonPayloadProvider";
import {
  clearPersistedLessonDraft,
  LessonDraftPayload,
  persistLessonDraft,
  readPersistedLessonDraft,
} from "../storage/lessonDraftStorage";
import { triggerPersistedSessionSync } from "../../sync/orchestration/syncOrchestrator";
import {
  ExerciseAnswer,
  ListenSelectExercise,
  ListenTypeExercise,
  SpeakRepeatExercise,
} from "../types/exercise";
import {
  buildSpeakingAttemptId,
  persistSpeakingAttemptEvent,
} from "../../speaking/storage/speakingAttemptStorage";
import { persistMistakeEvent } from "../../personalization/storage/mistakeLedgerStorage";
import { appendOfflineOperation } from "../../offline/ops/offlineOperationLogStorage";

type Props = NativeStackScreenProps<CurriculumStackParamList, "LessonSession">;

const TTS_LANGUAGE_BY_TARGET = {
  en: "en-US",
  mn: "mn-MN",
} as const;

const resolveScriptSpeechText = (
  scriptText: ListenSelectExercise["audio"]["transcriptScriptText"] | SpeakRepeatExercise["referenceScriptText"]
): string | null => {
  return scriptText?.cyrillic?.trim() || scriptText?.romanized?.trim() || null;
};

const resolveListenSpeechText = (
  exercise: ListenSelectExercise | ListenTypeExercise | null,
  targetLanguage: keyof typeof TTS_LANGUAGE_BY_TARGET,
  fixedLessonT: (key: string) => string
): string | null => {
  if (!exercise) {
    return null;
  }

  if (targetLanguage === "mn") {
    return resolveScriptSpeechText(exercise.audio.transcriptScriptText);
  }

  const translated = fixedLessonT(exercise.audio.transcriptKey).trim();
  return translated.length > 0 && translated !== exercise.audio.transcriptKey ? translated : null;
};

const resolveSpeakSpeechText = (
  exercise: SpeakRepeatExercise | null,
  targetLanguage: keyof typeof TTS_LANGUAGE_BY_TARGET,
  fixedLessonT: (key: string) => string
): string | null => {
  if (!exercise) {
    return null;
  }

  if (targetLanguage === "mn") {
    return resolveScriptSpeechText(exercise.referenceScriptText);
  }

  const translated = fixedLessonT(exercise.referenceTextKey).trim();
  return translated.length > 0 && translated !== exercise.referenceTextKey ? translated : null;
};

export function LessonSessionScreen({ navigation, route }: Props) {
  const { i18n, t } = useTranslation(["curriculum", "lesson", "progress"]);
  const theme = useAppTheme();
  const styles = createStyles(theme);
  const activeCourse = getPlayableCourseForLessonId(route.params.lessonId);
  const lesson = getLessonById(route.params.lessonId, activeCourse);
  const completionPersistRef = useRef<string | null>(null);
  const continueLatencyBoundaryRef = useRef<string | null>(null);
  const speakingEventPersistRef = useRef<string | null>(null);
  const mistakeEventPersistRef = useRef<string | null>(null);
  const feedbackHapticRef = useRef<string | null>(null);
  const completionHapticRef = useRef<string | null>(null);
  const [completionXpSummary, setCompletionXpSummary] = useState<{
    delta: number;
    total: number;
  } | null>(null);
  const [resumeNoticeKey, setResumeNoticeKey] = useState<"resume.restoredNotice" | "resume.fallbackFreshStart" | null>(
    null
  );
  const [hasResolvedDraftHydration, setHasResolvedDraftHydration] = useState(false);
  const [speakingPermissionState, setSpeakingPermissionState] =
    useState<SpeakRepeatPermissionState>("unknown");
  const [mongolianScriptMode, setMongolianScriptMode] = useState<MongolianScriptDisplayMode>(() =>
    resolveMongolianScriptDisplayMode()
  );
  const completionCardMotion = useEntranceMotion({
    delay: theme.motion.duration.quick,
    scaleFrom: 0.975,
  });

  const lessonPayload = useMemo(() => {
    if (!lesson) {
      return null;
    }

    return getCurriculumLessonPayload(lesson, { mongolianScriptMode });
  }, [lesson, mongolianScriptMode]);

  useEffect(() => {
    let isActive = true;

    void readMongolianScriptPreference()
      .then((preferredMode) => {
        if (!isActive) {
          return;
        }

        setMongolianScriptMode(
          resolveMongolianScriptDisplayMode({
            level: "beginner",
            preferredMode,
          })
        );
      })
      .catch(() => {
        if (!isActive) {
          return;
        }

        setMongolianScriptMode(resolveMongolianScriptDisplayMode());
      });

    return () => {
      isActive = false;
    };
  }, []);

  const [sessionState, setSessionState] = useState<LessonSessionState | null>(() => {
    if (!lessonPayload) {
      return null;
    }

    return createLessonSessionState(lessonPayload);
  });

  const hydrateSessionFromDraft = (
    seedState: LessonSessionState,
    draft: LessonDraftPayload
  ): LessonSessionState | null => {
    const totalSteps = seedState.lesson.exercises.length;
    const maxStepIndex = totalSteps - 1;

    if (maxStepIndex < 0 || draft.stepIndex > maxStepIndex || draft.completedSteps > totalSteps) {
      return null;
    }

    const activeExercise = seedState.lesson.exercises[draft.stepIndex];
    if (!activeExercise) {
      return null;
    }

    if (draft.status === "feedback") {
      if (!draft.feedback || draft.feedback.exerciseId !== activeExercise.id) {
        return null;
      }
    }

    if (draft.status === "in_progress" && draft.feedback !== null) {
      return null;
    }

    return {
      ...seedState,
      stepIndex: draft.stepIndex,
      status: draft.status,
      attemptsByExerciseId: draft.attemptsByExerciseId,
      feedback: draft.feedback,
      score: draft.score,
      completedSteps: draft.completedSteps,
    };
  };

  useEffect(() => {
    if (!lessonPayload) {
      setSessionState(null);
      setHasResolvedDraftHydration(true);
      setResumeNoticeKey(null);
      return;
    }

    const seedState = createLessonSessionState(lessonPayload);
    let isActive = true;

    setSessionState(seedState);
    setHasResolvedDraftHydration(false);
    setResumeNoticeKey(null);
    setSpeakingPermissionState("unknown");
    speakingEventPersistRef.current = null;
    mistakeEventPersistRef.current = null;
    feedbackHapticRef.current = null;
    completionHapticRef.current = null;
    completionPersistRef.current = null;
    setCompletionXpSummary(null);

    if (!lesson) {
      setHasResolvedDraftHydration(true);
      return () => {
        isActive = false;
      };
    }

    void readPersistedLessonDraft(lesson.id)
      .then((draft) => {
        if (!isActive || !draft) {
          return;
        }

        const hydrated = hydrateSessionFromDraft(seedState, draft);

        if (!hydrated) {
          void clearPersistedLessonDraft(lesson.id).catch(() => undefined);
          setResumeNoticeKey("resume.fallbackFreshStart");
          return;
        }

        setSessionState(hydrated);
        setResumeNoticeKey("resume.restoredNotice");
      })
      .catch(() => {
        if (!isActive) {
          return;
        }

        setResumeNoticeKey("resume.fallbackFreshStart");
      })
      .finally(() => {
        if (!isActive) {
          return;
        }

        setHasResolvedDraftHydration(true);
      });

    return () => {
      isActive = false;
    };
  }, [lesson, lessonPayload]);

  useEffect(() => {
    if (!lesson || !sessionState || !hasResolvedDraftHydration) {
      return;
    }

    if (sessionState.status === "completed") {
      void clearPersistedLessonDraft(lesson.id).catch(() => undefined);
      return;
    }

    void persistLessonDraft({
      lessonId: lesson.id,
      stepIndex: sessionState.stepIndex,
      status: sessionState.status,
      attemptsByExerciseId: sessionState.attemptsByExerciseId,
      feedback: sessionState.feedback,
      score: sessionState.score,
      completedSteps: sessionState.completedSteps,
    }).catch(() => undefined);
  }, [hasResolvedDraftHydration, lesson, sessionState]);

  useEffect(() => {
    if (!lesson || !sessionState || sessionState.status !== "feedback" || !sessionState.feedback) {
      return;
    }

    const exercise = sessionState.lesson.exercises[sessionState.stepIndex];
    if (!exercise) {
      return;
    }

    const eventId = `${lesson.id}:${exercise.id}:${sessionState.feedback.attempt}:${
      sessionState.feedback.isCorrect ? "correct" : "incorrect"
    }`;
    if (feedbackHapticRef.current === eventId) {
      return;
    }

    feedbackHapticRef.current = eventId;
    void triggerSemanticHaptic(
      sessionState.feedback.isCorrect ? "correct-answer" : "incorrect-answer"
    );
  }, [lesson, sessionState]);

  useEffect(() => {
    if (!lesson || !sessionState || sessionState.status !== "feedback" || !sessionState.feedback) {
      return;
    }

    const exercise = sessionState.lesson.exercises[sessionState.stepIndex];
    if (!exercise || exercise.type !== "speak_repeat") {
      return;
    }

    const submittedAnswer = sessionState.feedback.submittedAnswer;
    if (typeof submittedAnswer !== "object" || !submittedAnswer || !("status" in submittedAnswer)) {
      return;
    }

    const speakingFeedback = sessionState.feedback.speakingFeedback;
    if (!speakingFeedback) {
      return;
    }

    const attemptId = buildSpeakingAttemptId(lesson.id, exercise.id, sessionState.feedback.attempt);
    if (speakingEventPersistRef.current === attemptId) {
      return;
    }

    speakingEventPersistRef.current = attemptId;
    const capturedAt = new Date().toISOString();

    const status =
      submittedAnswer.status === "recorded" ||
      submittedAnswer.status === "permission_denied" ||
      submittedAnswer.status === "unavailable"
        ? submittedAnswer.status
        : "unavailable";

    void persistSpeakingAttemptEvent(
      {
        attemptId,
        lessonId: lesson.id,
        promptId: exercise.promptKey,
        exerciseId: exercise.id,
        attempt: sessionState.feedback.attempt,
        status,
        band: speakingFeedback.band,
        hintCategory: speakingFeedback.hintCategory,
        reliability: speakingFeedback.reliability,
        source: speakingFeedback.source,
        fallbackReason: speakingFeedback.fallbackReason,
        numericScore: speakingFeedback.numericScore,
        hintPolicyKey: exercise.hintPolicyKey,
        recordingUri:
          typeof submittedAnswer.recordingUri === "string" ? submittedAnswer.recordingUri : null,
        durationMs: typeof submittedAnswer.durationMs === "number" ? submittedAnswer.durationMs : null,
      },
      undefined,
      capturedAt
    )
      .then(async (result) => {
        if (!result.stored) {
          return;
        }

        await appendOfflineOperation({
          opId: `offline-op:speaking:${attemptId}`,
          userId: null,
          type: "speaking_attempt",
          payload: {
            event: result.event,
          },
        }, undefined, capturedAt);
      })
      .catch(() => {
        if (speakingEventPersistRef.current === attemptId) {
          speakingEventPersistRef.current = null;
        }
      });
  }, [lesson, sessionState]);

  useEffect(() => {
    if (!lesson || !sessionState || sessionState.status !== "feedback" || !sessionState.feedback) {
      return;
    }

    if (sessionState.feedback.isCorrect) {
      return;
    }

    const exercise = sessionState.lesson.exercises[sessionState.stepIndex];
    if (!exercise) {
      return;
    }

    const eventId = `${lesson.id}:${exercise.id}:${sessionState.feedback.attempt}:mistake`;
    if (mistakeEventPersistRef.current === eventId) {
      return;
    }

    mistakeEventPersistRef.current = eventId;
    const capturedAt = new Date().toISOString();

    void persistMistakeEvent({
      eventId,
      lessonId: lesson.id,
      exerciseType: exercise.type,
      hintKey: sessionState.feedback.hintKey,
    },
    undefined,
    capturedAt)
      .then(async (result) => {
        if (!result.stored) {
          return;
        }

        await appendOfflineOperation({
          opId: `offline-op:mistake:${eventId}`,
          userId: null,
          type: "mistake_event",
          payload: {
            eventId,
            lessonId: lesson.id,
            exerciseType: exercise.type,
            hintKey: sessionState.feedback?.hintKey ?? null,
            capturedAt,
          },
        });
      })
      .catch(() => {
        if (mistakeEventPersistRef.current === eventId) {
          mistakeEventPersistRef.current = null;
        }
      });
  }, [lesson, sessionState]);

  useEffect(() => {
    if (!lesson || !sessionState || sessionState.status !== "completed") {
      return;
    }

    const eventId = `${lesson.id}:${sessionState.score}:${sessionState.completedSteps}:complete`;
    if (completionHapticRef.current === eventId) {
      return;
    }

    completionHapticRef.current = eventId;
    void triggerSemanticHaptic("lesson-complete");
  }, [lesson, sessionState]);

  useEffect(() => {
    if (!lesson || !lessonPayload || !sessionState || sessionState.status !== "completed") {
      return;
    }

    const totalExercises = lessonPayload.exercises.length;
    const attempts = Object.values(sessionState.attemptsByExerciseId).reduce(
      (total, attemptCount) => total + attemptCount,
      0
    );
    const accuracy = calculateAccuracy(sessionState.score, totalExercises);
    const passed = evaluateLessonPass(
      {
        totalAnswers: totalExercises,
        correctAnswers: sessionState.score,
        accuracy,
      },
      lesson.passRule
    );
    const completionSignature = [
      lesson.id,
      sessionState.score,
      attempts,
      passed ? "passed" : "failed",
    ].join(":");

    if (completionPersistRef.current === completionSignature) {
      return;
    }

    completionPersistRef.current = completionSignature;
    let isActive = true;

    void (async () => {
      try {
        const completedAt = new Date().toISOString();
        const beforeLedger = await readProgressionLedger();
        const beforeTotalXp = selectTotalXp(activeCourse, beforeLedger);
        const persistedRecord = await persistLessonProgress(
          {
            lessonId: lesson.id,
            attempts,
            accuracy,
            passed,
            rewardProfile: lesson.rewardProfile,
            introducedItemIds: lesson.introducedItemIds,
            reviewItemIds: lesson.reviewItemIds,
            heartsUsed: Math.max(0, totalExercises - sessionState.score),
            isCheckpoint: lesson.isCheckpoint,
            mistakeItemIds: passed ? [] : lesson.reviewItemIds.slice(0, 3),
          },
          undefined,
          completedAt
        );
        const afterLedger = {
          ...beforeLedger,
          [lesson.id]: persistedRecord,
        };
        const afterTotalXp = selectTotalXp(activeCourse, afterLedger);
        const delta = Math.max(0, afterTotalXp - beforeTotalXp);

        if (isActive) {
          setCompletionXpSummary({
            delta,
            total: afterTotalXp,
          });
        }

        await appendOfflineOperation({
          opId: `offline-op:progress:${completionSignature}`,
          userId: null,
          type: "lesson_progress",
          payload: {
            lessonId: lesson.id,
            record: persistedRecord,
          },
        }, undefined, completedAt);

        void triggerPersistedSessionSync("lesson-progress").catch(() => undefined);
      } catch (_error) {
        if (isActive) {
          setCompletionXpSummary(null);
        }
      }
    })();

    return () => {
      isActive = false;
    };
  }, [activeCourse, lesson, lessonPayload, sessionState]);

  useEffect(() => {
    const continueLatencyBoundary = continueLatencyBoundaryRef.current;
    if (!continueLatencyBoundary || !sessionState) {
      return;
    }

    const tracker = getLessonLatencyTracker();
    if (sessionState.status === "in_progress") {
      tracker.end("nextExerciseReadyMs", continueLatencyBoundary);
      continueLatencyBoundaryRef.current = null;
      reportSharedLessonLatencySnapshot();
      return;
    }

    if (sessionState.status === "completed") {
      tracker.discard("nextExerciseReadyMs", continueLatencyBoundary);
      continueLatencyBoundaryRef.current = null;
      reportSharedLessonLatencySnapshot();
    }
  }, [sessionState]);

  if (!lesson || !lessonPayload || !sessionState) {
    return (
      <AppScreenShell backdropVariant="lesson" scroll={false} variant="centered">
        <SurfaceCard depth="floating" variant="accent">
          <Text style={styles.errorText} testID="lesson-session-missing">
            {t("lessonObjective.missingLesson", { ns: "curriculum" })}
          </Text>
        </SurfaceCard>
      </AppScreenShell>
    );
  }

  const currentExercise = getCurrentExercise(sessionState);
  const sequenceEntry = selectCurrentLessonSequenceEntry(
    sessionState.lesson.exercises,
    sessionState.stepIndex
  );
  const currentAttempt = currentExercise ? sessionState.attemptsByExerciseId[currentExercise.id] ?? 0 : 0;
  const activeListenExercise =
    currentExercise?.type === "listen_select" || currentExercise?.type === "listen_type"
      ? currentExercise
      : null;
  const activeSpeakExercise = currentExercise?.type === "speak_repeat" ? currentExercise : null;
  const targetLanguage = activeCourse.localePair.target === "mn" ? "mn" : "en";
  const fixedLessonT = i18n.getFixedT(targetLanguage, "lesson");
  const speechLanguage = TTS_LANGUAGE_BY_TARGET[targetLanguage];
  const listenAudioController = useLessonAudioController({
    promptId: activeListenExercise?.id ?? null,
    assetId: activeListenExercise?.audio.assetId ?? null,
    autoplay: activeListenExercise?.audio.autoplay ?? false,
    rateOptions: activeListenExercise?.audio.speedOptions,
    speechLanguage,
    speechText: resolveListenSpeechText(activeListenExercise, targetLanguage, fixedLessonT),
  });
  const speakRepeatAudioController = useLessonAudioController({
    promptId: activeSpeakExercise?.id ?? null,
    assetId: activeSpeakExercise?.referenceAudio.assetId ?? null,
    autoplay: activeSpeakExercise?.referenceAudio.autoplay ?? false,
    rateOptions: activeSpeakExercise?.referenceAudio.speedOptions,
    speechLanguage,
    speechText: resolveSpeakSpeechText(activeSpeakExercise, targetLanguage, fixedLessonT),
  });
  const shouldShowListenTranscript = activeListenExercise !== null && currentAttempt > 0;
  const speakingPermissionFallbackKey =
    speakingPermissionState === "denied"
      ? "speaking.permission.denied"
      : speakingPermissionState === "unavailable"
        ? "speaking.permission.unavailable"
        : null;

  const requestSpeakingPermission = async (): Promise<SpeakRepeatPermissionState> => {
    if (
      typeof Audio.getPermissionsAsync !== "function" ||
      typeof Audio.requestPermissionsAsync !== "function"
    ) {
      setSpeakingPermissionState("unavailable");
      return "unavailable";
    }

    try {
      const currentPermission = await Audio.getPermissionsAsync();
      const currentStatus = currentPermission?.status;

      if (currentStatus === "granted") {
        setSpeakingPermissionState("granted");
        return "granted";
      }

      const requestedPermission = await Audio.requestPermissionsAsync();
      const requestedStatus = requestedPermission?.status;
      const nextState: SpeakRepeatPermissionState =
        requestedStatus === "granted" ? "granted" : requestedStatus === "denied" ? "denied" : "unavailable";

      setSpeakingPermissionState(nextState);
      return nextState;
    } catch {
      setSpeakingPermissionState("unavailable");
      return "unavailable";
    }
  };

  const completionTotalSteps = lessonPayload.exercises.length;
  const completionAccuracy =
    completionTotalSteps > 0 ? Math.round((sessionState.score / completionTotalSteps) * 100) : 0;
  const completionProgressRatio =
    sessionState.status === "completed"
      ? 1
      : completionTotalSteps > 0
        ? sessionState.completedSteps / completionTotalSteps
        : 0;
  const completionProgressWidth = useProgressAnimation(completionProgressRatio);
  const triggerSelectionHaptic = () => {
    void triggerSemanticHaptic("selection");
  };

  if (sessionState.status === "completed" || !currentExercise) {
    return (
      <AppScreenShell backdropVariant="lesson" scroll={false} testID="lesson-session-complete" variant="centered">
        <Animated.View style={completionCardMotion}>
          <SurfaceCard depth="floating" style={styles.completeCard}>
            <View style={styles.completeBadge} testID="lesson-session-complete-badge">
              <Text style={styles.completeBadgeText}>
                {t("progress.completedLabel", { ns: "lesson" })}
              </Text>
            </View>
            <SectionHeading
              align="center"
              description={t("session.completeBody", {
                ns: "lesson",
                score: sessionState.score,
                total: completionTotalSteps,
              })}
              title={t("session.completeTitle", { ns: "lesson" })}
            />
            <MascotReactionSurface
              badge={t("reaction.completionBadge", {
                ns: "lesson",
                defaultValue: "Хичээл дууслаа",
              })}
              body={t("reaction.completionBody", {
                ns: "lesson",
                defaultValue: "Энэ хичээлийн ахиц хадгалагдлаа. Одоо замын дараагийн алхам руу шилжиж болно.",
              })}
              intensity="medium"
              role="celebrate"
              style={styles.completionReaction}
              surface="lesson"
              testID="lesson-session-complete-reaction"
              title={t("reaction.completionTitle", {
                ns: "lesson",
                defaultValue: "Ахиц тань баталгаажлаа",
              })}
            />
            <View style={styles.completeStatsRow} testID="lesson-session-complete-stats">
              <View style={styles.completeStatPill}>
                <Text style={styles.completeStatText}>
                  {t("session.completeScoreSummary", {
                    ns: "lesson",
                    score: sessionState.score,
                    total: completionTotalSteps,
                    defaultValue: "Оноо: {{score}}/{{total}}",
                  })}
                </Text>
              </View>
              <View style={styles.completeStatPill}>
                <Text style={styles.completeStatText}>
                  {t("session.completeAccuracySummary", {
                    ns: "lesson",
                    accuracy: completionAccuracy,
                    defaultValue: "Нарийвчлал: {{accuracy}}%",
                  })}
                </Text>
              </View>
            </View>
            <View style={styles.completeProgressTrack} testID="lesson-session-complete-progress-track">
              <Animated.View
                style={[styles.completeProgressFill, { width: completionProgressWidth }]}
                testID="lesson-session-complete-progress-fill"
              />
            </View>
            <Text style={styles.completeNextAction} testID="lesson-session-complete-next-action">
              {t("session.completeNextAction", {
                ns: "lesson",
                defaultValue: "Одоо замын дараагийн хичээлийг үргэлжлүүлж болно.",
              })}
            </Text>
            {completionXpSummary ? (
              <View style={styles.xpSummary} testID="lesson-session-xp-summary">
                <Text style={styles.xpDelta} testID="lesson-session-xp-delta">
                  {t("lessonCompletion.xpDelta", {
                    ns: "progress",
                    xp: completionXpSummary.delta,
                    defaultValue: "+{{xp}} XP",
                  })}
                </Text>
                <Text style={styles.xpTotal} testID="lesson-session-xp-total">
                  {t("lessonCompletion.xpTotal", {
                    ns: "progress",
                    xp: completionXpSummary.total,
                    defaultValue: "Нийт XP: {{xp}}",
                  })}
                </Text>
              </View>
            ) : null}
            <AppButton
              label={t("actions.returnToPath", { ns: "lesson" })}
              onPress={() => {
                triggerSelectionHaptic();
                navigation.navigate("CoursePath");
              }}
              testID="lesson-session-finish"
            />
          </SurfaceCard>
        </Animated.View>
      </AppScreenShell>
    );
  }

  return (
    <LessonScreenShell
      completedSteps={sessionState.completedSteps}
      feedback={sessionState.feedback}
      objective={t(lesson.objectiveKey, { ns: "curriculum" })}
      onContinue={() => {
        triggerSelectionHaptic();
        setSessionState((state) => {
          if (!state || state.status !== "feedback") {
            return state;
          }

          const exerciseId = state.lesson.exercises[state.stepIndex]?.id ?? `step-${state.stepIndex}`;
          const boundaryId = `${state.lesson.lessonId}:${exerciseId}:${state.stepIndex}`;
          continueLatencyBoundaryRef.current = boundaryId;
          getLessonLatencyTracker().begin("nextExerciseReadyMs", boundaryId);

          return continueAfterFeedback(state);
        });
      }}
      onRetry={() => {
        triggerSelectionHaptic();
        setSessionState((state) => (state ? retryExercise(state) : state));
      }}
      score={sessionState.score}
      sequenceEntry={sequenceEntry}
      status={sessionState.status}
      title={t(lesson.titleKey, { ns: "curriculum" })}
      totalSteps={lessonPayload.exercises.length}
    >
      {resumeNoticeKey ? (
        <Text style={styles.resumeNotice} testID="lesson-session-resume-notice">
          {t(resumeNoticeKey, { ns: "lesson" })}
        </Text>
      ) : null}
      {activeSpeakExercise && speakingPermissionFallbackKey ? (
        <Text style={styles.speakingFallbackNotice} testID="lesson-session-speaking-fallback-notice">
          {t(speakingPermissionFallbackKey, { ns: "lesson" })}
        </Text>
      ) : null}
      <Text style={styles.exerciseMeta} testID="lesson-current-type">
        {currentExercise.type}
      </Text>
      <Text style={styles.exerciseMeta} testID="lesson-current-difficulty">
        {currentExercise.difficulty}
      </Text>
      <ExerciseRenderer
        attemptCount={currentAttempt}
        disabled={sessionState.status === "feedback"}
        exercise={currentExercise}
        listenSelectAudioController={listenAudioController}
        mongolianScriptMode={mongolianScriptMode}
        onRequestSpeakingPermission={requestSpeakingPermission}
        onSubmit={(answer: ExerciseAnswer) => {
          if (currentExercise.type === "speak_repeat") {
            if (typeof answer === "object" && answer && "status" in answer) {
              if (answer.status === "recorded") {
                setSpeakingPermissionState("granted");
              } else if (answer.status === "permission_denied") {
                setSpeakingPermissionState("denied");
              } else {
                setSpeakingPermissionState("unavailable");
              }
            }
          }

          setSessionState((state) => (state ? submitExerciseAnswer(state, answer) : state));
        }}
        speakRepeatAudioController={speakRepeatAudioController}
        speakingPermissionState={speakingPermissionState}
        showTranscript={shouldShowListenTranscript}
      />
      <AppButton
        block={false}
        label={t("actions.finishNow", { ns: "lesson" })}
        onPress={() => {
          triggerSelectionHaptic();
          setSessionState((state) => (state ? finishLessonSession(state) : state));
        }}
        style={styles.endButton}
        testID="lesson-session-end"
        variant="ghost"
      />
    </LessonScreenShell>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  StyleSheet.create({
    errorText: {
      color: theme.colors.status.danger,
      ...theme.typography.body,
    },
    exerciseMeta: {
      height: 0,
      opacity: 0,
      color: theme.colors.text.tertiary,
      textTransform: "uppercase",
      ...theme.typography.caption,
    },
    resumeNotice: {
      color: theme.colors.text.accent,
      ...theme.typography.caption,
    },
    speakingFallbackNotice: {
      color: theme.colors.status.warning,
      ...theme.typography.caption,
    },
    endButton: {
      alignSelf: "flex-start",
      marginTop: theme.spacing.sm,
    },
    completeCard: {
      alignItems: "center",
      gap: theme.spacing.md,
    },
    completeStatsRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      justifyContent: "center",
      gap: theme.spacing.sm,
    },
    completeStatPill: {
      borderRadius: theme.radius.pill,
      borderWidth: 1,
      borderColor: theme.colors.border.subtle,
      backgroundColor: theme.colors.surface.secondary,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.xs,
    },
    completeStatText: {
      color: theme.colors.text.secondary,
      ...theme.typography.caption,
    },
    completeProgressTrack: {
      width: "100%",
      maxWidth: 280,
      height: 10,
      borderRadius: theme.radius.pill,
      borderWidth: 1,
      borderColor: theme.colors.border.subtle,
      overflow: "hidden",
      backgroundColor: theme.colors.background.chrome,
    },
    completeProgressFill: {
      width: "100%",
      height: "100%",
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.status.notification,
    },
    completeNextAction: {
      color: theme.colors.text.secondary,
      textAlign: "center",
      ...theme.typography.body,
    },
    completionReaction: {
      marginTop: theme.spacing.xs,
    },
    completeBadge: {
      alignSelf: "center",
      borderRadius: theme.radius.pill,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.xs,
      backgroundColor: theme.colors.surface.accentSoft,
      borderWidth: 1,
      borderColor: theme.colors.border.subtle,
    },
    completeBadgeText: {
      color: theme.colors.text.accent,
      ...theme.typography.caption,
    },
    xpSummary: {
      alignItems: "center",
      gap: theme.spacing.xxs,
    },
    xpDelta: {
      color: theme.colors.text.accent,
      ...theme.typography.bodyStrong,
    },
    xpTotal: {
      color: theme.colors.text.secondary,
      ...theme.typography.caption,
    },
  });
