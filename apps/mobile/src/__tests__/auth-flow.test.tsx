import { createAuthAdapter } from "../features/auth/services/authAdapter";
import { mapAuthErrorToKey } from "../features/auth/services/authErrorMap";
import { validateAuthCredentials } from "../features/auth/schemas/authSchema";
import { i18n, initializeI18n } from "../i18n";

describe("ACCS-02 Mongolian auth flow contracts", () => {
  beforeAll(async () => {
    await initializeI18n();
  });

  beforeEach(async () => {
    await i18n.changeLanguage("mn");
  });

  it("returns localized validation keys for invalid form input", () => {
    const validation = validateAuthCredentials({
      email: "",
      password: "123",
    });

    expect(validation.success).toBe(false);
    expect(validation.errors).toEqual({
      email: "validation.emailRequired",
      password: "validation.passwordTooShort",
    });
    expect(i18n.t(validation.errors.email ?? "", { ns: "auth" })).toBe(
      "И-мэйл хаягаа оруулна уу."
    );
    expect(i18n.t(validation.errors.password ?? "", { ns: "auth" })).toBe(
      "Нууц үг хамгийн багадаа 8 тэмдэгттэй байна."
    );
  });

  it("supports deterministic mock sign-up and sign-in when managed credentials are absent", async () => {
    const adapter = createAuthAdapter({ mode: "mock" });

    const signUpSession = await adapter.signUp({
      email: "learner@example.com",
      password: "strong-pass-1",
    });

    const signInSession = await adapter.signIn({
      email: "learner@example.com",
      password: "strong-pass-1",
    });

    expect(signUpSession.userId).toBe("mock-user-1");
    expect(signInSession.userId).toBe("mock-user-1");
    expect(signInSession.email).toBe("learner@example.com");
  });

  it("rejects explicit managed mode when required managed credentials are absent", () => {
    expect(() => createAuthAdapter({ mode: "managed", managedConfig: {} })).toThrow(
      "Managed auth mode requires EXPO_PUBLIC_AUTH_BASE_URL and EXPO_PUBLIC_AUTH_API_KEY."
    );
  });

  it("maps duplicate-email errors through centralized i18n keys", async () => {
    expect.assertions(2);
    const adapter = createAuthAdapter({ mode: "mock" });
    await adapter.signUp({
      email: "dupe@example.com",
      password: "password-123",
    });

    let duplicateError: unknown = null;

    try {
      await adapter.signUp({
        email: "dupe@example.com",
        password: "password-123",
      });
    } catch (error) {
      duplicateError = error;
    }

    expect((duplicateError as { code?: string } | null)?.code).toBe("EMAIL_IN_USE");
    const key = mapAuthErrorToKey(duplicateError);
    expect(i18n.t(key, { ns: "auth" })).toBe("Энэ и-мэйлээр бүртгэлтэй хэрэглэгч байна.");
  });

  it("maps sign-in failures to localized invalid-credential messages", async () => {
    expect.assertions(2);
    const adapter = createAuthAdapter({ mode: "mock" });
    await adapter.signUp({
      email: "existing@example.com",
      password: "password-123",
    });

    try {
      await adapter.signIn({
        email: "existing@example.com",
        password: "wrong-password",
      });
    } catch (error) {
      const key = mapAuthErrorToKey(error);
      expect(key).toBe("errors.invalidCredentials");
      expect(i18n.t(key, { ns: "auth" })).toBe("И-мэйл эсвэл нууц үг буруу байна.");
    }
  });

  it("provides English auth copy for English-first onboarding", async () => {
    await i18n.changeLanguage("en");

    expect(i18n.t("signIn.submitCta", { ns: "auth" })).toBe("Sign in");
    expect(i18n.t("signUp.submitCta", { ns: "auth" })).toBe("Create account");
  });
});
