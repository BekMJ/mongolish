import { StyleProp, StyleSheet, Text, View, ViewStyle } from "react-native";
import { useAppTheme } from "../theme/ThemeProvider";

type SectionHeadingProps = {
  align?: "left" | "center";
  description?: string;
  eyebrow?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  tone?: "default" | "inverse";
  title: string;
};

export function SectionHeading({
  align = "left",
  description,
  eyebrow,
  style,
  testID,
  tone = "default",
  title,
}: SectionHeadingProps) {
  const theme = useAppTheme();
  const styles = createStyles(theme);
  const isCentered = align === "center";

  return (
    <View style={[styles.container, isCentered && styles.centered, style]} testID={testID}>
      {eyebrow ? <Text style={[styles.eyebrow, tone === "inverse" && styles.inverseEyebrow]}>{eyebrow}</Text> : null}
      <Text style={[styles.title, tone === "inverse" && styles.inverseTitle, isCentered && styles.centerText]}>
        {title}
      </Text>
      {description ? (
        <Text
          style={[
            styles.description,
            tone === "inverse" && styles.inverseDescription,
            isCentered && styles.centerText,
          ]}
        >
          {description}
        </Text>
      ) : null}
    </View>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  StyleSheet.create({
    container: {
      gap: theme.spacing.xs,
    },
    centered: {
      alignItems: "center",
    },
    centerText: {
      textAlign: "center",
    },
    eyebrow: {
      color: theme.colors.text.accent,
      textTransform: "uppercase",
      ...theme.typography.eyebrow,
    },
    inverseEyebrow: {
      color: theme.colors.surface.accent,
    },
    title: {
      color: theme.colors.text.primary,
      ...theme.typography.sectionTitle,
    },
    inverseTitle: {
      color: theme.colors.text.inverse,
    },
    description: {
      color: theme.colors.text.secondary,
      ...theme.typography.body,
    },
    inverseDescription: {
      color: theme.colors.surface.accentSoft,
    },
  });
