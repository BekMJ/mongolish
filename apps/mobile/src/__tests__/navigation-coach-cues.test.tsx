import React from "react";
import renderer, { act } from "react-test-renderer";
import { ThemeProvider } from "../ui/theme/ThemeProvider";
import { SignInScreen } from "../features/auth/screens/SignInScreen";
import { SignUpScreen } from "../features/auth/screens/SignUpScreen";

jest.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

jest.mock("../features/session/providers/SessionProvider", () => ({
  useSession: () => ({
    completeOnboarding: jest.fn(),
    signIn: jest.fn(),
    signOut: jest.fn(),
    state: {
      authSession: null,
      guestId: "test-guest",
      onboardingCompleted: false,
      sessionErrorKey: null,
      status: "guest",
    },
  }),
}));

const createSignInProps = () =>
  ({
    navigation: {
      navigate: jest.fn(),
      reset: jest.fn(),
    },
    route: {
      key: "signin-coach-cue-key",
      name: "auth",
      params: undefined,
    },
  }) as any;

const createSignUpProps = () =>
  ({
    navigation: {
      navigate: jest.fn(),
      reset: jest.fn(),
    },
    route: {
      key: "signup-coach-cue-key",
      name: "signUp",
      params: undefined,
    },
  }) as any;

describe("Phase 21 navigation-adjacent coach cues", () => {
  it("shows a coach cue on sign-in while keeping the auth form anchors intact", () => {
    let tree!: renderer.ReactTestRenderer;

    act(() => {
      tree = renderer.create(
        <ThemeProvider>
          <SignInScreen {...createSignInProps()} />
        </ThemeProvider>
      );
    });

    expect(tree.root.findByProps({ testID: "signin-coach-card" })).toBeDefined();
    expect(tree.root.findByProps({ testID: "signin-email-input" })).toMatchObject({
      props: {
        autoComplete: "email",
        returnKeyType: "next",
        textContentType: "emailAddress",
      },
    });
    expect(tree.root.findByProps({ testID: "signin-password-input" })).toMatchObject({
      props: {
        autoComplete: "current-password",
        returnKeyType: "done",
        submitBehavior: "submit",
        textContentType: "password",
      },
    });
    expect(tree.root.findByProps({ testID: "app-screen-shell-keyboard-aware" })).toBeDefined();
    expect(tree.root.findByProps({ testID: "signin-submit" })).toBeDefined();

    act(() => {
      tree.unmount();
    });
  });

  it("shows a coach cue on sign-up while keeping the form flow intact", () => {
    let tree!: renderer.ReactTestRenderer;

    act(() => {
      tree = renderer.create(
        <ThemeProvider>
          <SignUpScreen {...createSignUpProps()} />
        </ThemeProvider>
      );
    });

    expect(tree.root.findByProps({ testID: "signup-coach-card" })).toBeDefined();
    expect(tree.root.findByProps({ testID: "signup-email-input" })).toMatchObject({
      props: {
        autoComplete: "email",
        returnKeyType: "next",
        textContentType: "emailAddress",
      },
    });
    expect(tree.root.findByProps({ testID: "signup-password-input" })).toMatchObject({
      props: {
        autoComplete: "new-password",
        returnKeyType: "done",
        submitBehavior: "submit",
        textContentType: "newPassword",
      },
    });
    expect(tree.root.findByProps({ testID: "app-screen-shell-keyboard-aware" })).toBeDefined();
    expect(tree.root.findByProps({ testID: "signup-submit" })).toBeDefined();

    act(() => {
      tree.unmount();
    });
  });
});
