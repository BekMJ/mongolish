import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { useTranslation } from "react-i18next";
import type { RootStackParamList } from "../../../navigation/RootNavigator";
import { AppButton } from "../../../ui/components/AppButton";
import { AppScreenShell } from "../../../ui/components/AppScreenShell";
import { SectionHeading } from "../../../ui/components/SectionHeading";
import { SurfaceCard } from "../../../ui/components/SurfaceCard";
import { MascotCoachCard } from "../../../ui/mascot";
import { useAppTheme } from "../../../ui/theme/ThemeProvider";
import { readPersistedLearningDirection } from "../../curriculum/state/learningDirectionStore";
import { useSession } from "../../session/providers/SessionProvider";
import { validateAuthCredentials } from "../schemas/authSchema";
import { getAuthAdapter } from "../services/authAdapter";
import { mapAuthErrorToKey } from "../services/authErrorMap";

type Props = NativeStackScreenProps<RootStackParamList, "auth">;

export function SignInScreen({ navigation }: Props) {
  const { t } = useTranslation("auth");
  const theme = useAppTheme();
  const styles = createStyles(theme);
  const { signIn, state } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (isSubmitting) {
      return;
    }

    setSubmitError(null);
    const validation = validateAuthCredentials({ email, password });

    if (!validation.success) {
      setFieldErrors(validation.errors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      const session = await getAuthAdapter().signIn(validation.data);
      await signIn(session);
      const persistedDirection = await readPersistedLearningDirection();
      navigation.reset({
        index: 0,
        routes: [
          state.onboardingCompleted
            ? { name: "home" }
            : { name: "onboarding", params: { screen: persistedDirection ? "PurposeSelection" : "LanguageDirection" } },
        ],
      });
    } catch (error) {
      setSubmitError(t(mapAuthErrorToKey(error)));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AppScreenShell contentContainerStyle={styles.content} keyboardAware variant="centered">
      <MascotCoachCard
        body={t("signIn.coachBody")}
        eyebrow={t("signIn.coachEyebrow")}
        intensity="low"
        role="guide"
        testID="signin-coach-card"
        title={t("signIn.coachTitle")}
      />
      <SurfaceCard depth="floating" style={styles.formCard}>
        <SectionHeading
          description={t("signIn.subtitle")}
          style={styles.heading}
          title={t("signIn.title")}
        />

        <View style={styles.fieldStack}>
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>{t("fields.email")}</Text>
            <TextInput
              accessibilityLabel={t("fields.email")}
              autoComplete="email"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              onChangeText={setEmail}
              placeholder={t("placeholders.email")}
              placeholderTextColor={theme.colors.text.tertiary}
              returnKeyType="next"
              style={styles.input}
              testID="signin-email-input"
              textContentType="emailAddress"
              value={email}
            />
            {fieldErrors.email ? <Text style={styles.errorText}>{t(fieldErrors.email)}</Text> : null}
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>{t("fields.password")}</Text>
            <TextInput
              accessibilityLabel={t("fields.password")}
              autoComplete="current-password"
              onChangeText={setPassword}
              placeholder={t("placeholders.password")}
              placeholderTextColor={theme.colors.text.tertiary}
              returnKeyType="done"
              secureTextEntry
              style={styles.input}
              submitBehavior="submit"
              testID="signin-password-input"
              textContentType="password"
              value={password}
            />
            {fieldErrors.password ? <Text style={styles.errorText}>{t(fieldErrors.password)}</Text> : null}
          </View>
        </View>

        {submitError ? <Text style={styles.errorText}>{submitError}</Text> : null}

        <AppButton
          disabled={isSubmitting}
          label={t("signIn.submitCta")}
          onPress={handleSubmit}
          testID="signin-submit"
        />

        <AppButton
          block={false}
          label={t("signIn.toSignUp")}
          onPress={() => navigation.navigate("signUp")}
          style={styles.linkButton}
          testID="signin-open-signup"
          variant="ghost"
        />
      </SurfaceCard>
    </AppScreenShell>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  StyleSheet.create({
    content: {
      width: "100%",
      gap: theme.spacing.lg,
    },
    formCard: {
      gap: theme.spacing.md,
    },
    heading: {
      gap: theme.spacing.xs,
    },
    fieldStack: {
      gap: theme.spacing.md,
    },
    fieldGroup: {
      gap: theme.spacing.xs,
    },
    label: {
      color: theme.colors.text.primary,
      ...theme.typography.caption,
    },
    input: {
      minHeight: 52,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      borderColor: theme.colors.border.subtle,
      backgroundColor: theme.colors.background.canvas,
      paddingHorizontal: theme.spacing.md,
      color: theme.colors.text.primary,
      ...theme.typography.body,
    },
    linkButton: {
      alignSelf: "center",
    },
    errorText: {
      color: theme.colors.status.danger,
      ...theme.typography.caption,
    },
  });
