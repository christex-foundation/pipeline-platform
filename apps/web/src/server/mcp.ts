import 'server-only';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import {
  OpenTasksQuery,
  RoadmapMilestoneCreateBody,
  RoadmapMilestoneUpdateBody,
  SlugParams,
  TaskCreateBody,
  TaskListQuery,
  TaskMergeBody,
  TaskUpdateBody,
} from '@pipeline/contracts';
import { DomainError, type Actor, type RequestMeta } from '@pipeline/domain';
import { z } from 'zod';
import type { Container } from './container';

type Services = Container['services'];
/** null: public, no token needed. Otherwise the token scope the tool needs. */
type Scope = null | 'read' | 'tasks:write';

const projectId = { projectId: z.uuid().describe('Project id, from my_projects') };
const taskId = { taskId: z.uuid().describe('Task id') };

// A date type can't be put in a tool's JSON Schema, so milestone tools take the day as text.
const dueDate = { dueDate: z.iso.date().nullable().optional().describe('Due date, YYYY-MM-DD') };
const withDate = <T extends { dueDate?: string | null }>({ dueDate: d, ...rest }: T) => ({
  ...rest,
  ...(d === undefined ? {} : { dueDate: d === null ? null : new Date(d) }),
});

// Dates become ISO strings; BigInt (TOTP steps, counters) would otherwise throw.
const json = (v: unknown) => JSON.stringify(v, (_k, x) => (typeof x === 'bigint' ? x.toString() : x), 2);

/**
 * The Raydr MCP server (#145) for one request. Each tool calls the same service as the app, so project-role checks
 * are unchanged. A tool is only listed when the caller may use it: public tools for everyone, the rest by token scope.
 */
export function buildMcpServer(actor: Actor, services: Services, meta: RequestMeta) {
  const server = new McpServer({ name: 'raydr', version: '1.0.0' });
  const scopes = actor.kind === 'user' ? (actor.tokenScopes ?? []) : [];

  function tool<S extends z.ZodRawShape>(
    name: string,
    scope: Scope,
    description: string,
    input: S,
    run: (args: z.infer<z.ZodObject<S>>) => Promise<unknown>,
    write = false,
  ) {
    if (scope && !scopes.includes(scope)) return;
    server.registerTool(
      name,
      {
        description,
        inputSchema: input,
        annotations: { readOnlyHint: !write, destructiveHint: false, openWorldHint: false },
      },
      // The SDK's callback type is generic over its own Zod compat layer; the shape above is what it validates.
      (async (args: z.infer<z.ZodObject<S>>) => {
        try {
          return { content: [{ type: 'text' as const, text: json(await run(args)) }] };
        } catch (e) {
          if (!(e instanceof DomainError)) throw e;
          return {
            isError: true,
            content: [{ type: 'text' as const, text: json({ code: e.code, message: e.message }) }],
          };
        }
      }) as never,
    );
  }

  // ---- public ----
  tool(
    'search_open_tasks',
    null,
    'Open tasks on approved public projects. Filter by skill slug, SDG number (1-17), DPG indicator or project slug.',
    OpenTasksQuery.shape,
    async (q) => {
      await services.rateLimits.check('publicSearch', meta.ipHash);
      return services.discovery.list({ ...q, projectSlug: q.project });
    },
  );
  tool(
    'get_project',
    null,
    'A public project page by slug: what it does, its SDGs and its readiness summary.',
    SlugParams.shape,
    ({ slug }) => services.publicDiscovery.getBySlug(slug),
  );
  tool(
    'get_task',
    null,
    'One task: description, skills, state, linked readiness checks and its `revision` (needed by update_task).',
    taskId,
    ({ taskId }) => services.tasks.get(actor, taskId),
  );

  // ---- contributors (read) ----
  tool('my_recommended_tasks', 'read', 'Open tasks that match my skills and interests.', {}, () =>
    services.discovery.recommended(actor),
  );
  tool(
    'my_assignments',
    'read',
    'Tasks I asked for or am working on, and my verified contributions.',
    {},
    async () => {
      const { tasks, assignments, contributions } = await services.contributors.getMine(actor);
      return { assignments, tasks, contributions };
    },
  );

  // ---- owners and maintainers (read) ----
  tool(
    'my_projects',
    'read',
    'Projects I am on, with my role. Use the ids with the other project tools.',
    {},
    () => services.projects.listMine(actor),
  );
  tool(
    'get_readiness',
    'read',
    'DPG readiness for a project I am on: current and previous assessment, failing checks with evidence, answers and repository health.',
    projectId,
    ({ projectId }) => services.assessment.dashboard(actor, projectId),
  );
  tool(
    'get_roadmap',
    'read',
    'The project’s tasks, with the milestone each sits under if any. Filter by state, indicator, priority or skill.',
    { ...projectId, ...TaskListQuery.shape },
    ({ projectId, ...q }) => services.tasks.list(actor, projectId, q),
  );
  tool(
    'get_stages',
    'read',
    'The company’s path: one roadmap per stage (one is CURRENT), each with its milestones, their progress (tasks, a document or a number), due dates and tasks. Private items are included because only project members can call this; don’t share them outside this conversation. Use roadmap ids with create_milestone and milestone ids with update_milestone.',
    projectId,
    ({ projectId }) => services.roadmaps.list(actor, projectId),
  );
  tool(
    'get_application_status',
    'read',
    'Progress on the project’s Digital Public Goods registry application.',
    projectId,
    ({ projectId }) => services.externalApplication.status(actor, projectId),
  );
  tool(
    'pending_requests',
    'read',
    'Contributors asking to work on tasks, active assignees, and open correction requests (maintainers only).',
    projectId,
    ({ projectId }) => services.contributions.teamView(actor, projectId),
  );
  tool('project_activity', 'read', 'The project team’s activity feed.', projectId, ({ projectId }) =>
    services.activity.projectFeed(actor, projectId),
  );

  // ---- owners and maintainers (tasks:write) ----
  tool(
    'create_task',
    'tasks:write',
    'Add a task (starts OPEN). Put it under a milestone with roadmapMilestoneId; link it to readiness checks with ruleIds.',
    { ...projectId, ...TaskCreateBody.shape },
    ({ projectId, ...body }) => services.tasks.create(actor, projectId, body, meta),
    true,
  );
  tool(
    'update_task',
    'tasks:write',
    'Edit a task. Pass the `revision` from get_task; a stale revision is refused.',
    // No `confirmPublic`: making a private task public takes a person in the browser.
    { ...taskId, ...TaskUpdateBody.omit({ confirmPublic: true }).shape },
    ({ taskId, revision, ...fields }) => services.tasks.update(actor, taskId, revision, fields, meta),
    true,
  );
  tool(
    'create_milestone',
    'tasks:write',
    'Add a milestone to a stage’s roadmap (starts PLANNED). Done is measured by tasks, a document link or a number. Put tasks under it with create_task or update_task and `roadmapMilestoneId`.',
    {
      roadmapId: z.uuid().describe('Roadmap id, from get_stages'),
      ...RoadmapMilestoneCreateBody.shape,
      ...dueDate,
    },
    ({ roadmapId, ...body }) => services.roadmaps.addMilestone(actor, roadmapId, withDate(body), meta),
    true,
  );
  tool(
    'update_milestone',
    'tasks:write',
    'Edit a milestone, including its current number or document link. Pass the `revision` from get_stages; a stale one is refused. Editing a verified milestone puts it back to self-reported.',
    // No `isPrivate`: changing who can see a milestone takes a person in the browser, like marking one done,
    // changing stage and asking for verification.
    {
      milestoneId: z.uuid().describe('Milestone id, from get_stages'),
      ...RoadmapMilestoneUpdateBody.omit({ isPrivate: true }).shape,
      ...dueDate,
    },
    ({ milestoneId, revision, ...fields }) =>
      services.roadmaps.updateMilestone(actor, milestoneId, revision, withDate(fields), meta),
    true,
  );
  tool(
    'set_task_state',
    'tasks:write',
    'Accept a proposed task or reopen one (OPEN), defer it (DEFERRED) or reject it (CLOSED). Reviewing contributor work stays in Raydr.',
    { ...taskId, to: z.enum(['OPEN', 'DEFERRED', 'CLOSED']), note: z.string().trim().max(2000).optional() },
    ({ taskId, to, note }) => services.tasks.transition(actor, taskId, to, note, meta),
    true,
  );
  tool(
    'merge_duplicate_task',
    'tasks:write',
    'Merge a task into another task of the same project as a duplicate.',
    { ...taskId, ...TaskMergeBody.shape },
    ({ taskId, intoTaskId }) => services.tasks.merge(actor, taskId, intoTaskId, meta),
    true,
  );
  tool(
    'publish_task_issue',
    'tasks:write',
    'Publish a task as a GitHub issue. Only works if the owner turned issue publishing on.',
    taskId,
    ({ taskId }) => services.tasks.publishIssue(actor, taskId, meta),
    true,
  );
  tool(
    'rerun_assessment',
    'tasks:write',
    'Queue a new readiness assessment. Subject to a cooldown and a daily quota.',
    projectId,
    ({ projectId }) => services.assessment.requestReassessment(actor, projectId, meta),
    true,
  );
  tool(
    'sync_repository',
    'tasks:write',
    'Refresh a linked repository’s data from GitHub. Repository ids are in get_readiness.',
    { ...projectId, repositoryId: z.uuid() },
    ({ projectId, repositoryId }) => services.github.requestSync(actor, projectId, repositoryId, meta),
    true,
  );

  return server;
}
