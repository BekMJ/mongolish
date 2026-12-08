import React from "react";
import renderer, { act } from "react-test-renderer";
import { Text } from "react-native";
import App from "../../App";
import { ThemeProvider, useAppTheme } from "../ui/theme/ThemeProvider";
import { appTheme } from "../ui/theme/tokens";
import { buildNavigationTheme } from "../ui/theme/navigationTheme";

jest.mock("../i18n", () => ({
  initializeI18n: jest.fn(async () => undefined),
}));

jest.mock("react-native-safe-area-context", () => ({
  SafeAreaProvider: ({ children }: { children: React.ReactNode }) => children,
  SafeAreaView: ({ children, ...props }: any) => {
    const React = require("react");
    const { View } = require("react-native");

    return <View {...props}>{children}</View>;
  },
}));

jest.mock("../navigation/RootNavigator", () => ({
  RootNavigator: () => {
    const React = require("react");
    const { View } = require("react-native");

    return <View testID="mock-root-navigator" />;
  },
}));

function ThemeProbe() {
  const theme = useAppTheme();

  return (
    <Text testID="theme-probe">
      {JSON.stringify({
        background: theme.colors.background.app,
        primaryAction: theme.colors.action.primary,
        titleSize: theme.typography.title.fontSize,
        chipRadius: theme.radius.pill,
      })}
    </Text>
  );
}

describe("Phase 14 theme provider foundation", () => {
  it("exposes the shared theme contract through the provider", async () => {
    let tree: renderer.ReactTestRenderer;

    await act(async () => {
      tree = renderer.create(
        <ThemeProvider>
          <ThemeProbe />
        </ThemeProvider>
      );
    });

    expect(tree!.root.findByProps({ testID: "theme-probe" }).props.children).toContain(
      appTheme.colors.background.app
    );

    act(() => {
      tree!.unmount();
    });
  });

  it("builds a navigation theme from the shared tokens", () => {
    const navigationTheme = buildNavigationTheme(appTheme);

    expect(navigationTheme.colors.background).toBe(appTheme.colors.background.canvas);
    expect(navigationTheme.colors.card).toBe(appTheme.colors.background.chrome);
    expect(navigationTheme.colors.primary).toBe(appTheme.colors.action.primary);
  });

  it("wires the app shell through the shared theme", async () => {
    let tree: renderer.ReactTestRenderer;

    await act(async () => {
      tree = renderer.create(<App />);
    });
    await act(async () => undefined);

    const rootView = tree!.root.findByProps({ testID: "app-root" });
    const flattenedStyle = Array.isArray(rootView.props.style)
      ? Object.assign({}, ...rootView.props.style)
      : rootView.props.style;

    expect(flattenedStyle.backgroundColor).toBe(appTheme.colors.background.app);

    act(() => {
      tree!.unmount();
    });
  });
});
