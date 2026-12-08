import React from "react";
import renderer, { act } from "react-test-renderer";
import { appTheme } from "../ui/theme/tokens";
import { ThemeProvider } from "../ui/theme/ThemeProvider";
import { buildAppStackScreenOptions } from "../ui/navigation/AppStackHeader";
import { resolveAppMotionPreferences } from "../ui/motion/useMotionPreferences";
import { initializeI18n } from "../i18n";

describe("Phase 14 navigation header contract", () => {
  beforeAll(async () => {
    await initializeI18n();
  });

  it("builds shared stack options with the purple-blue navigation chrome defaults", () => {
    const options = buildAppStackScreenOptions(appTheme, resolveAppMotionPreferences(appTheme, false));

    expect(options.headerShadowVisible).toBe(false);
    expect(options.headerTintColor).toBe(appTheme.colors.action.primary);
    expect(options.headerStyle).toMatchObject({
      backgroundColor: appTheme.colors.background.chrome,
    });
    expect(options.contentStyle).toMatchObject({
      backgroundColor: appTheme.colors.background.canvas,
    });
    expect(options.animation).toBe("fade");
    expect(options.animationDuration).toBe(appTheme.motion.duration.transition);
  });

  it("drops shared stack animation when reduced motion is enabled", () => {
    const options = buildAppStackScreenOptions(appTheme, resolveAppMotionPreferences(appTheme, true));

    expect(options.animation).toBe("none");
    expect(options.animationDuration).toBe(0);
  });

  it("renders the shared header title and only shows the shared back button when back is available", () => {
    const options = buildAppStackScreenOptions(appTheme);
    let backTree!: renderer.ReactTestRenderer;
    let noBackTree!: renderer.ReactTestRenderer;

    act(() => {
      backTree = renderer.create(
        <ThemeProvider>
          {options.header?.({
            back: { title: "Буцах" },
            navigation: {
              goBack: jest.fn(),
            },
            options: {
              title: "Сургалтын зам",
            },
            route: {
              key: "curriculum-test-key",
              name: "curriculum",
            },
          } as never) ?? null}
        </ThemeProvider>
      );
      noBackTree = renderer.create(
        <ThemeProvider>
          {options.header?.({
            navigation: {
              goBack: jest.fn(),
            },
            options: {
              title: "Нүүр",
            },
            route: {
              key: "home-test-key",
              name: "home",
            },
          } as never) ?? null}
        </ThemeProvider>
      );
    });

    expect(backTree.root.findByProps({ testID: "app-stack-header" })).toBeDefined();
    expect(backTree.root.findByProps({ testID: "app-stack-header-title" })).toBeDefined();
    expect(backTree.root.findByProps({ testID: "app-back-button" })).toBeDefined();
    expect(noBackTree.root.findAllByProps({ testID: "app-back-button" })).toHaveLength(0);

    act(() => {
      backTree.unmount();
      noBackTree.unmount();
    });
  });
});
