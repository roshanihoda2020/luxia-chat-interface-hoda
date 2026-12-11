import type { SetupFacts, SetupProgress, SetupStepId } from "./onboardingStore";

export type SetupStepState = "done" | "todo" | "locked" | "skipped" | "not-applicable";

export interface SetupStep {
  id: SetupStepId;
  title: string;
  description: string;
  optional: boolean;
  minutes: number;
  state: SetupStepState;
  /** Why the step is locked or not applicable. */
  reason?: string;
  /** A required step the user chose to do later (still todo, never credited). */
  deferred?: boolean;
}

/**
 * Four adaptive stages. Profile details are not part of onboarding: accounts are provisioned by the
 * organization, and Settings stays in the account menu. A stage is done only from real data or a real
 * action. Stages the user's permissions make impossible are "not applicable" and do not count.
 */
export function buildSetupSteps(facts: SetupFacts, progress: SetupProgress): SetupStep[] {
  const skipped = (id: SetupStepId) => progress.skipped.includes(id);
  const knowledgePossible = facts.canAddKnowledge || (!facts.hasProject && facts.canCreateProject);
  return [
    {
      id: "orientation",
      title: "Explore Luxia",
      description: "A one-minute tour of the essentials.",
      optional: true,
      minutes: 1,
      state: progress.orientationDone ? "done" : skipped("orientation") ? "skipped" : "todo",
    },
    {
      id: "project",
      // One name for the whole journey: invited users who cannot create Projects open one instead.
      title: facts.canCreateProject ? "Create a Project" : "Open a Project",
      description: "A Project holds the documents, data and chats for one topic, client or team.",
      optional: false,
      minutes: 1,
      state: facts.hasProject ? "done" : facts.canCreateProject ? "todo" : "not-applicable",
      reason: facts.hasProject || facts.canCreateProject ? undefined : "Waiting for an invitation to a Project",
    },
    {
      id: "knowledge",
      title: "Add knowledge",
      description: "Upload documents or connect data for your team to ask about.",
      optional: false,
      minutes: 3,
      state: facts.usableKnowledge ? "done" : knowledgePossible ? "todo" : "not-applicable",
      reason: facts.usableKnowledge || knowledgePossible ? undefined : "A Project Owner or Manager adds knowledge",
      deferred: !facts.usableKnowledge && (progress.deferred ?? []).includes("knowledge"),
    },
    {
      id: "question",
      title: "Ask your first question",
      description: "Start a chat and ask about your knowledge.",
      optional: false,
      minutes: 1,
      state: facts.askedQuestion ? "done" : facts.usableKnowledge ? "todo" : knowledgePossible ? "locked" : "not-applicable",
      reason: facts.askedQuestion || facts.usableKnowledge ? undefined : "Available once your Project has knowledge",
    },
  ];
}

/**
 * Completed setup: steps finished by real work out of every step that applies to this user (the same
 * total the guide's "Step N of M" uses). Skipped steps count in the total but are never done.
 */
export function setupScore(steps: SetupStep[]): { done: number; total: number; percent: number } {
  const counted = steps.filter((step) => step.state !== "not-applicable");
  const done = counted.filter((step) => step.state === "done").length;
  const total = counted.length;
  return { done, total, percent: total === 0 ? 100 : Math.round((done / total) * 100) };
}

/**
 * The essential journey (Project, knowledge, first question) that applies to this user. Optional
 * steps never block completion; skipped ones are never counted as done.
 */
export function essentialScore(steps: SetupStep[]): { done: number; total: number; complete: boolean } {
  const essential = steps.filter((step) => !step.optional && step.state !== "not-applicable");
  const done = essential.filter((step) => step.state === "done").length;
  return { done, total: essential.length, complete: done === essential.length };
}

export function nextSetupStep(steps: SetupStep[], options?: { requiredFirstAfterProgress?: boolean }): SetupStep | null {
  // Refined R: once real work has started, an optional step (the tour) is never shown as the step to
  // do now while a required one is still open.
  if (options?.requiredFirstAfterProgress && steps.some((step) => !step.optional && step.state === "done")) {
    const required = steps.find((step) => !step.optional && step.state === "todo");
    if (required) return required;
  }
  return steps.find((step) => step.state === "todo") ?? null;
}

/** Experienced users (Project, knowledge and a question already in place) never see the guide unless they open it. */
export function isExperienced(facts: SetupFacts): boolean {
  return facts.hasProject && facts.usableKnowledge && facts.askedQuestion;
}
