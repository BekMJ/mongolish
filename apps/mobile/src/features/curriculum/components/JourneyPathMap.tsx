import { StyleSheet, View } from "react-native";
import type { JourneyNode } from "../progression/pathJourneyModel";
import { JourneyConnector } from "./JourneyConnector";
import { JourneyNodeCard } from "./JourneyNodeCard";
import { useAppTheme } from "../../../ui/theme/ThemeProvider";

type JourneyPathMapProps = {
  getStatusLabel: (node: JourneyNode) => string;
  getTitle: (node: JourneyNode) => string;
  getTypeLabel: (node: JourneyNode) => string;
  nodes: JourneyNode[];
  onPressNode: (node: JourneyNode) => void;
  testID?: string;
};

export function JourneyPathMap({
  getStatusLabel,
  getTitle,
  getTypeLabel,
  nodes,
  onPressNode,
  testID,
}: JourneyPathMapProps) {
  const theme = useAppTheme();
  const styles = createStyles(theme);

  return (
    <View style={styles.map} testID={testID}>
      {nodes.map((node, index) => {
        const align = index % 2 === 0 ? "left" : "right";
        const connectorActive =
          node.state === "completed" || node.state === "current" || node.state === "available";

        return (
          <View key={node.id} style={styles.segment}>
            {index > 0 ? (
              <View style={styles.connectorWrap}>
                <JourneyConnector
                  active={connectorActive}
                  testID={`journey-connector-${nodes[index - 1]?.id}-${node.id}`}
                />
              </View>
            ) : null}
            <JourneyNodeCard
              align={align}
              node={node}
              onPress={() => onPressNode(node)}
              statusLabel={getStatusLabel(node)}
              testID={`journey-node-${node.id}`}
              title={getTitle(node)}
              typeLabel={getTypeLabel(node)}
            />
          </View>
        );
      })}
    </View>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  StyleSheet.create({
    map: {
      gap: theme.spacing.xs,
    },
    segment: {
      gap: theme.spacing.xs,
    },
    connectorWrap: {
      alignItems: "center",
      justifyContent: "center",
      minHeight: 34,
    },
  });
