import React from "react";
import { act } from "react-test-renderer";
import { JourneyNodeCard } from "../features/curriculum/components/JourneyNodeCard";
import type { JourneyNode } from "../features/curriculum/progression/pathJourneyModel";
import { renderWithTheme } from "./renderWithTheme";

jest.mock("../ui/motion/usePressFeedback", () => ({
  usePressFeedback: () => ({
    animatedStyle: null,
    onPressIn: jest.fn(),
    onPressOut: jest.fn(),
  }),
}));

jest.mock("../ui/motion/useMotionPreset", () => ({
  useMotionPreset: () => null,
}));

const createNode = (overrides: Partial<JourneyNode> = {}): JourneyNode => ({
  id: "lesson-greetings-hello",
  unitId: "unit-basics-connection",
  unitOrder: 1,
  orderInUnit: 1,
  pathOrder: 1,
  nodeType: "lesson",
  titleKey: "curriculum.lessons.greetingsHello.title",
  objectiveKey: "curriculum.objectives.greetingsHello",
  prerequisiteLessonIds: [],
  passRule: { minAccuracy: 0.8, minCorrectAnswers: 6 },
  isReview: false,
  isCheckpoint: false,
  skillTags: ["greeting"],
  introducedItemIds: ["en:hello"],
  reviewItemIds: [],
  difficultyBand: "intro",
  rewardProfile: { baseXp: 14, bonusXp: 6, gems: 5, chestEligible: false },
  prioritizedIntents: ["daily_conversation"],
  learningDirectionId: "mn_to_en",
  prerequisitesSatisfied: true,
  isLocked: false,
  passed: false,
  bestAccuracy: 0,
  attempts: 0,
  completedAt: null,
  kind: "lesson",
  stageId: "survival_basics",
  state: "available",
  isCurrent: false,
  isPlacementEntry: false,
  isNextMilestone: false,
  sequenceIndex: 0,
  ...overrides,
});

describe("PATH-01 path node contract", () => {
  it("renders checkpoint semantics and placement badge when provided", () => {
    let tree: ReturnType<typeof renderWithTheme>;

    act(() => {
      tree = renderWithTheme(
        <JourneyNodeCard
          node={createNode({
            id: "lesson-greetings-review",
            kind: "checkpoint",
            isCheckpoint: true,
            isReview: true,
            isPlacementEntry: true,
            state: "current",
            isCurrent: true,
          })}
          statusLabel="Таны одоогийн цэг"
          testID="journey-node-checkpoint"
          title="Мэндчилгээний давтлага"
          typeLabel="Шалгах"
        />
      );
    });

    expect(tree!.root.findByProps({ testID: "journey-node-checkpoint" })).toBeTruthy();
    expect(tree!.root.findByProps({ testID: "journey-state-rail-journey-node-checkpoint" })).toBeTruthy();
    expect(tree!.root.findAllByProps({ children: "START" }).length).toBeGreaterThan(0);
    expect(tree!.root.findAllByProps({ children: "Шалгах" }).length).toBeGreaterThan(0);

    act(() => {
      tree!.unmount();
    });
  });

  it("renders locked-state copy for locked nodes", () => {
    let tree: ReturnType<typeof renderWithTheme>;

    act(() => {
      tree = renderWithTheme(
        <JourneyNodeCard
          node={createNode({
            id: "lesson-greetings-questions",
            state: "locked",
            isLocked: true,
          })}
          statusLabel="Түгжээтэй"
          testID="journey-node-locked"
          title="Товч асуулт асуух"
          typeLabel="Хичээл"
        />
      );
    });

    expect(tree!.root.findAllByProps({ children: "Түгжээтэй" }).length).toBeGreaterThan(0);

    act(() => {
      tree!.unmount();
    });
  });
});
