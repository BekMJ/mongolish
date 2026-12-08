import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Linking, StyleSheet, Text } from "react-native";
import { useTranslation } from "react-i18next";
import type { RootStackParamList } from "../../../navigation/RootNavigator";
import { AppButton } from "../../../ui/components/AppButton";
import { AppScreenShell } from "../../../ui/components/AppScreenShell";
import { SectionHeading } from "../../../ui/components/SectionHeading";
import { SurfaceCard } from "../../../ui/components/SurfaceCard";
import { useAppTheme } from "../../../ui/theme/ThemeProvider";

type Props = NativeStackScreenProps<RootStackParamList, "privacyPolicy">;

const getPrivacyPolicyUrl = (): string | null => {
  const configuredUrl = process.env.EXPO_PUBLIC_PRIVACY_POLICY_URL?.trim();

  return configuredUrl || null;
};

export function PrivacyPolicyScreen(_props: Props) {
  const { t } = useTranslation("account");
  const theme = useAppTheme();
  const styles = createStyles(theme);
  const privacyPolicyUrl = getPrivacyPolicyUrl();

  const openExternalPolicy = async () => {
    if (!privacyPolicyUrl) {
      return;
    }

    await Linking.openURL(privacyPolicyUrl);
  };

  return (
    <AppScreenShell contentContainerStyle={styles.content} testID="privacy-policy-screen" variant="dense">
      <SurfaceCard depth="floating" style={styles.heroCard} variant="accent">
        <SectionHeading
          description={t("policy.subtitle")}
          style={styles.heading}
          title={t("policy.title")}
        />
      </SurfaceCard>

      <SurfaceCard depth="floating" style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>{t("policy.dataTitle")}</Text>
        <Text style={styles.body}>{t("policy.dataBody")}</Text>
      </SurfaceCard>

      <SurfaceCard depth="floating" style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>{t("policy.permissionsTitle")}</Text>
        <Text style={styles.body}>{t("policy.permissionsBody")}</Text>
      </SurfaceCard>

      <SurfaceCard depth="floating" style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>{t("policy.deletionTitle")}</Text>
        <Text style={styles.body}>{t("policy.deletionBody")}</Text>
      </SurfaceCard>

      <SurfaceCard depth="floating" style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>{t("policy.metadataTitle")}</Text>
        <Text style={styles.body}>
          {privacyPolicyUrl ? privacyPolicyUrl : t("policy.externalPolicyMissing")}
        </Text>
        {privacyPolicyUrl ? (
          <AppButton
            label={t("policy.openExternalCta")}
            onPress={openExternalPolicy}
            testID="privacy-policy-open-external"
            variant="ghost"
          />
        ) : null}
      </SurfaceCard>
    </AppScreenShell>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  StyleSheet.create({
    content: {
      gap: theme.spacing.lg,
    },
    heroCard: {
      gap: theme.spacing.md,
    },
    heading: {
      gap: theme.spacing.xs,
    },
    sectionCard: {
      gap: theme.spacing.md,
    },
    sectionTitle: {
      color: theme.colors.text.primary,
      ...theme.typography.sectionTitle,
    },
    body: {
      color: theme.colors.text.secondary,
      ...theme.typography.body,
    },
  });
