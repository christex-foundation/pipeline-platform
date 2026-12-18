/** What the Business Agent is told about a company. Founder-written text is marked untrusted in the prompt. */
export type BusinessContext = {
  projectId: string;
  company: {
    name: string;
    summary: string;
    problem: string;
    stage: string;
    country: string | null;
    sector: string | null;
    registration: string | null;
    /** How the founder plans to grow: INVESTORS, GRANTS or SALES. Advice follows it. */
    path: string | null;
  };
  /** Published playbook entries already proposed for this stage, for the agent to fit to the company. */
  entries: { key: string; title: string; why: string; doneWhen: string; area: string; tasks: string[] }[];
  /** Every milestone the project has or had, so nothing is suggested twice. */
  existing: { title: string; state: string }[];
};

export type BusinessAdvice = {
  /** One per playbook entry it has something to add to. */
  fits: { entryKey: string; reason: string; tasks: string[] }[];
  /** The agent's own ideas: not from the playbook, and shown that way. */
  ideas: { title: string; why: string; area: string; tasks: string[] }[];
};

/** Implemented by the Business Agent (#190). It only proposes: a founder accepts, edits or dismisses. */
export interface BusinessAdvisor {
  advise(input: BusinessContext, ctx: { correlationId?: string }): Promise<BusinessAdvice>;
}
