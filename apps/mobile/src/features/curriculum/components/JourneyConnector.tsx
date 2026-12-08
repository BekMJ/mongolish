import { StyleSheet, View } from "react-native";
import { useAppTheme } from "../../../ui/theme/ThemeProvider";

type JourneyConnectorProps = {
  active?: boolean;
  testID?: string;
};

export function JourneyConnector({ active = false, testID }: JourneyConnectorProps) {
  const theme = useAppTheme();
  const styles = createStyles(theme);

  return <View style={[styles.connector, active && styles.connectorActive]} testID={testID} />;
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  StyleSheet.create({
    connector: {
      width: 4,
      height: 34,
      borderRadius: theme.radius.round,
      backgroundColor: theme.colors.border.subtle,
      opacity: 0.9,
    },
    connectorActive: {
      backgroundColor: theme.colors.action.primary,
    },
  });
