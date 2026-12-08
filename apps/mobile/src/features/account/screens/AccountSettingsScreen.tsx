import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useState } from "react";
import { Alert, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import type { RootStackParamList } from "../../../navigation/RootNavigator";
import { AppButton } from "../../../ui/components/AppButton";
import { AppScreenShell } from "../../../ui/components/AppScreenShell";
import { SectionHeading } from "../../../ui/components/SectionHeading";
import { SurfaceCard } from "../../../ui/components/SurfaceCard";
import { useAppTheme } from "../../../ui/theme/ThemeProvider";
import { AccountDeletionRequestError } from "../services/accountDeletionRequest";
import { useSession } from "../../session/providers/SessionProvider";

type Props = NativeStackScreenProps<RootStackParamList, "account">;

export function AccountSettingsScreen({ navigation }: Props) {
  const { t } = useTranslation("account");
  const theme = useAppTheme();
  const styles = createStyles(theme);
  const { deleteAccount, signOut, state } = useSession();
  const [isBusy, setIsBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const isAuthenticated = state.status === "authenticated";

  const resetToOnboarding = () => {
    navigation.reset({
      index: 0,
      routes: [{ name: "onboarding", params: { screen: "Welcome" } }],
    });
  };

  const handleSignOut = async () => {
    if (!isAuthenticated || isBusy) {
      return;
    }

    setIsBusy(true);
    setStatusMessage(null);

    try {
      await signOut();
      navigation.reset({ index: 0, routes: [{ name: "home" }] });
    } catch (_error) {
      setStatusMessage(t("errors.signOutFailed"));
    } finally {
      setIsBusy(false);
    }
  };

  const runDeletion = async () => {
    setIsBusy(true);
    setStatusMessage(null);

    try {
      const result = await deleteAccount();
      setStatusMessage(
        result.mode === "remote_requested"
          ? t("deletion.remoteRequested")
          : t("deletion.guestDeleted")
      );
      resetToOnboarding();
    } catch (error) {
      if (
        error instanceof AccountDeletionRequestError &&
        error.code === "ACCOUNT_DELETION_UNCONFIGURED"
      ) {
        setStatusMessage(t("errors.deletionUnconfigured"));
      } else {
        setStatusMessage(t("errors.deletionFailed"));
      }
    } finally {
      setIsBusy(false);
    }
  };

  const confirmDeletion = () => {
    Alert.alert(
      isAuthenticated ? t("deletion.confirmTitle") : t("deletion.confirmGuestTitle"),
      isAuthenticated ? t("deletion.confirmBody") : t("deletion.confirmGuestBody"),
      [
        { text: t("deletion.cancel"), style: "cancel" },
        {
          text: isAuthenticated ? t("deletion.confirmCta") : t("deletion.confirmGuestCta"),
          onPress: runDeletion,
          style: "destructive",
        },
      ]
    );
  };

  return (
    <AppScreenShell contentContainerStyle={styles.content} testID="account-settings-screen" variant="dense">
      <SurfaceCard depth="floating" style={styles.heroCard} variant="accent">
        <SectionHeading
          description={t("subtitle")}
          style={styles.heading}
          title={t("title")}
        />
      </SurfaceCard>

      <SurfaceCard depth="floating" style={styles.sectionCard}>
        <Text style={styles.eyebrow}>{t("status.eyebrow")}</Text>
        <Text style={styles.title} testID="account-status-title">
          {isAuthenticated ? t("status.signedIn") : t("status.guest")}
        </Text>
        <Text style={styles.body} testID="account-status-body">
          {isAuthenticated && state.authSession
            ? t("status.email", { email: state.authSession.email })
            : t("status.guestBody")}
        </Text>
      </SurfaceCard>

      <SurfaceCard depth="floating" style={styles.sectionCard}>
        <Text style={styles.eyebrow}>{t("privacy.eyebrow")}</Text>
        <Text style={styles.body}>{t("privacy.body")}</Text>
        <AppButton
          disabled={isBusy}
          label={t("privacy.openCta")}
          onPress={() => navigation.navigate("privacyPolicy")}
          testID="account-open-privacy-policy"
          variant="ghost"
        />
      </SurfaceCard>

      <SurfaceCard depth="floating" style={styles.sectionCard}>
        <Text style={styles.eyebrow}>{t("deletion.eyebrow")}</Text>
        <Text style={styles.body}>
          {isAuthenticated ? t("deletion.authenticatedBody") : t("deletion.guestBody")}
        </Text>
        {statusMessage ? (
          <Text style={styles.statusMessage} testID="account-action-status">
            {statusMessage}
          </Text>
        ) : null}
        {isAuthenticated ? (
          <AppButton
            disabled={isBusy}
            label={t("signOutCta")}
            onPress={handleSignOut}
            testID="account-sign-out"
            variant="ghost"
          />
        ) : null}
        <AppButton
          disabled={isBusy}
          label={isAuthenticated ? t("deletion.deleteAccountCta") : t("deletion.deleteGuestCta")}
          onPress={confirmDeletion}
          testID="account-delete-account"
          variant="secondary"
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
    heroCard: {
      gap: theme.spacing.md,
    },
    heading: {
      gap: theme.spacing.xs,
    },
    sectionCard: {
      gap: theme.spacing.md,
    },
    eyebrow: {
      color: theme.colors.text.accent,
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
    statusMessage: {
      color: theme.colors.text.accent,
      ...theme.typography.caption,
    },
  });
