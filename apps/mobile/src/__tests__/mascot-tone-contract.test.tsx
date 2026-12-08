import React from "react";
import renderer, { act } from "react-test-renderer";
import { AccessibilityInfo } from "react-native";
import { ThemeProvider } from "../ui/theme/ThemeProvider";
import {
  clampMascotIntensity,
  mascotToneGuidelines,
  resolveMascotEmphasis,
} from "../ui/mascot/mascotToneGuidelines";
import { MascotInlineFrame } from "../ui/mascot/MascotInlineFrame";
import { MascotReactionSurface } from "../ui/mascot/MascotReactionSurface";

function countUniqueAccentIds(tree: renderer.ReactTestRenderer, prefix: string) {
  return new Set(
    tree.root
      .findAll((node) => String(node.props.testID ?? "").startsWith(prefix))
      .map((node) => String(node.props.testID))
  ).size;
}

describe("Phase 20 mascot tone contract", () => {
  beforeEach(() => {
    jest.spyOn(AccessibilityInfo, "addEventListener").mockReturnValue({ remove: jest.fn() } as never);
    jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(false);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("keeps the Home surface capped at medium intensity", () => {
    expect(clampMascotIntensity("high", "home")).toBe("medium");
    expect(resolveMascotEmphasis("home")).toBe("spotlight");
  });

  it("keeps onboarding guidance out of full celebration mode", () => {
    expect(mascotToneGuidelines.onboarding.allowedRoles).toEqual(["guide", "encourage", "caution"]);
    expect(resolveMascotEmphasis("onboarding")).toBe("supporting");
  });

  it("renders mascot primitives safely under reduced motion", async () => {
    jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(true);

    let tree: renderer.ReactTestRenderer;

    await act(async () => {
      tree = renderer.create(
        <ThemeProvider>
          <MascotInlineFrame
            intensity="high"
            role="celebrate"
            surface="journey"
            testID="tone-reduced-motion"
          />
        </ThemeProvider>
      );
    });
    await act(async () => undefined);

    expect(tree!.root.findByProps({ testID: "tone-reduced-motion" })).toBeDefined();
    expect(tree!.root.findByProps({ testID: "tone-reduced-motion-expression" })).toBeDefined();
    expect(countUniqueAccentIds(tree!, "tone-reduced-motion-accent-")).toBe(0);

    act(() => {
      tree!.unmount();
    });
  });

  it("keeps repeated lesson reactions out of oversized mascot rendering", async () => {
    let tree: renderer.ReactTestRenderer;

    await act(async () => {
      tree = renderer.create(
        <ThemeProvider>
          <MascotReactionSurface
            body="feedback"
            surface="lesson"
            title="Reaction"
            testID="tone-lesson-reaction"
          />
        </ThemeProvider>
      );
    });
    await act(async () => undefined);

    expect(countUniqueAccentIds(tree!, "tone-lesson-reaction-mascot-accent-")).toBe(2);

    act(() => {
      tree!.unmount();
    });
  });
});
