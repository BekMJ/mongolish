import React from "react";
import renderer, { act } from "react-test-renderer";
import { LessonSessionScreen } from "../features/lesson/screens/LessonSessionScreen";
import { buildSeedLessonPayload } from "../features/lesson/content/seedLessonCatalog";
import { EXERCISE_DIFFICULTY_RANK } from "../features/lesson/types/exercise";
import { persistLessonProgress } from "../features/curriculum/progression/progressionLedger";
import {
  clearPersistedLessonDraft,
  LESSON_DRAFT_SCHEMA_VERSION,
  persistLessonDraft,
  readPersistedLessonDraft,
} from "../features/lesson/storage/lessonDraftStorage";
import { i18n, initializeI18n } from "../i18n";
import { triggerSemanticHaptic } from "../ui/feedback/haptics";
import { renderWithTheme } from "./renderWithTheme";

jest.mock("../ui/motion/useMotionPreferences", () => {
  const actual = jest.requireActual("../ui/motion/useMotionPreferences");
  return {
    ...actual,
    useMotionPreferences: () => ({
      reduceMotionEnabled: true,
      allowsMotion: false,
      durations: {
        instant: 0,
        quick: 0,
        standard: 0,
        emphasis: 0,
        transition: 0,
      },
      distances: {
        pressLift: 0,
        entrance: 0,
        emphasis: 0,
      },
      scales: {
        press: 1,
        emphasis: 1,
      },
      navigation: {
        animation: "none",
        animationDuration: 0,
      },
    }),
  };
});

jest.mock("expo-linear-gradient", () => {
  const React = require("react");
  const { View } = require("react-native");

  return {
    LinearGradient: ({ children, ...props }: any) => <View {...props}>{children}</View>,
  };
});

jest.mock("../features/curriculum/progression/progressionLedger", () => {
  const actual = jest.requireActual("../features/curriculum/progression/progressionLedger");
  return {
    ...actual,
    persistLessonProgress: jest.fn(async () => ({
      attempts: 9,
      bestAccuracy: 1,
      passed: true,
      completedAt: "2026-03-06T04:10:00.000Z",
    })),
  };
});

jest.mock("../features/lesson/storage/lessonDraftStorage", () => {
  const actual = jest.requireActual("../features/lesson/storage/lessonDraftStorage");
  return {
    ...actual,
    readPersistedLessonDraft: jest.fn(),
    persistLessonDraft: jest.fn(async (input: any) => ({
      ...input,
      version: actual.LESSON_DRAFT_SCHEMA_VERSION,
      capturedAt: "2026-03-06T04:10:00.000Z",
    })),
    clearPersistedLessonDraft: jest.fn(async () => undefined),
  };
});

jest.mock("../features/sync/orchestration/syncOrchestrator", () => ({
  triggerAuthenticatedSync: jest.fn(async () => ({
    status: "synced",
    revision: "mock-sync-rev-1",
    attempts: 1,
    didPull: true,
    didPush: true,
    conflictRetries: 0,
  })),
  triggerPersistedSessionSync: jest.fn(async () => ({
    status: "skipped",
    reason: "missing-auth-session",
  })),
}));

jest.mock("../ui/feedback/haptics", () => ({
  triggerSemanticHaptic: jest.fn(async () => true),
}));

const mockedPersistLessonProgress = persistLessonProgress as jest.MockedFunction<typeof persistLessonProgress>;
const mockedReadPersistedLessonDraft = readPersistedLessonDraft as jest.MockedFunction<
  typeof readPersistedLessonDraft
>;
const mockedPersistLessonDraft = persistLessonDraft as jest.MockedFunction<typeof persistLessonDraft>;
const mockedClearPersistedLessonDraft = clearPersistedLessonDraft as jest.MockedFunction<
  typeof clearPersistedLessonDraft
>;
const mockedTriggerSemanticHaptic = triggerSemanticHaptic as jest.MockedFunction<
  typeof triggerSemanticHaptic
>;

const createProps = (lessonId = "lesson-greetings-hello") => {
  return {
    navigation: {
      navigate: jest.fn(),
    },
    route: {
      key: "LessonSession-test-key",
      name: "LessonSession",
      params: { lessonId },
    },
  } as any;
};

describe("LESS-01 lesson runtime flow", () => {
  beforeAll(async () => {
    await initializeI18n();
    await i18n.changeLanguage("mn");
  });

  beforeEach(() => {
    mockedPersistLessonProgress.mockClear();
    mockedReadPersistedLessonDraft.mockReset();
    mockedPersistLessonDraft.mockReset();
    mockedClearPersistedLessonDraft.mockReset();
    mockedReadPersistedLessonDraft.mockResolvedValue(null);
    mockedPersistLessonDraft.mockImplementation(async (input: any) => ({
      ...input,
      version: LESSON_DRAFT_SCHEMA_VERSION,
      capturedAt: "2026-03-06T04:10:00.000Z",
    }));
    mockedClearPersistedLessonDraft.mockResolvedValue(undefined);
    mockedTriggerSemanticHaptic.mockClear();
  });

  it("enforces 8-12 interactions and guided easy->hard sequence", () => {
    const payload = buildSeedLessonPayload({
      lessonId: "flow-contract-lesson",
      titleKey: "curriculum.lessons.greetingsHello.title",
      objectiveKey: "curriculum.objectives.greetingsHello",
    });
    const ranks = payload.exercises.map((exercise) => EXERCISE_DIFFICULTY_RANK[exercise.difficulty]);

    expect(payload.exercises.length).toBeGreaterThanOrEqual(8);
    expect(payload.exercises.length).toBeLessThanOrEqual(12);
    for (let index = 1; index < ranks.length; index += 1) {
      expect(ranks[index]).toBeGreaterThanOrEqual(ranks[index - 1] ?? 0);
    }
  });

  it("runs all exercise types through submit, retry, continue, and completion persistence lifecycle", async () => {
    const props = createProps();
    let tree: renderer.ReactTestRenderer;

    await act(async () => {
      tree = renderWithTheme(<LessonSessionScreen {...props} />);
    });
    await act(async () => undefined);

    expect(tree!.root.findByProps({ testID: "lesson-progress-track" })).toBeDefined();
    expect(tree!.root.findByProps({ testID: "lesson-progress-fill" })).toBeDefined();

    const expectedTypes = [
      "grammar_tip",
      "multiple_choice",
      "tap_order",
      "short_text",
      "multiple_choice",
      "listen_select",
      "listen_type",
      "speak_repeat",
      "tap_order",
      "guided_writing",
      "conversation_reply",
      "listen_select",
    ];

    expectedTypes.forEach((expectedType, stepIndex) => {
      const typeNode = tree!.root.findByProps({ testID: "lesson-current-type" });
      expect(typeNode.props.children).toBe(expectedType);

      if (expectedType === "grammar_tip" || expectedType === "multiple_choice" || expectedType === "listen_select") {
        const choiceButtons = tree!.root.findAll((node: renderer.ReactTestInstance) => {
          return (
            typeof node.props.testID === "string" &&
            node.props.testID.startsWith("exercise-choice-") &&
            typeof node.props.onPress === "function"
          );
        });

        act(() => {
          choiceButtons[0]?.props.onPress();
        });
      }

      if (expectedType === "tap_order") {
        const tokenButtons = tree!.root.findAll((node: renderer.ReactTestInstance) => {
          return (
            typeof node.props.testID === "string" &&
            node.props.testID.startsWith("exercise-token-") &&
            typeof node.props.onPress === "function"
          );
        });

        act(() => {
          tokenButtons.forEach((tokenButton) => tokenButton.props.onPress());
        });
      }

      if (expectedType === "short_text") {
        const input = tree!.root.findByProps({ testID: "exercise-short-text-input" });

        act(() => {
          input.props.onChangeText("hello");
        });
      }

      if (expectedType === "listen_type") {
        const input = tree!.root.findByProps({ testID: "exercise-listen-type-input" });

        act(() => {
          input.props.onChangeText("hello");
        });
      }

      if (expectedType === "guided_writing") {
        const input = tree!.root.findByProps({ testID: "exercise-guided-writing-input" });

        act(() => {
          input.props.onChangeText("I need water.");
        });
      }

      if (expectedType === "conversation_reply") {
        const input = tree!.root.findByProps({ testID: "exercise-conversation-reply-input" });

        act(() => {
          input.props.onChangeText("I need help.");
        });
      }

      if (expectedType === "speak_repeat") {
        const continueWithoutMic = tree!.root
          .findAllByProps({ testID: "exercise-speak-continue-without-mic" })
          .find((node: renderer.ReactTestInstance) => typeof node.props.onPress === "function");

        act(() => {
          continueWithoutMic?.props.onPress();
        });
      } else {
        const submitButton = tree!.root
          .findAllByProps({ testID: "exercise-submit" })
          .find((node: renderer.ReactTestInstance) => typeof node.props.onPress === "function");

        act(() => {
          submitButton?.props.onPress();
        });
      }

      const feedbackCard = tree!.root.findAllByProps({ testID: "lesson-feedback-card" });
      expect(feedbackCard.length).toBeGreaterThan(0);

      if (expectedType === "listen_select") {
        const transcriptNodes = tree!.root.findAllByProps({ testID: "exercise-listen-transcript" });
        expect(transcriptNodes.length).toBeGreaterThan(0);
      }

      if (expectedType === "speak_repeat") {
        const retryButtons = tree!.root.findAllByProps({ testID: "lesson-feedback-retry" });
        expect(retryButtons.length).toBeGreaterThan(0);

        act(() => {
          retryButtons[0]?.props.onPress();
        });
        const continueWithoutMicAfterRetry = tree!.root
          .findAllByProps({ testID: "exercise-speak-continue-without-mic" })
          .find((node: renderer.ReactTestInstance) => typeof node.props.onPress === "function");

        act(() => {
          continueWithoutMicAfterRetry?.props.onPress();
        });
      }

      const continueButton = tree!.root.findByProps({ testID: "lesson-feedback-continue" });

      act(() => {
        continueButton.props.onPress();
      });
    });

    const completeCard = tree!.root.findAllByProps({ testID: "lesson-session-complete" });
    expect(completeCard.length).toBeGreaterThan(0);
    await act(async () => undefined);
    expect(tree!.root.findByProps({ testID: "lesson-session-complete-badge" })).toBeDefined();
    expect(tree!.root.findByProps({ testID: "lesson-session-complete-stats" })).toBeDefined();
    expect(tree!.root.findByProps({ testID: "lesson-session-complete-progress-track" })).toBeDefined();
    expect(tree!.root.findByProps({ testID: "lesson-session-complete-progress-fill" })).toBeDefined();
    expect(tree!.root.findByProps({ testID: "lesson-session-complete-next-action" })).toBeDefined();

    expect(mockedReadPersistedLessonDraft).toHaveBeenCalledWith("lesson-greetings-hello");
    expect(mockedPersistLessonDraft).toHaveBeenCalled();
    expect(mockedClearPersistedLessonDraft).toHaveBeenCalledWith("lesson-greetings-hello");
    expect(mockedPersistLessonProgress).toHaveBeenCalledTimes(1);
    const selectionCalls = mockedTriggerSemanticHaptic.mock.calls.filter(([event]) => event === "selection");
    expect(selectionCalls.length).toBeGreaterThanOrEqual(expectedTypes.length);
    expect(mockedTriggerSemanticHaptic).toHaveBeenCalledWith("lesson-complete");

    act(() => {
      tree!.unmount();
    });
  });

  it("starts an English to Mongolian lesson with script-aware prompts", async () => {
    const props = createProps("lesson-mn-greetings-hello");
    let tree: renderer.ReactTestRenderer;

    await act(async () => {
      tree = renderWithTheme(<LessonSessionScreen {...props} />);
    });
    await act(async () => undefined);

    expect(tree!.root.findByProps({ testID: "lesson-current-type" }).props.children).toBe(
      "multiple_choice"
    );
    expect(tree!.root.findAllByProps({ testID: "exercise-prompt-script" }).length).toBeGreaterThan(0);
    expect(
      tree!.root.findAllByProps({ testID: "exercise-choice-choice-sain-uu-script" }).length
    ).toBeGreaterThan(0);

    act(() => {
      tree!.unmount();
    });
  });
});
