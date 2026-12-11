/**
 * Where a member opens a project. Collaborators cannot open the project workspace (PRD §4), so they get the public
 * page once there is one, and nothing to click before that.
 */
export const projectHref = (p: {
  id: string;
  slug: string;
  state: string;
  visibility: string;
  members: { role: string }[];
}) =>
  p.members[0]?.role !== 'COLLABORATOR'
    ? `/workspace/projects/${p.id}`
    : p.state === 'APPROVED' && p.visibility === 'PUBLIC'
      ? `/projects/${p.slug}`
      : null;
