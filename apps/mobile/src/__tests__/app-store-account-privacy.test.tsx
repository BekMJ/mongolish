import React from "react";
import { Alert } from "react-native";
import renderer, { act } from "react-test-renderer";
import { AccountSettingsScreen } from "../features/account/screens/AccountSettingsScreen";
import { PrivacyPolicyScreen } from "../features/account/screens/PrivacyPolicyScreen";
import { i18n, initializeI18n } from "../i18n";
import { ThemeProvider } from "../ui/theme/ThemeProvider";
import { useSession } from "../features/session/providers/SessionProvider";

jest.mock("../features/session/providers/SessionProvider", () => ({
  useSession: jest.fn(),
}));

const mockedUseSession = useSession as jest.MockedFunction<typeof useSession>;

const createNavigation = () =>
  ({
    navigate: jest.fn(),
    reset: jest.fn(),
  }) as any;

describe("App Store account and privacy readiness", () => {
  beforeAll(async () => {
    await initializeI18n();
  });

  beforeEach(async () => {
    await i18n.changeLanguage("en");
    mockedUseSession.mockReturnValue({
      clearSessionError: jest.fn(),
      completeOnboarding: jest.fn(async () => undefined),
      continueAsGuest: jest.fn(async () => undefined),
      deleteAccount: jest.fn(async () => ({
        mode: "remote_requested",
        requestedAt: "2026-05-04T00:00:00.000Z",
      } as const)),
      invalidateSession: jest.fn(async () => undefined),
      route: "home",
      signIn: jest.fn(async () => undefined),
      signOut: jest.fn(async () => undefined),
      state: {
        authSession: {
          accessToken: "access",
          email: "reviewer@example.com",
          expiresAt: null,
          issuedAt: "2026-05-04T00:00:00.000Z",
          refreshToken: "refresh",
          userId: "user-review",
        },
        guestId: "guest-review",
        onboardingCompleted: true,
        sessionErrorKey: null,
        status: "authenticated",
      },
    });
  });

  it("exposes privacy policy and account deletion from account settings", () => {
    const navigation = createNavigation();
    let tree!: renderer.ReactTestRenderer;

    act(() => {
      tree = renderer.create(
        <ThemeProvider>
          <AccountSettingsScreen
            navigation={navigation}
            route={{ key: "account", name: "account", params: undefined }}
          />
        </ThemeProvider>
      );
    });

    expect(tree.root.findByProps({ testID: "account-settings-screen" })).toBeDefined();
    expect(tree.root.findByProps({ testID: "account-open-privacy-policy" })).toBeDefined();
    expect(tree.root.findByProps({ testID: "account-delete-account" })).toBeDefined();

    act(() => {
      tree.root.findByProps({ testID: "account-open-privacy-policy" }).props.onPress();
    });

    expect(navigation.navigate).toHaveBeenCalledWith("privacyPolicy");

    act(() => {
      tree.unmount();
    });
  });

  it("requires an explicit destructive confirmation before deletion runs", () => {
    const alertSpy = jest.spyOn(Alert, "alert").mockImplementation(jest.fn());
    let tree!: renderer.ReactTestRenderer;

    act(() => {
      tree = renderer.create(
        <ThemeProvider>
          <AccountSettingsScreen
            navigation={createNavigation()}
            route={{ key: "account", name: "account", params: undefined }}
          />
        </ThemeProvider>
      );
    });

    act(() => {
      tree.root.findByProps({ testID: "account-delete-account" }).props.onPress();
    });

    expect(alertSpy).toHaveBeenCalled();
    expect(mockedUseSession().deleteAccount).not.toHaveBeenCalled();

    alertSpy.mockRestore();

    act(() => {
      tree.unmount();
    });
  });

  it("renders an in-app privacy policy summary for reviewers", () => {
    let tree!: renderer.ReactTestRenderer;

    act(() => {
      tree = renderer.create(
        <ThemeProvider>
          <PrivacyPolicyScreen
            navigation={createNavigation()}
            route={{ key: "privacyPolicy", name: "privacyPolicy", params: undefined }}
          />
        </ThemeProvider>
      );
    });

    expect(tree.root.findByProps({ testID: "privacy-policy-screen" })).toBeDefined();

    act(() => {
      tree.unmount();
    });
  });
});
