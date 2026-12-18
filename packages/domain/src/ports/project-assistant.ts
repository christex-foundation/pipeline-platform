/** What the assistant may cite. Every ref in an answer must be one of these ids, or it is dropped. */
export type AssistantContext = {
  projectName: string;
  readiness: number | null;
  rules: { ruleId: string; indicator: string; status: string; findings: string | null; gaps: string[] }[];
  tasks: { id: string; title: string; state: string; ruleIds: string[] }[];
  /** The company's current roadmap stage, how it plans to grow, and where it is. */
  stage: string | null;
  path: string | null;
  country: string | null;
  milestones: { id: string; title: string; state: string; stage: string; current: boolean }[];
  /** Published, reviewed legal entries that apply to this company. The only source for legal and tax answers. */
  legal: { key: string; title: string; why: string; doneWhen: string; sourceUrl: string | null }[];
};

export type AssistantAnswer = {
  facts: { text: string; refs: string[] }[];
  recommendations: string[];
  proposedTasks: { title: string; description: string; ruleId?: string }[];
};

/** Implemented by the Project Assistant agent. Advisory only: it never changes results or tasks by itself. */
export interface ProjectAssistant {
  answer(
    input: {
      projectId: string;
      question: string;
      history: { role: 'USER' | 'ASSISTANT'; text: string }[];
      context: AssistantContext;
    },
    ctx: { correlationId?: string },
  ): Promise<AssistantAnswer>;
}
