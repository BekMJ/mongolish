import React from "react";
import renderer, { act } from "react-test-renderer";
import { AccessibilityInfo, Text } from "react-native";
import { renderWithTheme } from "./renderWithTheme";
import { MascotCoachCard } from "../ui/mascot/MascotCoachCard";
import { MascotInlineFrame } from "../ui/mascot/MascotInlineFrame";
import { MascotReactionSurface } from "../ui/mascot/MascotReactionSurface";

function countUniqueAccentIds(tree: renderer.ReactTestRenderer, prefix: string) {
  return new Set(
    tree.root
      .findAll((node) => String(node.props.testID ?? "").startsWith(prefix))
      .map((node) => String(node.props.testID))
  ).size;
}

describe("Phase 20 mascot primitives", () => {
  beforeEach(() => {
    jest.spyOn(AccessibilityInfo, "addEventListener").mockReturnValue({ remove: jest.fn() } as never);
    jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(false);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("renders the shared inline mascot frame with semantic state inputs", async () => {
    let tree!: renderer.ReactTestRenderer;

    await act(async () => {
      tree = renderWithTheme(
        <MascotInlineFrame intensity="medium" role="guide" surface="home" testID="mascot-inline" />
      );
    });
    await act(async () => undefined);

    expect(tree.root.findByProps({ testID: "mascot-inline" })).toBeDefined();
    expect(tree.root.findByProps({ testID: "mascot-inline-pose" })).toBeDefined();
    expect(tree.root.findByProps({ testID: "mascot-inline-avatar" })).toBeDefined();
    expect(tree.root.findByProps({ testID: "mascot-inline-antenna" })).toBeDefined();
    expect(tree.root.findByProps({ testID: "mascot-inline-cheek-left" })).toBeDefined();
    expect(tree.root.findByProps({ testID: "mascot-inline-expression" })).toBeDefined();

    act(() => {
      tree.unmount();
    });
  });

  it("renders a coach card with mascot and copy rails", async () => {
    let tree!: renderer.ReactTestRenderer;

    await act(async () => {
      tree = renderWithTheme(
        <MascotCoachCard
          body="Өнөөдрийн дараагийн алхмыг үргэлжлүүлээрэй."
          eyebrow="Coach"
          title="Хичээлээ үргэлжлүүл"
          testID="coach-card"
        />
      );
    });
    await act(async () => undefined);

    expect(tree.root.findByProps({ testID: "coach-card" })).toBeDefined();
    expect(tree.root.findByProps({ testID: "coach-card-mascot" })).toBeDefined();
    expect(tree.root.findByProps({ testID: "coach-card-title" }).props.children).toBe(
      "Хичээлээ үргэлжлүүл"
    );

    act(() => {
      tree.unmount();
    });
  });

  it("trims decorative accents under reduced motion", async () => {
    jest.spyOn(AccessibilityInfo, "addEventListener").mockReturnValue({ remove: jest.fn() } as never);
    jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(true);

    let tree!: renderer.ReactTestRenderer;

    await act(async () => {
      tree = renderWithTheme(
        <MascotInlineFrame
          intensity="high"
          role="celebrate"
          surface="journey"
          testID="reduced-motion-mascot"
        />
      );
    });
    await act(async () => undefined);

    expect(countUniqueAccentIds(tree, "reduced-motion-mascot-accent-")).toBe(0);

    act(() => {
      tree.unmount();
    });
  });

  it("renders a reaction surface with footer content", async () => {
    let tree!: renderer.ReactTestRenderer;

    await act(async () => {
      tree = renderWithTheme(
        <MascotReactionSurface
          badge="Milestone"
          body="Та шат ахилаа."
          footer={<Text testID="reaction-footer">Footer</Text>}
          title="Гайхалтай!"
          testID="reaction-surface"
        />
      );
    });
    await act(async () => undefined);

    expect(tree.root.findByProps({ testID: "reaction-surface-mascot" })).toBeDefined();
    expect(tree.root.findByProps({ testID: "reaction-surface-title" }).props.children).toBe(
      "Гайхалтай!"
    );
    expect(tree.root.findByProps({ testID: "reaction-footer" })).toBeDefined();

    act(() => {
      tree.unmount();
    });
  });

  it("caps decorative accents on repeated reaction surfaces", async () => {
    let tree!: renderer.ReactTestRenderer;

    await act(async () => {
      tree = renderWithTheme(
        <MascotReactionSurface
          badge="Lesson"
          body="Reinforcement"
          surface="lesson"
          title="Сайн хийлээ"
          testID="lesson-reaction-surface"
        />
      );
    });
    await act(async () => undefined);

    expect(countUniqueAccentIds(tree, "lesson-reaction-surface-mascot-accent-")).toBe(2);

    act(() => {
      tree.unmount();
    });
  });
});
