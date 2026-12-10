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
}

/**
 * Five adaptive steps. A step is done only from real data or a real action. Steps the user's
 * permissions make impossible are "not applicable" and do not count. Skipped optional steps do not
 * count either. Score = done ÷ counted steps.
 */
export function buildSetupSteps(facts: SetupFacts, progress: SetupProgress): SetupStep[] {
  const skipped = (id: SetupStepId) => progress.skipped.includes(id);
  const profileDone = progress.profileSaved || facts.hasJobTitle;
  const knowledgePossible = facts.canAddKnowledge || (!facts.hasProject && facts.canCreateProject);
  return [
    {
      id: "profile",
      title: "Set up your profile",
      description: "Your name and job title help your team recognise you.",
      optional: true,
      minutes: 1,
      state: profileDone ? "done" : skipped("profile") ? "skipped" : "todo",
    },
    {
      id: "orientation",
      title: "Get to know Luxia",
      description: "A short tour of navigation, asking, search and your Home.",
      optional: true,
      minutes: 1,
      state: progress.orientationDone ? "done" : skipped("orientation") ? "skipped" : "todo",
    },
    {
      id: "project",
      title: facts.hasProject ? "Open your Project" : "Create your first Project",
      description: "A Project holds the documents and data Luxia answers from.",
      optional: false,
      minutes: 1,
      state: facts.hasProject ? "done" : facts.canCreateProject ? "todo" : "not-applicable",
      reason: facts.hasProject || facts.canCreateProject ? undefined : "Waiting for an invitation to a Project",
    },
    {
      id: "knowledge",
      title: "Add knowledge your team can ask about",
      description: "Upload documents or connect data as a Constellation.",
      optional: false,
      minutes: 3,
      state: facts.usableKnowledge ? "done" : knowledgePossible ? "todo" : "not-applicable",
      reason: facts.usableKnowledge || knowledgePossible ? undefined : "A Project Owner or Manager adds knowledge",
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

export function setupScore(steps: SetupStep[]): { done: number; total: number; percent: number } {
  const counted = steps.filter((step) => step.state !== "not-applicable" && step.state !== "skipped");
  const done = counted.filter((step) => step.state === "done").length;
  const total = counted.length;
  return { done, total, percent: total === 0 ? 100 : Math.round((done / total) * 100) };
}

export function nextSetupStep(steps: SetupStep[]): SetupStep | null {
  return steps.find((step) => step.state === "todo") ?? null;
}

/** Experienced users (Project, knowledge and a question already in place) never see the guide unless they open it. */
export function isExperienced(facts: SetupFacts): boolean {
  return facts.hasProject && facts.usableKnowledge && facts.askedQuestion;
}
