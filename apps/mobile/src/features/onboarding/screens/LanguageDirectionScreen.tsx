import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { AppButton } from "../../../ui/components/AppButton";
import { AppScreenShell } from "../../../ui/components/AppScreenShell";
import { SectionHeading } from "../../../ui/components/SectionHeading";
import { SurfaceCard } from "../../../ui/components/SurfaceCard";
import { MascotCoachCard } from "../../../ui/mascot";
import { useAppTheme } from "../../../ui/theme/ThemeProvider";
import { useSession } from "../../session/providers/SessionProvider";
import { persistLearningDirection } from "../../curriculum/state/learningDirectionStore";
import {
  DEFAULT_LEARNING_DIRECTION_ID,
  getLearningDirection,
  getInterfaceLanguageForDirection,
  LEARNING_DIRECTION_IDS,
  LearningDirectionId,
} from "../../curriculum/types/learningDirection";
import { OnboardingStackParamList } from "../navigation/OnboardingStack";

type Props = NativeStackScreenProps<OnboardingStackParamList, "LanguageDirection">;

const titleKeyByDirection: Record<LearningDirectionId, string> = {
  mn_to_en: "direction.options.mnToEn.title",
  en_to_mn: "direction.options.enToMn.title",
};

const descriptionKeyByDirection: Record<LearningDirectionId, string> = {
  mn_to_en: "direction.options.mnToEn.description",
  en_to_mn: "direction.options.enToMn.description",
};

export function LanguageDirectionScreen({ navigation }: Props) {
  const { i18n, t } = useTranslation("onboarding");
  const theme = useAppTheme();
  const styles = createStyles(theme);
  const { state } = useSession();
  const [selectedDirection, setSelectedDirection] = useState<LearningDirectionId>(
    DEFAULT_LEARNING_DIRECTION_ID
  );
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const selectedDirectionT = i18n.getFixedT(
    getInterfaceLanguageForDirection(selectedDirection),
    "onboarding"
  );

  const handleContinue = async () => {
    if (isSaving) {
      return;
    }

    setSaveError(null);
    setIsSaving(true);

    try {
      await persistLearningDirection(selectedDirection);
      await i18n.changeLanguage(getInterfaceLanguageForDirection(selectedDirection));
      navigation.navigate(state.status === "authenticated" ? "PurposeSelection" : "AccountAccess");
    } catch (_error) {
      setSaveError(selectedDirectionT("direction.persistError"));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AppScreenShell contentContainerStyle={styles.content} testID="language-direction-screen" variant="dense">
      <SurfaceCard depth="floating" style={styles.headerCard} variant="accent">
        <SectionHeading
          description={t("direction.subtitle")}
          style={styles.headerHeading}
          title={t("direction.title")}
        />
      </SurfaceCard>
      <MascotCoachCard
        body={t("direction.coachBody")}
        eyebrow={t("direction.coachEyebrow")}
        intensity="medium"
        role="guide"
        surface="onboarding"
        testID="language-direction-coach-card"
        title={t("direction.coachTitle")}
      />
      <SurfaceCard depth="floating" style={styles.selectionCard}>
        {LEARNING_DIRECTION_IDS.map((directionId) => {
          const direction = getLearningDirection(directionId);
          const directionT = i18n.getFixedT(
            getInterfaceLanguageForDirection(directionId),
            "onboarding"
          );
          const isSelected = selectedDirection === directionId;

          return (
            <Pressable
              accessibilityRole="radio"
              accessibilityState={{ selected: isSelected, disabled: isSaving }}
              disabled={isSaving}
              key={directionId}
              onPress={() => setSelectedDirection(directionId)}
              style={({ pressed }) => [
                styles.optionCard,
                isSelected && styles.optionCardSelected,
                pressed && !isSaving && styles.optionCardPressed,
                isSaving && styles.optionCardDisabled,
              ]}
              testID={`language-direction-option-${directionId}`}
            >
              <View style={styles.optionHeader}>
                <Text style={styles.optionLabel}>{directionT(titleKeyByDirection[directionId])}</Text>
                <View style={[styles.optionIndicator, isSelected && styles.optionIndicatorSelected]}>
                  {isSelected ? <View style={styles.optionIndicatorFill} /> : null}
                </View>
              </View>
              <Text style={styles.optionDescription}>
                {directionT(descriptionKeyByDirection[directionId])}
              </Text>
              <View style={styles.optionMetaRow}>
                <Text style={styles.optionMeta}>
                  {directionT(direction.sourceLabelKey)} {"->"} {directionT(direction.targetLabelKey)}
                </Text>
                <Text style={styles.optionBadge}>
                  {directionT(direction.isPlayable ? "direction.currentBadge" : "direction.plannedBadge")}
                </Text>
              </View>
            </Pressable>
          );
        })}
        {saveError ? <Text style={styles.errorText}>{saveError}</Text> : null}
        <AppButton
          disabled={isSaving}
          label={selectedDirectionT("direction.continueCta")}
          onPress={handleContinue}
          testID="language-direction-continue"
        />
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
    selectionCard: {
      gap: theme.spacing.md,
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
      borderColor: theme.colors.border.strong,
      backgroundColor: theme.colors.background.canvas,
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
    optionMetaRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: theme.spacing.md,
    },
    optionMeta: {
      color: theme.colors.text.tertiary,
      ...theme.typography.caption,
    },
    optionBadge: {
      color: theme.colors.text.accent,
      ...theme.typography.eyebrow,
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
  });
