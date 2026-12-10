import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { currentActor } from '@/server/actor';
import { getContainer } from '@/server/container';
import { buttonVariants } from '@/components/ui/button';
import { GitHubSetup } from './setup';
import { PRIVATE } from '@/lib/seo';

export const metadata = PRIVATE;

export const dynamic = 'force-dynamic';

/** GitHub redirects here after installing the App (Setup URL). */
export default async function SetupPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const actor = await currentActor();
  if (actor.kind !== 'user')
    redirect(
      `/signin?callbackUrl=${encodeURIComponent(`/github/setup?${new URLSearchParams(sp as Record<string, string>)}`)}`,
    );
  const t = await getTranslations('GitHubSetup');
  // An expired or foreign state only loses the note on the project; the message below still holds.
  const requested =
    sp.setup_action === 'request' && sp.state
      ? await getContainer()
          .services.github.recordInstallRequest(actor, sp.state)
          .catch(() => null)
      : null;
  return (
    <main className="mx-auto max-w-xl space-y-4 px-6 py-10">
      <h1 className="text-2xl font-semibold">{t('title')}</h1>
      {sp.installation_id && sp.code && sp.state ? (
        <GitHubSetup installationId={sp.installation_id} code={sp.code} state={sp.state} />
      ) : sp.setup_action === 'request' ? (
        // Not an owner of that GitHub organization: GitHub sent the owners a request instead of installing.
        <>
          <p role="status" className="text-sm">
            {t('requested')}
          </p>
          <Link
            href={requested ? `/workspace/projects/${requested.projectId}` : '/workspace'}
            className={buttonVariants({ variant: 'outline' })}
          >
            {t(requested ? 'backToProject' : 'backToWorkspace')}
          </Link>
        </>
      ) : (
        <p role="alert" className="text-sm">
          {t('missing')}
        </p>
      )}
    </main>
  );
}
