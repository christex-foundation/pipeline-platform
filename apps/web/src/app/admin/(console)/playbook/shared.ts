import { getMessages } from 'next-intl/server';
import { messageReader } from '@/lib/messages';

/** The editor's messages with the stage, area, sector and path labels founders see, for server and client. */
export async function playbookMessages() {
  const m = (await getMessages()) as unknown as Record<string, Record<string, unknown>>;
  const messages = {
    ...m.AdminPlaybook,
    stages: m.Company!.stages,
    sectors: m.Company!.sectors,
    paths: m.Company!.paths,
    areas: m.RoadmapPlan!.areas,
    completions: m.RoadmapPlan!.completions,
  };
  return { messages, t: messageReader(messages) };
}

export const STATUS_TONE = { DRAFT: 'amber', PUBLISHED: 'signal', RETIRED: 'neutral' } as const;
