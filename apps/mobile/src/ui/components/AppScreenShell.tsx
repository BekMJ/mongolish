import { ReactNode } from "react";
import {
  Animated,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useEntranceMotion } from "../motion/useEntranceMotion";
import { useAppTheme } from "../theme/ThemeProvider";

export type AppScreenShellVariant = "hero" | "calm" | "dense" | "centered" | "lesson";

export type AppScreenShellBackdropVariant = "default" | "lesson";

type AppScreenShellProps = {
  children: ReactNode;
  contentContainerStyle?: StyleProp<ViewStyle>;
  scroll?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  backdropVariant?: AppScreenShellBackdropVariant;
  keyboardAware?: boolean;
  keyboardVerticalOffset?: number;
  variant?: AppScreenShellVariant;
};

export function AppScreenShell({
  children,
  contentContainerStyle,
  scroll = true,
  style,
  testID = "app-screen-shell",
  backdropVariant,
  keyboardAware = false,
  keyboardVerticalOffset = 0,
  variant = "calm",
}: AppScreenShellProps) {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const styles = createStyles(theme);
  const isCentered = variant === "centered";
  const resolvedBackdropVariant: AppScreenShellBackdropVariant =
    backdropVariant ?? (variant === "lesson" ? "lesson" : "default");
  const hasLessonBackdrop = resolvedBackdropVariant === "lesson";
  const frameMotion = useEntranceMotion({
    delay: variant === "hero" ? 30 : variant === "lesson" ? 20 : 0,
    scaleFrom: 0.995,
  });

  const shellContentStyles = [
    styles.contentBase,
    variant === "hero" && styles.contentHero,
    variant === "dense" && styles.contentDense,
    variant === "lesson" && styles.contentLesson,
    isCentered && styles.contentCentered,
    { paddingTop: getTopSafePadding(theme, insets.top, variant) },
    { paddingBottom: getBottomSafePadding(theme, insets.bottom, variant) },
    contentContainerStyle,
  ];

  const content = scroll ? (
    <ScrollView
      contentContainerStyle={shellContentStyles}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      style={styles.scroll}
    >
      <Animated.View style={[styles.frame, frameMotion]} testID="app-screen-shell-frame">
        {children}
      </Animated.View>
    </ScrollView>
  ) : (
    <View
      style={[
        styles.staticContent,
        isCentered && styles.staticContentCentered,
        { paddingTop: getTopSafePadding(theme, insets.top, variant) },
        { paddingBottom: getBottomSafePadding(theme, insets.bottom, variant) },
        contentContainerStyle,
      ]}
    >
      <Animated.View style={[styles.frame, frameMotion]} testID="app-screen-shell-frame">
        {children}
      </Animated.View>
    </View>
  );

  return (
    <View style={[styles.root, style]} testID={testID}>
      <View pointerEvents="none" style={styles.backdrop} testID="app-screen-shell-backdrop">
        <LinearGradient
          colors={[theme.colors.decor.backdropTop, theme.colors.decor.backdropBottom]}
          end={{ x: 1, y: 1 }}
          start={{ x: 0, y: 0 }}
          style={[styles.gradientField, hasLessonBackdrop && styles.gradientFieldLesson]}
        />
        <View style={[styles.aura, hasLessonBackdrop && styles.auraLesson]} />
        <View style={[styles.ribbonLeft, hasLessonBackdrop && styles.ribbonLeftLesson]} />
        <View style={[styles.ribbonRight, hasLessonBackdrop && styles.ribbonRightLesson]} />
        <View style={[styles.mistPanel, hasLessonBackdrop && styles.mistPanelLesson]} />
        <View style={[styles.floorGlow, hasLessonBackdrop && styles.floorGlowLesson]} />
      </View>
      {keyboardAware ? (
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          keyboardVerticalOffset={keyboardVerticalOffset}
          style={styles.keyboardAvoiding}
          testID="app-screen-shell-keyboard-aware"
        >
          {content}
        </KeyboardAvoidingView>
      ) : (
        content
      )}
    </View>
  );
}

const getTopSafePadding = (
  theme: ReturnType<typeof useAppTheme>,
  topInset: number,
  variant: AppScreenShellVariant
) => {
  const basePadding =
    variant === "hero"
      ? theme.spacing.xxxl
      : variant === "dense" || variant === "lesson"
        ? theme.spacing.xl
        : theme.spacing.xxl;

  return basePadding + Math.max(topInset, theme.spacing.sm);
};

const getBottomSafePadding = (
  theme: ReturnType<typeof useAppTheme>,
  bottomInset: number,
  variant: AppScreenShellVariant
) => {
  const basePadding = variant === "dense" ? theme.spacing.xl : theme.spacing.xxl;

  return basePadding + Math.max(bottomInset, theme.spacing.sm);
};

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: theme.colors.background.app,
    },
    backdrop: {
      ...StyleSheet.absoluteFillObject,
      overflow: "hidden",
      backgroundColor: theme.colors.background.app,
    },
    gradientField: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      height: 340,
      borderBottomLeftRadius: 120,
      borderBottomRightRadius: 120,
    },
    gradientFieldLesson: {
      height: 420,
      borderBottomLeftRadius: 160,
      borderBottomRightRadius: 160,
    },
    aura: {
      position: "absolute",
      top: 48,
      right: -48,
      width: 240,
      height: 240,
      borderRadius: theme.radius.round,
      backgroundColor: theme.colors.decor.backdropAura,
      opacity: 0.22,
    },
    auraLesson: {
      top: 34,
      right: -64,
      width: 280,
      height: 280,
      opacity: 0.26,
    },
    ribbonLeft: {
      position: "absolute",
      top: 10,
      left: 18,
      width: 84,
      height: 240,
      borderRadius: 48,
      backgroundColor: theme.colors.decor.backdropRibbon,
      opacity: 0.14,
      transform: [{ rotate: "-10deg" }],
    },
    ribbonLeftLesson: {
      top: -14,
      height: 280,
      opacity: 0.16,
      transform: [{ rotate: "-14deg" }],
    },
    ribbonRight: {
      position: "absolute",
      top: -22,
      right: 72,
      width: 112,
      height: 296,
      borderRadius: 52,
      backgroundColor: theme.colors.decor.backdropRibbon,
      opacity: 0.12,
      transform: [{ rotate: "14deg" }],
    },
    ribbonRightLesson: {
      top: -40,
      right: 42,
      width: 132,
      height: 330,
      opacity: 0.13,
      transform: [{ rotate: "18deg" }],
    },
    mistPanel: {
      position: "absolute",
      top: 260,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: theme.colors.decor.backdropMist,
      borderTopLeftRadius: theme.radius.xl * 2,
      borderTopRightRadius: theme.radius.xl * 2,
      opacity: 0.88,
    },
    mistPanelLesson: {
      top: 290,
      opacity: 0.92,
    },
    floorGlow: {
      position: "absolute",
      left: 24,
      right: 24,
      bottom: -60,
      height: 220,
      borderRadius: 88,
      backgroundColor: theme.colors.decor.backdropPanel,
      opacity: 0.9,
    },
    floorGlowLesson: {
      left: 16,
      right: 16,
      bottom: -68,
      height: 260,
      borderRadius: 104,
      opacity: 0.96,
    },
    scroll: {
      flex: 1,
    },
    keyboardAvoiding: {
      flex: 1,
    },
    contentBase: {
      flexGrow: 1,
      paddingHorizontal: theme.spacing.xl,
      paddingTop: theme.spacing.xxl,
      paddingBottom: theme.spacing.xxl,
    },
    contentHero: {
      paddingTop: theme.spacing.xxxl,
    },
    contentDense: {
      paddingTop: theme.spacing.xl,
      paddingBottom: theme.spacing.xl,
    },
    contentLesson: {
      paddingTop: theme.spacing.lg,
      paddingBottom: theme.spacing.xxl,
    },
    contentCentered: {
      justifyContent: "center",
    },
    staticContent: {
      flex: 1,
      paddingHorizontal: theme.spacing.xl,
      paddingTop: theme.spacing.xxl,
      paddingBottom: theme.spacing.xxl,
    },
    staticContentCentered: {
      justifyContent: "center",
    },
    frame: {
      width: "100%",
      maxWidth: theme.layout.contentMaxWidth,
      alignSelf: "center",
      gap: theme.spacing.lg,
    },
  });
