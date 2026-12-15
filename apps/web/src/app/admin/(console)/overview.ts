import { cache } from 'react';
import { currentActor } from '@/server/actor';
import { getContainer } from '@/server/container';

/** One overview read per request: the sidebar counts and the overview page share it. */
export const loadOverview = cache(async () =>
  getContainer().services.adminOverview.overview(await currentActor()),
);

/** Queue counts for the sidebar; null when this person may not see the overview or it needs step-up. */
export async function queueCounts() {
  try {
    const o = await loadOverview();
    return {
      admissions: o.stats.inReview,
      verifications: o.attention.orgVerifications,
      moderation: o.attention.reports,
      privacy: o.attention.privacyRequests,
      jobs: o.attention.failedJobs,
    } as Record<string, number>;
  } catch {
    return null;
  }
}
