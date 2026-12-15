import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { currentActor } from '@/server/actor';
import { getContainer } from '@/server/container';
import { buttonVariants } from '@/components/ui/button';
import { GitHubSetup } from './setup';
import { PRIVATE } from '@/lib/seo';
import { Notice, noticeBody } from '../../notice';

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
  if (sp.installation_id && sp.code && sp.state)
    return (
      <Notice mood="thinking" title={t('title')} wide>
        <div className="mt-6">
          <GitHubSetup installationId={sp.installation_id} code={sp.code} state={sp.state} />
        </div>
      </Notice>
    );
  // Not an owner of that GitHub organization: GitHub sent the owners a request instead of installing.
  if (sp.setup_action === 'request')
    return (
      <Notice title={t('title')}>
        <p role="status" className={noticeBody}>
          {t('requested')}
        </p>
        <Link
          href={requested ? `/workspace/projects/${requested.projectId}` : '/workspace'}
          className={`${buttonVariants({ variant: 'outline', size: 'lg' })} mt-7 h-11 w-full`}
        >
          {t(requested ? 'backToProject' : 'backToWorkspace')}
        </Link>
      </Notice>
    );
  return (
    <Notice mood="concerned" title={t('title')}>
      <p role="alert" className={noticeBody}>
        {t('missing')}
      </p>
      <Link href="/workspace" className={`${buttonVariants({ size: 'lg' })} mt-7 h-11 w-full`}>
        {t('backToWorkspace')}
      </Link>
    </Notice>
  );
}
