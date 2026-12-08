import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { initializeI18n } from "./src/i18n";
import { RootNavigator } from "./src/navigation/RootNavigator";
import { ThemeProvider, useAppTheme } from "./src/ui/theme/ThemeProvider";

export default function App() {
  const [isI18nReady, setIsI18nReady] = useState(false);

  useEffect(() => {
    initializeI18n().finally(() => {
      setIsI18nReady(true);
    });
  }, []);

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AppShell isI18nReady={isI18nReady} />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

type AppShellProps = {
  isI18nReady: boolean;
};

function AppShell({ isI18nReady }: AppShellProps) {
  const theme = useAppTheme();
  const styles = createStyles(theme);

  if (!isI18nReady) {
    return (
      <SafeAreaView style={styles.loadingContainer} testID="app-loading">
        <ActivityIndicator color={theme.colors.action.secondary} size="large" />
        <Text style={styles.loadingText}>...</Text>
        <StatusBar style="dark" />
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.appRoot} testID="app-root">
      <RootNavigator />
      <StatusBar style="dark" />
    </View>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  StyleSheet.create({
    appRoot: {
      flex: 1,
      backgroundColor: theme.colors.background.app,
    },
    loadingContainer: {
      flex: 1,
      backgroundColor: theme.colors.background.canvas,
      alignItems: "center",
      justifyContent: "center",
    },
    loadingText: {
      marginTop: theme.spacing.sm,
      color: theme.colors.text.secondary,
      ...theme.typography.caption,
    },
  });
