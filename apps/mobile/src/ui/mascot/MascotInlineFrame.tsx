import { ReactNode } from "react";
import { Animated, StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { useEntranceMotion } from "../motion/useEntranceMotion";
import { useMotionPreferences } from "../motion/useMotionPreferences";
import { AppMotionPresetName, useMotionPreset } from "../motion/useMotionPreset";
import { useAppTheme } from "../theme/ThemeProvider";
import { getMascotVisualSpec } from "./mascotAssetRegistry";
import { resolveMascotState } from "./mascotContract";
import {
  MascotIntensity,
  MascotLearningState,
  MascotPlacement,
  MascotResolvedState,
  MascotRole,
  MascotSize,
  MascotSurface,
} from "./types";

type MascotInlineFrameProps = {
  role: MascotRole;
  intensity?: MascotIntensity;
  learningState?: MascotLearningState;
  surface?: MascotSurface;
  size?: MascotSize;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  motionDelay?: number;
  placement?: MascotPlacement;
  accessory?: ReactNode;
};

const sizeMap: Record<MascotSize, number> = {
  sm: 64,
  md: 78,
  lg: 92,
  hero: 104,
};

export function MascotInlineFrame({
  role,
  intensity,
  learningState,
  surface = "shared",
  size = "lg",
  style,
  testID,
  motionDelay = 0,
  placement,
  accessory,
}: MascotInlineFrameProps) {
  const theme = useAppTheme();
  const motion = useMotionPreferences();
  const styles = createStyles(theme);
  const resolvedState = resolveMascotState({ role, intensity, learningState, surface, placement });
  const visualSpec = getMascotVisualSpec(theme, resolvedState);
  const frameSize = sizeMap[size];
  const accentCount = resolveAccentCount({
    reduceMotionEnabled: motion.reduceMotionEnabled,
    size,
    surface,
    visualSpecAccentCount: visualSpec.accentCount,
  });
  const auraOpacity = motion.reduceMotionEnabled
    ? Math.min(visualSpec.auraOpacity, 0.12)
    : visualSpec.auraOpacity;
  const shouldAnimate = resolvedState.motionPreset !== "none";
  const motionStyle = useEntranceMotion({
    delay: motionDelay,
    distance: visualSpec.motionDistance,
    disabled: !shouldAnimate,
    scaleFrom: visualSpec.scaleFrom,
  });
  const presetStyle = useMotionPreset(resolveMascotMotionPreset(resolvedState), {
    active: shouldAnimate,
    delay: motionDelay,
  });
  const testIDs = buildTestIDs(testID);

  return (
    <Animated.View
      style={[styles.frame, { width: frameSize, height: frameSize }, motionStyle, style]}
      testID={testID}
    >
      <View
        pointerEvents="none"
        style={[
          styles.aura,
          {
            width: frameSize,
            height: frameSize,
            backgroundColor: visualSpec.auraColor,
            opacity: auraOpacity,
          },
        ]}
        testID={testIDs.aura}
      />
      <View
        style={[
          styles.portal,
          {
            width: frameSize * 0.83,
            height: frameSize * 0.83,
            backgroundColor: visualSpec.portalFill,
            borderColor: visualSpec.portalBorder,
          },
        ]}
        testID={testIDs.portal}
      >
        <View
          style={[
            styles.poseLayer,
            {
              transform: [
                { translateX: frameSize * visualSpec.peekOffsetRatio },
                { translateY: frameSize * visualSpec.peekOffsetRatio },
              ],
            },
          ]}
          testID={testIDs.pose}
        >
          <Animated.View style={[styles.animatedPoseLayer, presetStyle]}>
          <View
            style={[
              styles.groundShadow,
              {
                width: frameSize * 0.46,
                backgroundColor: theme.colors.mascot.shadow,
              },
            ]}
          />
          <View
            style={[
              styles.antennaStem,
              {
                height: frameSize * 0.16,
                backgroundColor: visualSpec.outlineColor,
              },
            ]}
            testID={testIDs.antenna}
          />
          <View
            style={[
              styles.antennaDot,
              {
                width: frameSize * 0.14,
                height: frameSize * 0.14,
                backgroundColor: visualSpec.antennaColor,
                borderColor: visualSpec.outlineColor,
              },
            ]}
          />
          <View
            style={[
              styles.arm,
              styles.leftArm,
              {
                width: frameSize * 0.22,
                height: frameSize * 0.34,
                backgroundColor: visualSpec.armColor,
                borderColor: visualSpec.outlineColor,
                transform: [{ rotate: `${-8 + visualSpec.armTilt}deg` }],
              },
            ]}
          />
          <View
            style={[
              styles.arm,
              styles.rightArm,
              {
                width: frameSize * 0.22,
                height: frameSize * 0.34,
                backgroundColor: visualSpec.armColor,
                borderColor: visualSpec.outlineColor,
                transform: [{ rotate: `${8 - visualSpec.armTilt}deg` }],
              },
            ]}
          />
          <View
          style={[
            styles.body,
            {
              width: frameSize * 0.62,
              height: frameSize * 0.6,
              backgroundColor: visualSpec.shellColor,
              borderColor: visualSpec.outlineColor,
              transform: [{ rotate: `${visualSpec.bodyTilt}deg` }],
            },
          ]}
          testID={testIDs.avatar}
        >
          <View
            style={[
              styles.highlight,
              {
                top: frameSize * 0.1,
                left: frameSize * 0.12,
                width: frameSize * 0.27,
                height: frameSize * 0.13,
                backgroundColor: visualSpec.highlightColor,
              },
            ]}
          />
          {visualSpec.browTilt > 0 ? (
            <>
              <View
                style={[
                  styles.brow,
                  {
                    top: frameSize * 0.17,
                    left: frameSize * 0.12,
                    backgroundColor: visualSpec.outlineColor,
                    transform: [{ rotate: `${-visualSpec.browTilt}deg` }],
                  },
                ]}
              />
              <View
                style={[
                  styles.brow,
                  {
                    top: frameSize * 0.17,
                    right: frameSize * 0.12,
                    backgroundColor: visualSpec.outlineColor,
                    transform: [{ rotate: `${visualSpec.browTilt}deg` }],
                  },
                ]}
              />
            </>
          ) : null}
          <View
            style={[
              styles.eye,
              {
                top: frameSize * 0.24 + visualSpec.eyeOffsetY,
                left: frameSize * 0.16,
                backgroundColor: visualSpec.eyeColor,
                transform: [{ scaleY: visualSpec.eyeScaleY }],
              },
            ]}
          />
          <View
            style={[
              styles.eye,
              {
                top: frameSize * 0.24 + visualSpec.eyeOffsetY,
                right: frameSize * 0.16,
                backgroundColor: visualSpec.eyeColor,
                transform: [{ scaleY: visualSpec.eyeScaleY }],
              },
            ]}
          />
          <View
            style={[
              styles.cheek,
              {
                top: frameSize * 0.34,
                left: frameSize * 0.12,
                backgroundColor: visualSpec.cheekColor,
              },
            ]}
            testID={testIDs.cheekLeft}
          />
          <View
            style={[
              styles.cheek,
              {
                top: frameSize * 0.34,
                right: frameSize * 0.12,
                backgroundColor: visualSpec.cheekColor,
              },
            ]}
            testID={testIDs.cheekRight}
          />
          {visualSpec.mouthCurve === "flat" ? (
            <View
              style={[
                styles.flatMouth,
                {
                  bottom: frameSize * 0.16,
                  width: frameSize * visualSpec.mouthWidthRatio,
                  backgroundColor: visualSpec.outlineColor,
                },
              ]}
              testID={testIDs.expression}
            />
          ) : (
            <View
              style={[
                styles.curvedMouth,
                {
                  bottom: frameSize * 0.14,
                  width: frameSize * visualSpec.mouthWidthRatio,
                  height: frameSize * visualSpec.mouthHeightRatio,
                  borderColor: visualSpec.outlineColor,
                  borderBottomWidth: visualSpec.mouthCurve === "cheer" ? 4 : 3,
                },
              ]}
              testID={testIDs.expression}
            />
          )}
        </View>
          </Animated.View>
        </View>
        {Array.from({ length: accentCount }).map((_, index) => (
          <View
            key={`${resolvedState.stateId}-accent-${index}`}
            style={[
              styles.accent,
              getAccentStyle(index, frameSize),
              {
                backgroundColor: visualSpec.accentColor,
              },
            ]}
            testID={testIDs.accent(index)}
          />
        ))}
        {accessory}
      </View>
    </Animated.View>
  );
}

function buildTestIDs(testID?: string) {
  return {
    accent: (index: number) => (testID ? `${testID}-accent-${index}` : undefined),
    aura: testID ? `${testID}-aura` : undefined,
    portal: testID ? `${testID}-portal` : undefined,
    pose: testID ? `${testID}-pose` : undefined,
    avatar: testID ? `${testID}-avatar` : undefined,
    expression: testID ? `${testID}-expression` : undefined,
    antenna: testID ? `${testID}-antenna` : undefined,
    cheekLeft: testID ? `${testID}-cheek-left` : undefined,
    cheekRight: testID ? `${testID}-cheek-right` : undefined,
  };
}

function resolveMascotMotionPreset(state: MascotResolvedState): AppMotionPresetName {
  if (state.placement === "corner") {
    return "mascotPeek";
  }

  if (state.role === "caution") {
    return "incorrectShake";
  }

  if (state.role === "celebrate") {
    return "rewardBurst";
  }

  return state.motionPreset === "subtle" ? "mascotBob" : "correctPop";
}

function resolveAccentCount({
  reduceMotionEnabled,
  size,
  surface,
  visualSpecAccentCount,
}: {
  reduceMotionEnabled: boolean;
  size: MascotSize;
  surface: MascotSurface;
  visualSpecAccentCount: number;
}): number {
  if (reduceMotionEnabled) {
    return 0;
  }

  if (size === "sm") {
    return Math.min(visualSpecAccentCount, 1);
  }

  if (size === "md") {
    return Math.min(visualSpecAccentCount, 2);
  }

  if (surface === "shared") {
    return Math.min(visualSpecAccentCount, 2);
  }

  return visualSpecAccentCount;
}

function getAccentStyle(index: number, frameSize: number): ViewStyle {
  const positions: ViewStyle[] = [
    { top: frameSize * 0.08, right: frameSize * 0.12 },
    { bottom: frameSize * 0.22, left: frameSize * 0.06 },
    { top: frameSize * 0.16, left: frameSize * 0.08 },
    { bottom: frameSize * 0.1, right: frameSize * 0.08 },
  ];

  return positions[index] ?? positions[0];
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  StyleSheet.create({
    frame: {
      alignItems: "center",
      justifyContent: "center",
    },
    aura: {
      position: "absolute",
      borderRadius: theme.radius.round,
    },
    portal: {
      borderRadius: theme.radius.round,
      borderWidth: 2,
      alignItems: "center",
      justifyContent: "center",
      overflow: "hidden",
    },
    poseLayer: {
      alignItems: "center",
      justifyContent: "center",
    },
    animatedPoseLayer: {
      alignItems: "center",
      justifyContent: "center",
    },
    groundShadow: {
      position: "absolute",
      bottom: -8,
      height: 10,
      borderRadius: theme.radius.round,
    },
    antennaStem: {
      position: "absolute",
      top: -13,
      width: 4,
      borderRadius: theme.radius.pill,
      zIndex: 3,
    },
    antennaDot: {
      position: "absolute",
      top: -24,
      borderRadius: theme.radius.round,
      borderWidth: 2,
      zIndex: 4,
    },
    arm: {
      position: "absolute",
      top: 18,
      borderRadius: theme.radius.pill,
      borderWidth: 2,
      zIndex: 0,
    },
    leftArm: {
      left: -11,
    },
    rightArm: {
      right: -11,
    },
    body: {
      borderTopLeftRadius: theme.radius.xl,
      borderTopRightRadius: theme.radius.xl,
      borderBottomLeftRadius: theme.radius.lg,
      borderBottomRightRadius: theme.radius.lg,
      borderWidth: 3,
      zIndex: 2,
    },
    highlight: {
      position: "absolute",
      borderRadius: theme.radius.pill,
      opacity: 0.86,
      transform: [{ rotate: "-12deg" }],
    },
    brow: {
      position: "absolute",
      width: 14,
      height: 3,
      borderRadius: theme.radius.pill,
    },
    eye: {
      position: "absolute",
      width: 9,
      height: 9,
      borderRadius: theme.radius.round,
    },
    cheek: {
      position: "absolute",
      width: 8,
      height: 5,
      borderRadius: theme.radius.round,
      opacity: 0.78,
    },
    curvedMouth: {
      position: "absolute",
      left: "50%",
      marginLeft: -12,
      borderBottomLeftRadius: 14,
      borderBottomRightRadius: 14,
    },
    flatMouth: {
      position: "absolute",
      left: "50%",
      marginLeft: -8,
      height: 3,
      borderRadius: theme.radius.pill,
    },
    accent: {
      position: "absolute",
      width: 10,
      height: 10,
      borderRadius: 3,
      opacity: 0.9,
      transform: [{ rotate: "18deg" }],
    },
  });
