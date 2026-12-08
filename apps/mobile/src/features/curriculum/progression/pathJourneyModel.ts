import {
  BASIC_CONVERSATION_STAGE_ID,
  LEARNING_STAGE_DEFINITIONS,
  type LearningStageDefinition,
  type ProficiencyStageId,
} from "../config/learningProgression";
import { CurriculumCourse } from "../types/curriculum";
import type { CurriculumSectionId } from "../types/curriculum";
import type { LearningDirectionId } from "../types/learningDirection";
import { getOrderedLessons } from "../selectors/curriculumSelectors";
import { ProgressionLedger } from "./progressionLedger";
import { resolvePlacementPathWindow } from "./placementUnlocks";
import { buildUnlockableCoursePath, type UnlockableLessonNode } from "./unlockSelectors";

export type JourneyNodeKind = "lesson" | "review" | "checkpoint" | "personalized_practice";
export type JourneyNodeState = "locked" | "available" | "current" | "completed";
export type JourneyStageState = "completed" | "current" | "upcoming";

export type JourneyNode = UnlockableLessonNode & {
  kind: JourneyNodeKind;
  stageId: ProficiencyStageId;
  state: JourneyNodeState;
  isCurrent: boolean;
  isPlacementEntry: boolean;
  isNextMilestone: boolean;
  sequenceIndex: number;
};

export type JourneyStageSection = LearningStageDefinition & {
  nodeCount: number;
  completedNodeCount: number;
  currentNodeId: string | null;
  isPlacementStage: boolean;
  isMilestoneStage: boolean;
  state: JourneyStageState;
  units: Array<{
    id: string;
    order: number;
    titleKey: string;
    lessons: JourneyNode[];
  }>;
};

export type JourneyMilestonePreview = LearningStageDefinition & {
  state: "next" | "future";
};

export type PathJourneyModel = {
  currentNodeId: string | null;
  currentStageId: ProficiencyStageId | null;
  learningDirectionId: LearningDirectionId;
  nextMilestoneStageId: ProficiencyStageId | null;
  placementStageId: ProficiencyStageId | null;
  sections: JourneyStageSection[];
  futureMilestones: JourneyMilestonePreview[];
};

const JOURNEY_STAGE_SEQUENCE: readonly ProficiencyStageId[] = [
  "survival_basics",
  "basic_conversation",
  "functional_independence",
  "confident_interaction",
  "advanced_fluency",
];

const getStageForUnitOrder = (
  unitOrder: number,
  totalUnits: number
): ProficiencyStageId => {
  const availableStages = JOURNEY_STAGE_SEQUENCE.slice(
    0,
    Math.max(1, Math.min(totalUnits, JOURNEY_STAGE_SEQUENCE.length))
  );

  return availableStages[Math.min(unitOrder - 1, availableStages.length - 1)] ?? JOURNEY_STAGE_SEQUENCE[0];
};

const SECTION_TO_STAGE: Record<CurriculumSectionId, ProficiencyStageId> = {
  a0_foundations: "survival_basics",
  a1_survival: "basic_conversation",
  a2_independence: "functional_independence",
  b1_functional: "confident_interaction",
  b2_practical_fluency: "advanced_fluency",
};

const getNodeKind = (lesson: UnlockableLessonNode): JourneyNodeKind => {
  if (lesson.nodeType === "personalized_practice") {
    return "personalized_practice";
  }

  if (lesson.isCheckpoint) {
    return "checkpoint";
  }

  if (lesson.isReview) {
    return "review";
  }

  return "lesson";
};

const findCurrentLessonId = (
  course: CurriculumCourse,
  ledger: ProgressionLedger,
  placementStage: ProficiencyStageId | null | undefined
): string | null => {
  const placementWindow = resolvePlacementPathWindow(course, placementStage);

  if (placementWindow) {
    const unlockedLessonIds = new Set(placementWindow.unlockedLessonIds);
    const unlockedLessons = getOrderedLessons(course).filter((lesson) => unlockedLessonIds.has(lesson.id));
    const prioritizedLessons = unlockedLessons.filter(
      (lesson) => lesson.pathOrder >= (course.lessons.find((candidate) => candidate.id === placementWindow.entryLessonId)?.pathOrder ?? 0)
    );

    const placementCurrent =
      prioritizedLessons.find((lesson) => !ledger[lesson.id]?.passed) ??
      unlockedLessons.find((lesson) => !ledger[lesson.id]?.passed);

    if (placementCurrent) {
      return placementCurrent.id;
    }
  }

  return (
    getOrderedLessons(course).find((lesson) => !ledger[lesson.id]?.passed)?.id ?? null
  );
};

const toJourneyNodeState = (
  lesson: UnlockableLessonNode,
  currentLessonId: string | null
): JourneyNodeState => {
  if (lesson.passed) {
    return "completed";
  }

  if (lesson.id === currentLessonId) {
    return "current";
  }

  if (lesson.isLocked) {
    return "locked";
  }

  return "available";
};

const resolveStageState = (
  stageId: ProficiencyStageId,
  currentStageId: ProficiencyStageId | null,
  nodes: JourneyNode[]
): JourneyStageState => {
  if (nodes.length > 0 && nodes.every((node) => node.state === "completed")) {
    return "completed";
  }

  if (stageId === currentStageId || nodes.some((node) => node.state === "current")) {
    return "current";
  }

  return "upcoming";
};

export const buildPathJourneyModel = ({
  course,
  learningDirectionId = "mn_to_en",
  ledger = {},
  placementStage = null,
}: {
  course: CurriculumCourse;
  learningDirectionId?: LearningDirectionId;
  ledger?: ProgressionLedger;
  placementStage?: ProficiencyStageId | null;
}): PathJourneyModel => {
  const placementWindow = resolvePlacementPathWindow(course, placementStage);
  const currentLessonId = findCurrentLessonId(course, ledger, placementStage);
  const unlockableUnits = buildUnlockableCoursePath(course, ledger, placementStage, learningDirectionId);
  const totalUnits = Math.max(unlockableUnits.length, 1);
  const sectionMap = new Map<ProficiencyStageId, JourneyStageSection>();

  unlockableUnits.forEach((unit) => {
    const stageId = unit.sectionId ? SECTION_TO_STAGE[unit.sectionId] : getStageForUnitOrder(unit.order, totalUnits);
    const stageDefinition =
      LEARNING_STAGE_DEFINITIONS.find((stage) => stage.id === stageId) ??
      LEARNING_STAGE_DEFINITIONS[0];

    if (!sectionMap.has(stageId)) {
      sectionMap.set(stageId, {
        ...stageDefinition,
        nodeCount: 0,
        completedNodeCount: 0,
        currentNodeId: null,
        isPlacementStage: placementStage === stageId,
        isMilestoneStage: stageId === BASIC_CONVERSATION_STAGE_ID,
        state: "upcoming",
        units: [],
      });
    }

    const section = sectionMap.get(stageId)!;
    const unitNodes = unit.lessons.map((lesson, index) => {
      const node: JourneyNode = {
        ...lesson,
        kind: getNodeKind(lesson),
        stageId,
        state: toJourneyNodeState(lesson, currentLessonId),
        isCurrent: lesson.id === currentLessonId,
        isPlacementEntry: placementWindow?.entryLessonId === lesson.id,
        isNextMilestone: stageId === BASIC_CONVERSATION_STAGE_ID,
        sequenceIndex: index,
      };

      section.nodeCount += 1;
      if (node.state === "completed") {
        section.completedNodeCount += 1;
      }
      if (node.isCurrent && !section.currentNodeId) {
        section.currentNodeId = node.id;
      }

      return node;
    });

    section.units.push({
      id: unit.id,
      order: unit.order,
      titleKey: unit.titleKey,
      lessons: unitNodes,
    });
  });

  const sections = Array.from(sectionMap.values());
  const currentStageId =
    sections.find((section) => section.currentNodeId === currentLessonId)?.id ??
    sections.find((section) => section.units.flatMap((unit) => unit.lessons).some((node) => node.state === "current"))
      ?.id ??
    null;

  const normalizedSections = sections.map((section) => ({
    ...section,
    state: resolveStageState(section.id, currentStageId, section.units.flatMap((unit) => unit.lessons)),
  }));

  const occupiedStageIds = new Set(normalizedSections.map((section) => section.id));
  const nextMilestoneStageId =
    LEARNING_STAGE_DEFINITIONS.find((stage) => !occupiedStageIds.has(stage.id) && stage.id !== "orientation")?.id ??
    null;

  const futureMilestones: JourneyMilestonePreview[] = LEARNING_STAGE_DEFINITIONS.filter(
    (stage) => stage.id !== "orientation" && !occupiedStageIds.has(stage.id)
  ).map((stage, index) => ({
    ...stage,
    state: index === 0 ? "next" : "future",
  }));

  return {
    currentNodeId: currentLessonId,
    currentStageId,
    learningDirectionId,
    nextMilestoneStageId,
    placementStageId: placementStage ?? null,
    sections: normalizedSections,
    futureMilestones,
  };
};
