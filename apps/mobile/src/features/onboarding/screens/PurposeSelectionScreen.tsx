import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { AppButton } from "../../../ui/components/AppButton";
import { AppScreenShell } from "../../../ui/components/AppScreenShell";
import { SectionHeading } from "../../../ui/components/SectionHeading";
import { SurfaceCard } from "../../../ui/components/SurfaceCard";
import { useAppTheme } from "../../../ui/theme/ThemeProvider";
import { persistSkippedIntent, persistSelectedIntents } from "../state/onboardingIntentStore";
import { OnboardingIntentValue, ONBOARDING_INTENT_VALUES } from "../types/onboardingIntent";
import { OnboardingStackParamList } from "../navigation/OnboardingStack";

type Props = NativeStackScreenProps<OnboardingStackParamList, "PurposeSelection">;

const toggleIntent = (
  selected: OnboardingIntentValue[],
  intent: OnboardingIntentValue
): OnboardingIntentValue[] => {
  if (selected.includes(intent)) {
    return selected.filter((value) => value !== intent);
  }

  return [...selected, intent];
};

export function PurposeSelectionScreen({ navigation }: Props) {
  const { t } = useTranslation("onboarding");
  const theme = useAppTheme();
  const styles = createStyles(theme);
  const [selectedIntents, setSelectedIntents] = useState<OnboardingIntentValue[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const handleContinue = async () => {
    if (selectedIntents.length === 0 || isSaving) {
      return;
    }

    setSaveError(null);
    setIsSaving(true);

    try {
      await persistSelectedIntents(selectedIntents);
      navigation.navigate("PlacementProfile");
    } catch (_error) {
      setSaveError(t("purpose.persistError"));
    } finally {
      setIsSaving(false);
    }
  };

  const handleSkip = async () => {
    if (isSaving) {
      return;
    }

    setSaveError(null);
    setIsSaving(true);

    try {
      await persistSkippedIntent();
      navigation.navigate("PlacementProfile");
    } catch (_error) {
      setSaveError(t("purpose.persistError"));
    } finally {
      setIsSaving(false);
    }
  };

  const isContinueDisabled = selectedIntents.length === 0 || isSaving;

  return (
    <AppScreenShell contentContainerStyle={styles.content} variant="dense">
      <SurfaceCard depth="floating" style={styles.headerCard} variant="accent">
        <SectionHeading
          description={t("purpose.subtitle")}
          style={styles.headerHeading}
          title={t("purpose.title")}
        />
        <AppButton
          block={false}
          disabled={isSaving}
          label={t("purpose.skipCta")}
          onPress={handleSkip}
          style={styles.skipButton}
          testID="purpose-skip-inline"
          variant="ghost"
        />
      </SurfaceCard>
      <SurfaceCard depth="floating" style={styles.selectionCard}>
        <View style={styles.optionList}>
          {ONBOARDING_INTENT_VALUES.map((intent) => {
            const isSelected = selectedIntents.includes(intent);

            return (
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: isSelected, disabled: isSaving }}
                disabled={isSaving}
                key={intent}
                onPress={() => !isSaving && setSelectedIntents((current) => toggleIntent(current, intent))}
                style={({ pressed }) => [
                  styles.optionCard,
                  isSelected && styles.optionCardSelected,
                  pressed && styles.optionCardPressed,
                  isSaving && styles.optionCardDisabled,
                ]}
                testID={`purpose-option-${intent}`}
              >
                <View style={styles.optionHeader}>
                  <Text style={styles.optionLabel}>{t(`purpose.options.${intent}.label`)}</Text>
                  <View style={[styles.optionIndicator, isSelected && styles.optionIndicatorSelected]}>
                    {isSelected ? <View style={styles.optionIndicatorFill} /> : null}
                  </View>
                </View>
                <Text style={styles.optionDescription}>{t(`purpose.options.${intent}.description`)}</Text>
              </Pressable>
            );
          })}
        </View>
        {saveError ? <Text style={styles.errorText}>{saveError}</Text> : null}
        <AppButton
          disabled={isContinueDisabled}
          label={t("purpose.continueCta")}
          onPress={handleContinue}
          testID="purpose-continue"
        />
        <Text style={styles.skipHint}>{t("purpose.hint")}</Text>
      </SurfaceCard>
    </AppScreenShell>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  StyleSheet.create({
    content: {
      gap: theme.spacing.lg,
    },
    headerCard: {
      gap: theme.spacing.md,
    },
    headerHeading: {
      gap: theme.spacing.xs,
    },
    skipButton: {
      alignSelf: "flex-start",
    },
    selectionCard: {
      gap: theme.spacing.md,
    },
    optionList: {
      gap: theme.spacing.sm,
    },
    optionCard: {
      borderRadius: theme.radius.lg,
      borderWidth: 1,
      borderColor: theme.colors.border.subtle,
      backgroundColor: theme.colors.surface.primary,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
      gap: theme.spacing.xs,
    },
    optionCardSelected: {
      borderColor: theme.colors.border.emphasis,
      backgroundColor: theme.colors.surface.accentSoft,
      ...theme.shadows.card,
    },
    optionCardPressed: {
      backgroundColor: theme.colors.background.canvas,
      borderColor: theme.colors.border.strong,
      transform: [{ translateY: 1 }],
      ...theme.shadows.pressed,
    },
    optionCardDisabled: {
      opacity: 0.72,
    },
    optionHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: theme.spacing.md,
    },
    optionLabel: {
      flex: 1,
      color: theme.colors.text.primary,
      ...theme.typography.bodyStrong,
    },
    optionDescription: {
      color: theme.colors.text.secondary,
      ...theme.typography.body,
    },
    optionIndicator: {
      width: 22,
      height: 22,
      borderRadius: theme.radius.round,
      borderWidth: 1,
      borderColor: theme.colors.border.strong,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme.colors.background.canvas,
    },
    optionIndicatorSelected: {
      borderColor: theme.colors.action.primary,
    },
    optionIndicatorFill: {
      width: 10,
      height: 10,
      borderRadius: theme.radius.round,
      backgroundColor: theme.colors.action.primary,
    },
    errorText: {
      color: theme.colors.status.danger,
      ...theme.typography.caption,
    },
    skipHint: {
      color: theme.colors.text.tertiary,
      textAlign: "center",
      ...theme.typography.caption,
    },
  });
