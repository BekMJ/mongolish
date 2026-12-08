import { useCallback, useEffect, useMemo, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { AppButton } from "../../../ui/components/AppButton";
import { AppScreenShell } from "../../../ui/components/AppScreenShell";
import { SectionHeading } from "../../../ui/components/SectionHeading";
import { StateChip } from "../../../ui/components/StateChip";
import { SurfaceCard } from "../../../ui/components/SurfaceCard";
import { SyncStatusCard, type SyncStatusCardTone } from "../../../ui/components/SyncStatusCard";
import { MascotReactionSurface } from "../../../ui/mascot/MascotReactionSurface";
import { useAppTheme } from "../../../ui/theme/ThemeProvider";
import { readPersistedOnboardingPlacement } from "../../onboarding/state/onboardingPlacementStore";
import { readPersistedLearningDirection } from "../state/learningDirectionStore";
import type { LearningDirectionId } from "../types/learningDirection";
import {
  buildOfflinePackManifest,
  formatPackSizeMb,
} from "../../offline/manifest/offlinePackManifest";
import {
  getOfflinePackStatus,
  markOfflinePackDownloaded,
  OfflinePackRecord,
  readOfflinePackRecords,
  removeOfflinePack,
  startOfflinePackDownload,
} from "../../offline/storage/offlinePackStorage";
import { getPlayableCourseForDirection } from "../content/courseRegistry";
import { JourneyStageSection } from "../components/JourneyStageSection";
import type { ProficiencyStageId } from "../config/learningProgression";
import { CurriculumStackParamList } from "../navigation/CurriculumStack";
import {
  buildPathJourneyModel,
  type JourneyNode,
  type JourneyStageSection as JourneyStageSectionModel,
} from "../progression/pathJourneyModel";
import { ProgressionLedger, readProgressionLedger } from "../progression/progressionLedger";
import { useSession } from "../../session/providers/SessionProvider";
import { isSyncTransportEnabled } from "../../sync/config/syncFeatureFlags";
import { readLatestSyncHealthDiagnostic } from "../../sync/diagnostics/syncHealthDiagnostics";
import { triggerAuthenticatedSync } from "../../sync/orchestration/syncOrchestrator";
import {
  resolveSyncStatusCopy,
  selectSyncStatusViewModel,
  type SyncStatusViewModel,
} from "../../sync/selectors/syncStatusViewModel";
import { readAccountSyncState } from "../../sync/storage/syncStateStorage";

type Props = NativeStackScreenProps<CurriculumStackParamList, "CoursePath">;

const resolveSyncStatusTone = (
  syncStatus: SyncStatusViewModel | null
): SyncStatusCardTone => {
  if (!syncStatus) {
    return "neutral";
  }

  if (syncStatus.kind === "healthy") {
    return "success";
  }

  if (syncStatus.kind === "attention") {
    return "danger";
  }

  if (syncStatus.kind === "pending") {
    return "warning";
  }

  return "neutral";
};

export function CoursePathScreen({ navigation }: Props) {
  const { t } = useTranslation("curriculum");
  const { state } = useSession();
  const theme = useAppTheme();
  const styles = createStyles(theme);
  const [progressionLedger, setProgressionLedger] = useState<ProgressionLedger>({});
  const [learningDirectionId, setLearningDirectionId] = useState<LearningDirectionId>("mn_to_en");
  const [placementStage, setPlacementStage] = useState<ProficiencyStageId | null>(null);
  const [offlinePackRecords, setOfflinePackRecords] = useState<Record<string, OfflinePackRecord>>({});
  const [syncStatus, setSyncStatus] = useState<SyncStatusViewModel | null>(null);
  const [syncRetryInFlight, setSyncRetryInFlight] = useState(false);
  const [dismissedMilestoneReactionKey, setDismissedMilestoneReactionKey] = useState<string | null>(null);
  const activeCourse = getPlayableCourseForDirection(learningDirectionId);
  const journey = buildPathJourneyModel({
    course: activeCourse,
    learningDirectionId,
    ledger: progressionLedger,
    placementStage,
  });
  const milestoneReaction = useMemo(() => {
    const activeMilestoneStage = journey.sections.find(
      (section) => section.isMilestoneStage && (section.state === "current" || section.state === "completed")
    );

    if (activeMilestoneStage) {
      const stageTitle = t(activeMilestoneStage.titleKey);

      return {
        key: `journey-reached:${activeMilestoneStage.id}:${activeMilestoneStage.state}:${activeMilestoneStage.completedNodeCount}`,
        badge: t("coursePath.milestoneReactionBadge", {
          defaultValue: "Чухал шат",
        }),
        title: t("coursePath.milestoneReachedReactionTitle", {
          stage: stageTitle,
          defaultValue: "{{stage}} шатанд хүрлээ",
        }),
        body: t("coursePath.milestoneReachedReactionBody", {
          stage: stageTitle,
          defaultValue: "Энэ шат одоо таны бодит ахицын хэсэг боллоо. Эндээс дараагийн зангилаанууд илүү утгатай нээгдэнэ.",
        }),
        intensity: "medium" as const,
        role: "celebrate" as const,
      };
    }

    const upcomingMilestone = journey.futureMilestones[0];
    if (!upcomingMilestone) {
      return null;
    }

    return {
      key: `journey-next:${upcomingMilestone.id}:${upcomingMilestone.state}`,
      badge: t("coursePath.milestoneReactionBadge", {
        defaultValue: "Чухал шат",
      }),
      title: t("coursePath.milestoneUpcomingReactionTitle", {
        stage: t(upcomingMilestone.titleKey),
        defaultValue: "{{stage}} шат ойртож байна",
      }),
      body: t("coursePath.milestoneUpcomingReactionBody", {
        defaultValue: "Одоогийн зангилаагаа үргэлжлүүлбэл замын дараагийн том үсрэлтийн шат руу шууд орно.",
      }),
      intensity: "low" as const,
      role: "encourage" as const,
    };
  }, [journey.futureMilestones, journey.sections, t]);
  const visibleMilestoneReaction =
    milestoneReaction && dismissedMilestoneReactionKey !== milestoneReaction.key ? milestoneReaction : null;
  const syncStatusCopy = syncStatus ? resolveSyncStatusCopy(syncStatus) : null;

  useEffect(() => {
    if (!milestoneReaction) {
      setDismissedMilestoneReactionKey(null);
      return;
    }

    setDismissedMilestoneReactionKey((current) => (current === milestoneReaction.key ? current : null));
  }, [milestoneReaction]);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      const syncProgressionLedger = async (retryInFlight = false) => {
        try {
          const [ledger, packs, placement, selectedLearningDirection, accountSyncState] = await Promise.all([
            readProgressionLedger(),
            readOfflinePackRecords(),
            readPersistedOnboardingPlacement(),
            readPersistedLearningDirection(),
            state.status === "authenticated"
              ? readAccountSyncState(state.authSession.userId)
              : Promise.resolve(null),
          ]);
          const syncDiagnostic =
            state.status === "authenticated"
              ? readLatestSyncHealthDiagnostic(state.authSession.userId)
              : null;
          if (active) {
            setProgressionLedger(ledger);
            setLearningDirectionId(selectedLearningDirection);
            setOfflinePackRecords(packs);
            setPlacementStage(placement?.recommended_stage ?? null);
            setSyncStatus(
              state.status === "authenticated"
                ? selectSyncStatusViewModel({
                    accountState: accountSyncState,
                    diagnostic: syncDiagnostic,
                    retryInFlight,
                    transportEnabled: isSyncTransportEnabled(),
                  })
                : null
            );
          }
        } catch (_error) {
          if (active) {
            setProgressionLedger({});
            setOfflinePackRecords({});
            setPlacementStage(null);
            setSyncStatus(null);
          }
        }
      };

      void syncProgressionLedger();

      return () => {
        active = false;
      };
    }, [state])
  );

  const handleRetrySync = useCallback(() => {
    if (state.status !== "authenticated" || syncRetryInFlight) {
      return;
    }

    const runRetry = async () => {
      setSyncRetryInFlight(true);

      try {
        await triggerAuthenticatedSync({
          userId: state.authSession.userId,
          trigger: "manual-retry",
        });
      } catch (_error) {
        // Status refresh below will surface the current state.
      } finally {
        const accountSyncState = await readAccountSyncState(state.authSession.userId);
        const syncDiagnostic = readLatestSyncHealthDiagnostic(state.authSession.userId);
        setSyncStatus(
          selectSyncStatusViewModel({
            accountState: accountSyncState,
            diagnostic: syncDiagnostic,
            retryInFlight: false,
            transportEnabled: isSyncTransportEnabled(),
          })
        );
        setSyncRetryInFlight(false);
      }
    };

    void runRetry();
  }, [state, syncRetryInFlight]);

  const refreshOfflinePackRecords = async () => {
    const packs = await readOfflinePackRecords();
    setOfflinePackRecords(packs);
  };

  const handleDownloadPack = (unitId: string) => {
    const runDownload = async () => {
      try {
        const manifest = buildOfflinePackManifest({
          course: activeCourse,
          unitId,
        });
        await startOfflinePackDownload(manifest);
        await markOfflinePackDownloaded(manifest.packId, {});
      } catch (_error) {
        // Keep curriculum interaction non-blocking if bounded-pack rules reject this action.
      } finally {
        await refreshOfflinePackRecords();
      }
    };

    void runDownload();
  };

  const handleRemovePack = (unitId: string) => {
    const runRemove = async () => {
      try {
        const manifest = buildOfflinePackManifest({
          course: activeCourse,
          unitId,
        });
        await removeOfflinePack(manifest.packId);
      } catch (_error) {
        // Ignore remove failures to preserve curriculum navigation.
      } finally {
        await refreshOfflinePackRecords();
      }
    };

    void runRemove();
  };

  const handleLessonPress = (node: JourneyNode) => {
    if (node.state === "locked") {
      return;
    }

    navigation.navigate("LessonObjective", { lessonId: node.id });
  };

  const toOfflineStatusLabel = (status: string): string => {
    if (status === "downloaded") {
      return t("coursePath.offlineStatusDownloaded");
    }

    if (status === "downloading") {
      return t("coursePath.offlineStatusDownloading");
    }

    if (status === "failed") {
      return t("coursePath.offlineStatusFailed");
    }

    if (status === "removing") {
      return t("coursePath.offlineStatusRemoving");
    }

    return t("coursePath.offlineStatusNotDownloaded");
  };

  const getStageBadgeLabel = (section: JourneyStageSectionModel): string | null => {
    if (section.state === "current") {
      return t("coursePath.currentStageBadge");
    }

    if (section.state === "completed") {
      return t("coursePath.completedStageBadge");
    }

    if (section.isPlacementStage) {
      return t("coursePath.placementUnlockedBadge");
    }

    if (section.isMilestoneStage) {
      return t("coursePath.milestoneBadge");
    }

    return null;
  };

  const getNodeTypeLabel = (node: JourneyNode): string => {
    if (node.kind === "personalized_practice") {
      return t("coursePath.personalizedPracticeNodeLabel");
    }

    if (node.kind === "checkpoint") {
      return t("coursePath.checkpointNodeLabel");
    }

    if (node.kind === "review") {
      return t("coursePath.reviewNodeLabel");
    }

    return t("coursePath.lessonNodeLabel");
  };

  const getNodeStatusLabel = (node: JourneyNode): string => {
    if (node.state === "completed") {
      return t("coursePath.completedNodeLabel");
    }

    if (node.state === "current") {
      return node.isPlacementEntry
        ? t("coursePath.placementNodeLabel")
        : t("coursePath.currentNodeLabel");
    }

    if (node.state === "locked") {
      return t("coursePath.lockedNodeLabel");
    }

    return t("coursePath.availableNodeLabel");
  };

  const buildOfflineCard = (section: JourneyStageSectionModel) => {
    const primaryUnit = section.units[0];

    if (!primaryUnit) {
      return null;
    }

    const manifest = buildOfflinePackManifest({
      course: activeCourse,
      unitId: primaryUnit.id,
    });
    const packRecord = offlinePackRecords[manifest.packId];
    const packStatus = getOfflinePackStatus(manifest.packId, offlinePackRecords);
    const isBusy = packStatus === "downloading" || packStatus === "removing";
    const showRemove = packStatus === "downloaded";
    const statusLabel = toOfflineStatusLabel(packStatus);

    return (
      <SurfaceCard
        depth="flat"
        padding="compact"
        style={styles.packCard}
        testID={`journey-stage-pack-${section.id}`}
        variant="secondary"
      >
        <Text style={styles.packTitle}>{t("coursePath.packSectionTitle")}</Text>
        <Text style={styles.packMeta}>
          {t("coursePath.offlineStatusLabel")} {statusLabel}
        </Text>
        <Text style={styles.packMeta}>
          {t("coursePath.offlinePackSize", {
            sizeMb: formatPackSizeMb(manifest.estimatedSizeBytes),
          })}
        </Text>
        {packRecord?.errorCode ? (
          <Text style={styles.packError}>{packRecord.errorCode}</Text>
        ) : null}
        <AppButton
          disabled={isBusy}
          label={showRemove ? t("coursePath.removePackCta") : t("coursePath.downloadPackCta")}
          onPress={() => (showRemove ? handleRemovePack(primaryUnit.id) : handleDownloadPack(primaryUnit.id))}
          testID={`course-pack-action-${primaryUnit.id}`}
          variant={showRemove ? "ghost" : "secondary"}
        />
      </SurfaceCard>
    );
  };

  const currentStageTitle =
    journey.currentStageId
      ? t(
          journey.sections.find((section) => section.id === journey.currentStageId)?.titleKey ??
            "progressionStages.survivalBasics.title"
        )
      : t("coursePath.title");
  const nextMilestoneTitle =
    journey.nextMilestoneStageId
      ? t(
          journey.futureMilestones.find((stage) => stage.id === journey.nextMilestoneStageId)?.titleKey ??
            "progressionStages.basicConversation.title"
        )
      : currentStageTitle;

  return (
    <AppScreenShell contentContainerStyle={styles.content} testID="course-path-screen" variant="dense">
      <SectionHeading
        description={t("coursePath.subtitle")}
        testID="course-path-heading"
        title={t("coursePath.title")}
      />
      {state.status === "authenticated" && syncStatus && syncStatusCopy ? (
        <SyncStatusCard
          actionDisabled={syncRetryInFlight}
          actionLabel={
            syncStatusCopy.actionLabelKey
              ? t(syncStatusCopy.actionLabelKey, {
                  ns: "progress",
                  defaultValue: syncStatusCopy.actionLabelFallback ?? "",
                })
              : null
          }
          badgeLabel={t(syncStatusCopy.badgeKey, {
            ns: "progress",
            defaultValue: syncStatusCopy.badgeFallback,
          })}
          body={t(syncStatusCopy.bodyKey, {
            ns: "progress",
            defaultValue: syncStatusCopy.bodyFallback,
          })}
          eyebrow={t("coursePath.syncStatusEyebrow", {
            defaultValue: "Бүртгэлийн төлөв",
          })}
          meta={
            syncStatusCopy.metaKey
              ? t(syncStatusCopy.metaKey, {
                  ns: "progress",
                  defaultValue: syncStatusCopy.metaFallback ?? "",
                  ...(syncStatusCopy.metaParams ?? {}),
                })
              : null
          }
          onPressAction={syncStatus.retryAvailable ? handleRetrySync : undefined}
          testID="journey-sync-status"
          title={t("coursePath.syncStatusTitle", {
            defaultValue: "Ахицын синк",
          })}
          tone={resolveSyncStatusTone(syncStatus)}
        />
      ) : null}
      <SurfaceCard depth="floating" style={styles.overviewCard} testID="journey-overview-card" variant="accent">
        <View style={styles.overviewHeader}>
          <Text style={styles.overviewEyebrow}>{t("coursePath.journeyOverviewEyebrow")}</Text>
          <StateChip
            disabled
            label={`${journey.sections.reduce((sum, section) => sum + section.completedNodeCount, 0)}/${journey.sections.reduce((sum, section) => sum + section.nodeCount, 0)}`}
            selected
            testID="journey-overview-progress"
          />
        </View>
        <Text style={styles.overviewTitle} testID="journey-current-stage">
          {t("coursePath.currentStageLabel")} {currentStageTitle}
        </Text>
        <Text style={styles.overviewMeta} testID="journey-next-milestone">
          {t("coursePath.nextMilestoneLabel")} {nextMilestoneTitle}
        </Text>
        <View style={styles.milestoneRail} testID="journey-milestone-rail">
          {journey.sections.map((section) => (
            <StateChip
              key={section.id}
              disabled
              label={t(section.titleKey)}
              selected={section.state === "current" || section.state === "completed"}
              testID={`journey-stage-chip-${section.id}`}
            />
          ))}
          {journey.futureMilestones.map((stage) => (
            <StateChip
              key={stage.id}
              disabled
              label={t(stage.titleKey)}
              selected={stage.state === "next"}
              testID={`journey-future-milestone-${stage.id}`}
            />
          ))}
        </View>
        {visibleMilestoneReaction ? (
          <MascotReactionSurface
            badge={visibleMilestoneReaction.badge}
            body={visibleMilestoneReaction.body}
            footer={
              <View style={styles.milestoneReactionActions}>
                <AppButton
                  block={false}
                  label={t("coursePath.reactionDismissCta", {
                    defaultValue: "Ойлголоо",
                  })}
                  onPress={() => setDismissedMilestoneReactionKey(visibleMilestoneReaction.key)}
                  testID="journey-milestone-reaction-dismiss"
                  variant="ghost"
                />
              </View>
            }
            intensity={visibleMilestoneReaction.intensity}
            role={visibleMilestoneReaction.role}
            style={styles.milestoneReaction}
            surface="journey"
            testID="journey-milestone-reaction"
            title={visibleMilestoneReaction.title}
          />
        ) : null}
      </SurfaceCard>
      <View style={styles.stageStack}>
        {journey.sections.map((section) => (
          <JourneyStageSection
            ctaLabel={t("coursePath.continueJourneyCta")}
            description={t(section.summaryKey)}
            getNodeStatusLabel={getNodeStatusLabel}
            getNodeTitle={(node) => t(node.titleKey)}
            getNodeTypeLabel={getNodeTypeLabel}
            key={section.id}
            offlineCard={buildOfflineCard(section)}
            onPressNode={handleLessonPress}
            section={section}
            stageBadgeLabel={getStageBadgeLabel(section)}
            testID={`journey-stage-${section.id}`}
            title={t(section.titleKey)}
          />
        ))}
      </View>
      {journey.futureMilestones.length > 0 ? (
        <SurfaceCard depth="card" style={styles.futureCard} testID="journey-future-card" variant="primary">
          <Text style={styles.futureTitle}>{t("coursePath.futureJourneyTitle")}</Text>
          {journey.futureMilestones.map((stage) => (
            <View key={stage.id} style={styles.futureRow}>
              <Text style={styles.futureStageTitle}>{t(stage.titleKey)}</Text>
              <Text style={styles.futureStageSummary}>{t(stage.summaryKey)}</Text>
            </View>
          ))}
        </SurfaceCard>
      ) : null}
    </AppScreenShell>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  StyleSheet.create({
    content: {
      gap: theme.spacing.lg,
    },
    overviewCard: {
      gap: theme.spacing.sm,
    },
    overviewHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: theme.spacing.sm,
    },
    overviewEyebrow: {
      color: theme.colors.text.accent,
      textTransform: "uppercase",
      ...theme.typography.eyebrow,
    },
    overviewTitle: {
      color: theme.colors.text.primary,
      ...theme.typography.sectionTitle,
    },
    overviewMeta: {
      color: theme.colors.text.secondary,
      ...theme.typography.body,
    },
    milestoneRail: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: theme.spacing.xs,
    },
    milestoneReaction: {
      marginTop: theme.spacing.xs,
    },
    milestoneReactionActions: {
      flexDirection: "row",
      justifyContent: "center",
    },
    stageStack: {
      gap: theme.spacing.lg,
    },
    packCard: {
      gap: theme.spacing.xs,
    },
    packTitle: {
      color: theme.colors.text.primary,
      ...theme.typography.bodyStrong,
    },
    packMeta: {
      color: theme.colors.text.secondary,
      ...theme.typography.caption,
    },
    packError: {
      color: theme.colors.status.danger,
      ...theme.typography.caption,
    },
    futureCard: {
      gap: theme.spacing.sm,
    },
    futureTitle: {
      color: theme.colors.text.primary,
      ...theme.typography.bodyStrong,
    },
    futureRow: {
      gap: theme.spacing.xxs,
    },
    futureStageTitle: {
      color: theme.colors.text.accent,
      ...theme.typography.caption,
    },
    futureStageSummary: {
      color: theme.colors.text.secondary,
      ...theme.typography.body,
    },
  });
