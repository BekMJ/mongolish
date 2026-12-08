import React from "react";
import renderer, { act } from "react-test-renderer";
import { OnboardingCompleteScreen } from "../features/onboarding/screens/OnboardingCompleteScreen";
import { i18n, initializeI18n } from "../i18n";
import { ThemeProvider } from "../ui/theme/ThemeProvider";
import { useSession } from "../features/session/providers/SessionProvider";

jest.mock("../features/session/providers/SessionProvider", () => ({
  useSession: jest.fn(),
}));

const mockedUseSession = useSession as jest.MockedFunction<typeof useSession>;

const createNavigation = () => {
  const parentNavigation = {
    reset: jest.fn(),
  };

  return {
    getParent: jest.fn(() => ({
      reset: parentNavigation.reset,
    })),
    popToTop: jest.fn(),
  } as any;
};

const renderScreen = (navigation = createNavigation()) => {
  let tree!: renderer.ReactTestRenderer;

  act(() => {
    tree = renderer.create(
      <ThemeProvider>
        <OnboardingCompleteScreen
          navigation={navigation}
          route={{
            key: "complete",
            name: "Complete",
            params: undefined,
          }}
        />
      </ThemeProvider>
    );
  });

  return { navigation, tree };
};

describe("onboarding completion navigation", () => {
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
        mode: "guest_local",
        requestedAt: "2026-05-04T00:00:00.000Z",
      } as const)),
      invalidateSession: jest.fn(async () => undefined),
      route: "onboarding",
      signIn: jest.fn(async () => undefined),
      signOut: jest.fn(async () => undefined),
      state: {
        authSession: null,
        guestId: "test-guest",
        onboardingCompleted: false,
        sessionErrorKey: null,
        status: "guest",
      },
    });
  });

  it("resets to home after completing onboarding instead of leaving users on the summary screen", async () => {
    const { navigation, tree } = renderScreen();

    await act(async () => {
      await tree.root.findByProps({ testID: "complete-primary-cta" }).props.onPress();
    });

    expect(mockedUseSession().completeOnboarding).toHaveBeenCalled();
    expect(navigation.getParent().reset).toHaveBeenCalledWith({
      index: 0,
      routes: [{ name: "home" }],
    });

    act(() => {
      tree.unmount();
    });
  });
});
