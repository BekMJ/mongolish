import React from "react";
import renderer, { act } from "react-test-renderer";
import { ThemeProvider } from "../ui/theme/ThemeProvider";
import { WelcomeScreen } from "../features/onboarding/screens/WelcomeScreen";
import { AccountAccessScreen } from "../features/onboarding/screens/AccountAccessScreen";
import { PlacementProfileScreen } from "../features/onboarding/screens/PlacementProfileScreen";

jest.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

const createWelcomeProps = () =>
  ({
    navigation: {
      getParent: jest.fn(() => ({
        navigate: jest.fn(),
      })),
      navigate: jest.fn(),
    },
    route: {
      key: "welcome-coach-touchpoint-key",
      name: "Welcome",
      params: undefined,
    },
  }) as any;

const createPlacementProps = () =>
  ({
    navigation: {
      navigate: jest.fn(),
    },
    route: {
      key: "placement-profile-coach-touchpoint-key",
      name: "PlacementProfile",
      params: undefined,
    },
  }) as any;

describe("Phase 21 onboarding coach touchpoints", () => {
  it("renders a coach cue on the welcome screen without displacing the primary CTA", () => {
    let tree!: renderer.ReactTestRenderer;

    act(() => {
      tree = renderer.create(
        <ThemeProvider>
          <WelcomeScreen {...createWelcomeProps()} />
        </ThemeProvider>
      );
    });

    expect(tree.root.findByProps({ testID: "welcome-coach-card" })).toBeDefined();
    expect(tree.root.findByProps({ testID: "welcome-coach-card-title" })).toBeDefined();
    expect(tree.root.findByProps({ testID: "welcome-language-cta" })).toBeDefined();
    expect(tree.root.findAllByProps({ testID: "welcome-signup-cta" })).toHaveLength(0);
    expect(tree.root.findAllByProps({ testID: "welcome-signin-cta" })).toHaveLength(0);
    expect(tree.root.findAllByProps({ testID: "welcome-guest-cta" })).toHaveLength(0);

    act(() => {
      tree.unmount();
    });
  });

  it("renders localized account choices only after language direction", () => {
    let tree!: renderer.ReactTestRenderer;

    act(() => {
      tree = renderer.create(
        <ThemeProvider>
          <AccountAccessScreen
            navigation={{
              getParent: jest.fn(() => ({
                navigate: jest.fn(),
              })),
              navigate: jest.fn(),
            } as any}
            route={{
              key: "account-access-touchpoint-key",
              name: "AccountAccess",
              params: undefined,
            }}
          />
        </ThemeProvider>
      );
    });

    expect(tree.root.findByProps({ testID: "account-access-coach-card" })).toBeDefined();
    expect(tree.root.findByProps({ testID: "account-access-signup" })).toBeDefined();
    expect(tree.root.findByProps({ testID: "account-access-signin" })).toBeDefined();
    expect(tree.root.findByProps({ testID: "account-access-guest" })).toBeDefined();

    act(() => {
      tree.unmount();
    });
  });

  it("renders a placement coach cue above the placement decision content", () => {
    let tree!: renderer.ReactTestRenderer;

    act(() => {
      tree = renderer.create(
        <ThemeProvider>
          <PlacementProfileScreen {...createPlacementProps()} />
        </ThemeProvider>
      );
    });

    expect(tree.root.findByProps({ testID: "placement-profile-coach-card" })).toBeDefined();
    expect(tree.root.findByProps({ testID: "placement-profile-coach-card-body" })).toBeDefined();
    expect(tree.root.findByProps({ testID: "placement-profile-continue" })).toBeDefined();

    act(() => {
      tree.unmount();
    });
  });
});
