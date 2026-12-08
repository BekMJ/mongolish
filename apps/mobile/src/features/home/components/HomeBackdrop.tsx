import { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { useAppTheme } from "../../../ui/theme/ThemeProvider";

type HomeBackdropProps = {
  children: ReactNode;
};

export function HomeBackdrop({ children }: HomeBackdropProps) {
  const theme = useAppTheme();
  const styles = createStyles(theme);

  return (
    <View style={styles.root} testID="home-page-shell">
      <View pointerEvents="none" style={styles.backdropCanvas} testID="home-backdrop">
        <View style={styles.topField} />
        <View style={styles.topFieldSoft} />
        <View style={styles.ringGlow} />
        <View style={styles.ribbonLeft} />
        <View style={styles.ribbonRight} />
        <View style={styles.mistPanel} />
        <View style={styles.floorGlow} />
      </View>
      <View style={styles.content}>{children}</View>
    </View>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: theme.colors.background.app,
    },
    backdropCanvas: {
      ...StyleSheet.absoluteFillObject,
      overflow: "hidden",
      backgroundColor: theme.colors.background.app,
    },
    topField: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      height: 360,
      backgroundColor: theme.colors.decor.backdropTop,
      borderBottomLeftRadius: 120,
      borderBottomRightRadius: 120,
    },
    topFieldSoft: {
      position: "absolute",
      top: 120,
      left: -18,
      right: -18,
      height: 280,
      backgroundColor: theme.colors.decor.backdropBottom,
      opacity: 0.7,
      borderTopLeftRadius: 120,
      borderTopRightRadius: 120,
      borderBottomLeftRadius: 180,
      borderBottomRightRadius: 180,
    },
    ringGlow: {
      position: "absolute",
      top: 58,
      right: -36,
      width: 260,
      height: 260,
      borderRadius: theme.radius.round,
      backgroundColor: theme.colors.decor.backdropAura,
      opacity: 0.16,
    },
    ribbonLeft: {
      position: "absolute",
      top: 20,
      left: 18,
      width: 76,
      height: 250,
      borderRadius: 44,
      backgroundColor: theme.colors.decor.backdropRibbon,
      opacity: 0.15,
      transform: [{ rotate: "-12deg" }],
    },
    ribbonRight: {
      position: "absolute",
      top: -24,
      right: 76,
      width: 112,
      height: 310,
      borderRadius: 54,
      backgroundColor: theme.colors.decor.backdropRibbon,
      opacity: 0.12,
      transform: [{ rotate: "15deg" }],
    },
    mistPanel: {
      position: "absolute",
      top: 330,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: theme.colors.decor.backdropMist,
      borderTopLeftRadius: 48,
      borderTopRightRadius: 48,
      opacity: 0.45,
    },
    floorGlow: {
      position: "absolute",
      left: 24,
      right: 24,
      bottom: -40,
      height: 220,
      borderRadius: 80,
      backgroundColor: theme.colors.decor.backdropPanel,
      opacity: 0.7,
    },
    content: {
      flex: 1,
    },
  });
