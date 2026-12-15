import { DomainError } from '@pipeline/domain';
import { BadgeCheck } from 'lucide-react';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { buttonVariants } from '@/components/ui/button';
import { requireUser } from '@/server/actor';
import { getContainer } from '@/server/container';
import { OrgManager } from './manager';
import { Verification } from './verification';
import { FundingList } from '@/components/funding-list';

export default async function OrgPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const actor = await requireUser(`/workspace/orgs/${id}`);
  const s = getContainer().services.organizations;
  const t = await getTranslations('Orgs');
  let org, members;
  try {
    [org, members] = await Promise.all([s.get(actor, id), s.listMembers(actor, id)]);
  } catch (e) {
    if (e instanceof DomainError && e.code === 'organization.not_found') notFound();
    throw e;
  }
  const myRole = members.find((m) => actor.kind === 'user' && m.userId === actor.userId)?.role ?? null;
  const manage = myRole === 'OWNER' || myRole === 'ADMIN';
  const invitations = manage ? await s.listInvitations(actor, id) : [];
  const verifications = manage ? await getContainer().services.orgVerification.status(actor, id) : [];
  const verified = org.verificationStatus === 'VERIFIED';
  const props = {
    org: {
      id: org.id,
      name: org.name,
      website: org.website,
      description: org.description,
      revision: (org as { revision?: number }).revision ?? 0,
    },
    members,
    invitations: invitations.map((i) => ({ id: i.id, email: i.email, role: i.role })),
    myRole,
    myUserId: actor.kind === 'user' ? actor.userId : '',
  };
  const verification = manage && (
    <Verification orgId={id} website={org.website} history={JSON.parse(JSON.stringify(verifications))} />
  );
  return (
    <main className="max-w-4xl space-y-12">
      <header className="space-y-3">
        <h1 className="text-2xl font-semibold sm:text-3xl">{org.name}</h1>
        <ul className="flex flex-wrap gap-2 text-sm">
          <li className="rounded-control border border-border px-2 py-0.5 text-ink-2">
            {t(`types.${org.type}`)}
          </li>
          <li
            className={`inline-flex items-center gap-1.5 rounded-control border px-2 py-0.5 ${verified ? 'border-field text-foreground' : 'border-border text-muted-foreground'}`}
          >
            {verified && <BadgeCheck aria-hidden className="size-4 text-signal-text" />}
            {t(`verification.${org.verificationStatus}`)}
          </li>
        </ul>
        {org.description && <p className="max-w-[65ch] pt-1 text-ink-2">{org.description}</p>}
      </header>

      {manage && !verified && (
        <div className="flex flex-wrap items-center justify-between gap-4 border-l-2 border-signal py-1 pl-4">
          <p className="max-w-[56ch]">
            {t(org.verificationStatus === 'PENDING' ? 'pendingNext' : 'verifyNext')}
          </p>
          {org.verificationStatus !== 'PENDING' && (
            <a href="#verify-h" className={buttonVariants()}>
              {t('verifyCta')}
            </a>
          )}
        </div>
      )}
      {!verified && verification}

      {org.type === 'FUNDER' && (
        <FundingList rows={await getContainer().services.funding.listForOrg(actor, id)} />
      )}
      <OrgManager part="members" {...props} />
      {manage && (
        <div className="border-t border-border pt-10">
          <OrgManager part="settings" {...props} />
        </div>
      )}
      {verified && verification}
    </main>
  );
}
