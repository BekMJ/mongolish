import { StyleSheet, Text, View } from "react-native";
import { AppButton } from "../../../ui/components/AppButton";
import { SectionHeading } from "../../../ui/components/SectionHeading";
import { StateChip } from "../../../ui/components/StateChip";
import { SurfaceCard } from "../../../ui/components/SurfaceCard";
import { useAppTheme } from "../../../ui/theme/ThemeProvider";
import type { JourneyNode, JourneyStageSection as JourneyStageSectionModel } from "../progression/pathJourneyModel";
import { JourneyPathMap } from "./JourneyPathMap";

type JourneyStageSectionProps = {
  ctaLabel: string;
  description: string;
  getNodeStatusLabel: (node: JourneyNode) => string;
  getNodeTitle: (node: JourneyNode) => string;
  getNodeTypeLabel: (node: JourneyNode) => string;
  offlineCard?: React.ReactNode;
  onPressNode: (node: JourneyNode) => void;
  section: JourneyStageSectionModel;
  stageBadgeLabel: string | null;
  testID?: string;
  title: string;
};

export function JourneyStageSection({
  ctaLabel,
  description,
  getNodeStatusLabel,
  getNodeTitle,
  getNodeTypeLabel,
  offlineCard,
  onPressNode,
  section,
  stageBadgeLabel,
  testID,
  title,
}: JourneyStageSectionProps) {
  const theme = useAppTheme();
  const styles = createStyles(theme);
  const nextNode =
    section.units.flatMap((unit) => unit.lessons).find((node) => node.state === "current") ??
    section.units.flatMap((unit) => unit.lessons).find((node) => node.state === "available") ??
    null;

  return (
    <SurfaceCard
      depth="floating"
      style={styles.sectionCard}
      testID={testID}
      variant={section.state === "current" ? "accent" : "primary"}
    >
      <View style={styles.header}>
        <SectionHeading
          description={description}
          eyebrow={stageBadgeLabel ?? undefined}
          title={title}
        />
        <View style={styles.progressMeta}>
          <StateChip
            disabled
            label={`${section.completedNodeCount}/${section.nodeCount}`}
            selected={section.state === "current" || section.state === "completed"}
            testID={`${testID}-progress-chip`}
          />
        </View>
      </View>
      <View style={styles.metaRow}>
        <Text style={styles.metaText}>{ctaLabel}</Text>
        <Text style={styles.metaText}>{section.targetHoursMin}h{section.targetHoursMax ? `-${section.targetHoursMax}h` : "+"}</Text>
      </View>
      <JourneyPathMap
        getStatusLabel={getNodeStatusLabel}
        getTitle={getNodeTitle}
        getTypeLabel={getNodeTypeLabel}
        nodes={section.units.flatMap((unit) => unit.lessons)}
        onPressNode={onPressNode}
        testID={`${testID}-map`}
      />
      {nextNode ? (
        <AppButton
          block
          disabled={nextNode.state === "locked"}
          label={ctaLabel}
          onPress={() => onPressNode(nextNode)}
          testID={`${testID}-primary-action`}
          variant={nextNode.state === "locked" ? "ghost" : "primary"}
        />
      ) : null}
      {offlineCard}
    </SurfaceCard>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  StyleSheet.create({
    sectionCard: {
      gap: theme.spacing.md,
    },
    header: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-start",
      gap: theme.spacing.md,
    },
    progressMeta: {
      paddingTop: theme.spacing.xs,
    },
    metaRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      gap: theme.spacing.md,
    },
    metaText: {
      color: theme.colors.text.secondary,
      ...theme.typography.caption,
    },
  });
