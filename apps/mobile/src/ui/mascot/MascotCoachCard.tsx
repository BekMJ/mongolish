import { ReactNode } from "react";
import { StyleProp, StyleSheet, Text, View, ViewStyle } from "react-native";
import { SurfaceCard } from "../components/SurfaceCard";
import { useAppTheme } from "../theme/ThemeProvider";
import { MascotInlineFrame } from "./MascotInlineFrame";
import { MascotIntensity, MascotLearningState, MascotRole, MascotSurface } from "./types";

type MascotCoachCardProps = {
  title: string;
  body: string;
  eyebrow?: string;
  footer?: ReactNode;
  intensity?: MascotIntensity;
  learningState?: MascotLearningState;
  role?: MascotRole;
  style?: StyleProp<ViewStyle>;
  surface?: MascotSurface;
  testID?: string;
};

export function MascotCoachCard({
  title,
  body,
  eyebrow,
  footer,
  intensity = "medium",
  learningState,
  role = "guide",
  style,
  surface = "shared",
  testID = "mascot-coach-card",
}: MascotCoachCardProps) {
  const theme = useAppTheme();
  const styles = createStyles(theme);

  return (
    <SurfaceCard depth="floating" style={style} testID={testID} variant="accent">
      <View style={styles.row}>
        <MascotInlineFrame
          intensity={intensity}
          learningState={learningState}
          placement="coach"
          role={role}
          size="md"
          surface={surface}
          testID={`${testID}-mascot`}
        />
        <View style={styles.copyRail}>
          {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
          <Text style={styles.title} testID={`${testID}-title`}>
            {title}
          </Text>
          <Text style={styles.body} testID={`${testID}-body`}>
            {body}
          </Text>
        </View>
      </View>
      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </SurfaceCard>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  StyleSheet.create({
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: theme.spacing.md,
    },
    copyRail: {
      flex: 1,
      gap: theme.spacing.xs,
    },
    eyebrow: {
      color: theme.colors.text.tertiary,
      textTransform: "uppercase",
      ...theme.typography.eyebrow,
    },
    title: {
      color: theme.colors.text.primary,
      ...theme.typography.sectionTitle,
    },
    body: {
      color: theme.colors.text.secondary,
      ...theme.typography.body,
    },
    footer: {
      marginTop: theme.spacing.xs,
    },
  });
