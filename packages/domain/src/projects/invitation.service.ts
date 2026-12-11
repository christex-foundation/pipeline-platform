import type { UnitOfWork } from '@pipeline/db';
import type { OrganizationService } from '../orgs/organization.service';
import type { Clock } from '../ports/clock';
import type { Tokens } from '../ports/security';
import type { Actor } from '../shared/actor';
import { NotFoundError } from '../shared/errors';
import type { RequestMeta } from '../shared/request-meta';
import type { ProjectService } from './project.service';

/** One accept endpoint for both kinds of invitation. */
export function createInvitationService(d: {
  uow: UnitOfWork;
  clock: Clock;
  tokens: Tokens;
  organizations: OrganizationService;
  projects: ProjectService;
}) {
  return {
    /** What the invitee sees before signing in. The token is the secret: whoever holds it got the email. */
    async preview(token: string) {
      const inv = await d.uow.read.invitations.findByTokenHash(d.tokens.hash(token));
      if (!inv || inv.revokedAt || inv.acceptedAt || inv.expiresAt <= d.clock.now()) return null;
      const target = await (inv.targetType === 'PROJECT'
        ? d.uow.read.projects.findById(inv.targetId)
        : d.uow.read.organizations.findById(inv.targetId));
      if (!target) return null;
      const inviter = await d.uow.read.users.findMe(inv.invitedById);
      return {
        kind: inv.targetType === 'PROJECT' ? ('project' as const) : ('organization' as const),
        name: target.name,
        email: inv.email,
        role: inv.role,
        // A name only: the inviter's email address is never shown to the invitee.
        invitedBy: inviter?.profile?.displayName ?? inviter?.name ?? null,
        hasAccount: !!(await d.uow.read.users.findByEmail(inv.email)),
      };
    },

    async accept(actor: Actor, token: string, meta?: RequestMeta) {
      const inv = await d.uow.read.invitations.findByTokenHash(d.tokens.hash(token));
      if (!inv) throw new NotFoundError('invitation.not_found');
      return inv.targetType === 'PROJECT'
        ? { kind: 'project' as const, ...(await d.projects.acceptInvitation(actor, token, meta)) }
        : { kind: 'organization' as const, ...(await d.organizations.acceptInvitation(actor, token, meta)) };
    },
  };
}
export type InvitationService = ReturnType<typeof createInvitationService>;
