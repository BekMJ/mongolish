import type {
  NativeStackHeaderProps,
  NativeStackNavigationOptions,
} from "@react-navigation/native-stack";
import { StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppMotionPreferences } from "../motion/useMotionPreferences";
import { AppTheme } from "../theme/tokens";
import { useAppTheme } from "../theme/ThemeProvider";
import { AppBackButton } from "./AppBackButton";

type AppStackHeaderTitleProps = {
  title: string;
};

export function AppStackHeaderTitle({ title }: AppStackHeaderTitleProps) {
  const theme = useAppTheme();
  const styles = createStyles(theme);

  return (
    <View style={styles.titleWrap} testID="app-stack-header-title">
      <Text numberOfLines={1} style={styles.title}>
        {title}
      </Text>
    </View>
  );
}

export function AppStackHeader({
  back,
  navigation,
  options,
  route,
}: NativeStackHeaderProps) {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const styles = createStyles(theme);
  const canGoBack =
    Boolean(back) || (typeof navigation.canGoBack === "function" && navigation.canGoBack());
  const resolvedTitle =
    typeof options.title === "string" && options.title.length > 0
      ? options.title
      : route.name;
  const leftContent =
    typeof options.headerLeft === "function"
      ? options.headerLeft({
          canGoBack,
          tintColor: theme.colors.action.primary,
          label: back?.title,
          href: undefined,
        } as never)
      : (
          <AppBackButton
            canGoBack={canGoBack}
            onPress={canGoBack ? navigation.goBack : undefined}
          />
        );

  return (
    <View
      style={[
        styles.headerShell,
        {
          minHeight: 92 + insets.top,
          paddingTop: theme.spacing.md + insets.top,
        },
      ]}
      testID="app-stack-header"
    >
      <View style={styles.sideRail}>
        {leftContent}
      </View>
      <AppStackHeaderTitle title={resolvedTitle} />
      <View style={styles.sideRail} />
    </View>
  );
}

export const buildAppStackScreenOptions = (
  theme: AppTheme,
  motion?: AppMotionPreferences
): NativeStackNavigationOptions => ({
  headerShadowVisible: false,
  headerStyle: {
    backgroundColor: theme.colors.background.chrome,
  },
  headerTintColor: theme.colors.action.primary,
  header: (props) => <AppStackHeader {...props} />,
  contentStyle: {
    backgroundColor: theme.colors.background.canvas,
  },
  animation: motion?.navigation.animation ?? "fade",
  animationDuration: motion?.navigation.animationDuration ?? theme.motion.duration.transition,
});

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  StyleSheet.create({
    headerShell: {
      minHeight: 92,
      paddingTop: theme.spacing.md,
      paddingHorizontal: theme.spacing.md,
      paddingBottom: theme.spacing.md,
      backgroundColor: theme.colors.background.chrome,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border.strong,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: theme.spacing.sm,
    },
    sideRail: {
      minWidth: 96,
      alignItems: "flex-start",
      justifyContent: "center",
    },
    titleWrap: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: theme.spacing.xxs,
      paddingHorizontal: theme.spacing.sm,
    },
    title: {
      textAlign: "center",
      color: theme.colors.text.accent,
      ...theme.typography.sectionTitle,
    },
  });
