import { ReactNode } from "react";
import { StyleProp, StyleSheet, Text, View, ViewStyle } from "react-native";
import { SurfaceCard } from "../components/SurfaceCard";
import { useMotionPreferences } from "../motion/useMotionPreferences";
import { useAppTheme } from "../theme/ThemeProvider";
import { MascotInlineFrame } from "./MascotInlineFrame";
import { MascotIntensity, MascotLearningState, MascotRole, MascotSurface } from "./types";

type MascotReactionSurfaceProps = {
  title: string;
  body?: string;
  badge?: string;
  footer?: ReactNode;
  intensity?: MascotIntensity;
  learningState?: MascotLearningState;
  role?: MascotRole;
  style?: StyleProp<ViewStyle>;
  surface?: MascotSurface;
  testID?: string;
};

export function MascotReactionSurface({
  title,
  body,
  badge,
  footer,
  intensity = "medium",
  learningState,
  role = "celebrate",
  style,
  surface = "shared",
  testID = "mascot-reaction-surface",
}: MascotReactionSurfaceProps) {
  const theme = useAppTheme();
  const motion = useMotionPreferences();
  const styles = createStyles(theme);
  const mascotSize = motion.reduceMotionEnabled || surface !== "shared" ? "md" : "lg";

  return (
    <SurfaceCard depth="floating" style={style} testID={testID}>
      <View style={styles.content}>
        <MascotInlineFrame
          intensity={intensity}
          learningState={learningState}
          placement="feedback"
          role={role}
          size={mascotSize}
          surface={surface}
          testID={`${testID}-mascot`}
        />
        {badge ? <Text style={styles.badge}>{badge}</Text> : null}
        <Text style={styles.title} testID={`${testID}-title`}>
          {title}
        </Text>
        {body ? (
          <Text style={styles.body} testID={`${testID}-body`}>
            {body}
          </Text>
        ) : null}
        {footer ? <View style={styles.footer}>{footer}</View> : null}
      </View>
    </SurfaceCard>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  StyleSheet.create({
    content: {
      alignItems: "center",
      gap: theme.spacing.sm,
    },
    badge: {
      color: theme.colors.text.accent,
      textTransform: "uppercase",
      ...theme.typography.eyebrow,
    },
    title: {
      color: theme.colors.text.primary,
      textAlign: "center",
      ...theme.typography.sectionTitle,
    },
    body: {
      color: theme.colors.text.secondary,
      textAlign: "center",
      ...theme.typography.body,
    },
    footer: {
      width: "100%",
      marginTop: theme.spacing.xs,
    },
  });
