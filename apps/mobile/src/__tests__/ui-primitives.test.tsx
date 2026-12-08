import React from "react";
import renderer, { act } from "react-test-renderer";
import { StyleSheet, Text, View } from "react-native";
import { AppButton, resolveAppButtonStyles } from "../ui/components/AppButton";
import { SectionHeading } from "../ui/components/SectionHeading";
import { StateChip, resolveStateChipStyles } from "../ui/components/StateChip";
import { SurfaceCard } from "../ui/components/SurfaceCard";
import { ThemeProvider } from "../ui/theme/ThemeProvider";
import { appTheme } from "../ui/theme/tokens";

describe("Phase 14 shared UI primitives", () => {
  it("renders readable surface cards and section headings", async () => {
    let tree: renderer.ReactTestRenderer;

    await act(async () => {
      tree = renderer.create(
        <ThemeProvider>
          <SurfaceCard padding="compact" testID="surface-card" variant="accent">
            <SectionHeading
              description="Learner-critical Mongolian copy stays readable."
              eyebrow="Progress"
              testID="section-heading"
              tone="inverse"
              title="Companion dashboard"
            />
          </SurfaceCard>
        </ThemeProvider>
      );
    });

    const card = tree!.root
      .findAllByType(View)
      .find((node) => node.props.testID === "surface-card");
    const cardStyle = StyleSheet.flatten(card?.props.style);
    const heading = tree!.root.findByProps({ testID: "section-heading" });

    expect(cardStyle.backgroundColor).toBe(appTheme.colors.surface.accentSoft);
    expect(cardStyle.paddingHorizontal).toBe(appTheme.spacing.md);
    expect(heading.findAllByType(Text).map((node) => node.props.children)).toEqual(
      expect.arrayContaining(["Progress", "Companion dashboard", "Learner-critical Mongolian copy stays readable."])
    );

    act(() => {
      tree!.unmount();
    });
  });

  it("exposes tactile button states for primary actions", async () => {
    let tree: renderer.ReactTestRenderer;

    await act(async () => {
      tree = renderer.create(
        <ThemeProvider>
          <AppButton label="Continue" testID="app-button" variant="primary" />
        </ThemeProvider>
      );
    });

    const idleStyle = StyleSheet.flatten(
      resolveAppButtonStyles(appTheme, {
        block: true,
        disabled: false,
        pressed: false,
        variant: "primary",
      }).container
    );
    const pressedStyle = StyleSheet.flatten(
      resolveAppButtonStyles(appTheme, {
        block: true,
        disabled: false,
        pressed: true,
        variant: "primary",
      }).container
    );

    expect(idleStyle.backgroundColor).toBe(appTheme.colors.action.primary);
    expect(pressedStyle.backgroundColor).toBe(appTheme.colors.action.primaryPressed);

    act(() => {
      tree!.unmount();
    });
  });

  it("renders selected and disabled chip states distinctly", async () => {
    let tree: renderer.ReactTestRenderer;

    await act(async () => {
      tree = renderer.create(
        <ThemeProvider>
          <>
            <StateChip label="3" selected testID="chip-selected" />
            <StateChip disabled label="4" testID="chip-disabled" />
          </>
        </ThemeProvider>
      );
    });

    const selectedStyle = StyleSheet.flatten(
      resolveStateChipStyles(appTheme, {
        disabled: false,
        pressed: false,
        selected: true,
      }).container
    );
    const disabledStyle = StyleSheet.flatten(
      resolveStateChipStyles(appTheme, {
        disabled: true,
        pressed: false,
        selected: false,
      }).container
    );

    expect(selectedStyle.backgroundColor).toBe(appTheme.colors.action.chipSelected);
    expect(disabledStyle.backgroundColor).toBe(appTheme.colors.action.disabled);

    act(() => {
      tree!.unmount();
    });
  });
});
