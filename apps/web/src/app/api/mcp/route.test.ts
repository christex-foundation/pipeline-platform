import { NotFoundError } from '@pipeline/domain';
import { NextRequest } from 'next/server';
import { describe, expect, it, vi } from 'vitest';

const TOKENS: Record<string, string[]> = { raydr_read: ['read'], raydr_write: ['read', 'tasks:write'] };
const transition = vi.fn(async () => ({ state: 'DEFERRED' }));
vi.mock('server-only', () => ({}));
vi.mock('@/server/container', () => ({
  getContainer: () => ({
    services: {
      apiTokens: {
        actorForToken: async (t?: string) =>
          t && TOKENS[t]
            ? { kind: 'user', userId: 'u1', platformRoles: [], tokenScopes: TOKENS[t] }
            : { kind: 'anonymous' },
      },
      rateLimits: { check: async () => undefined },
      discovery: { list: async () => ({ items: [{ id: 't1', title: 'Add a licence', at: new Date(0) }] }) },
      projects: { listMine: async () => [{ id: 'p1', role: 'OWNER' }] },
      assessment: {
        dashboard: async () => {
          throw new NotFoundError('project.not_found');
        },
      },
      tasks: { transition },
    },
  }),
}));
const { POST } = await import('./route');

let id = 0;
const rpc = async (method: string, params: object = {}, token?: string) => {
  const res = await POST(
    new NextRequest('http://t/api/mcp', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json, text/event-stream',
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ jsonrpc: '2.0', id: ++id, method, params }),
    }),
  );
  return { status: res.status, body: await res.json() };
};
const toolNames = async (token?: string) =>
  ((await rpc('tools/list', {}, token)).body.result.tools as { name: string }[]).map((t) => t.name);
const call = (name: string, args: object, token?: string) =>
  rpc('tools/call', { name, arguments: args }, token);

describe('MCP server', () => {
  it('lists only public tools without a token, and adds tools by scope', async () => {
    const anon = await toolNames();
    expect(anon).toEqual(['search_open_tasks', 'get_project', 'get_task']);
    const read = await toolNames('raydr_read');
    expect(read).toContain('get_readiness');
    expect(read).not.toContain('create_task');
    expect(await toolNames('raydr_write')).toContain('create_task');
  });

  it('refuses a token that does not resolve instead of serving it as public', async () => {
    const r = await rpc('tools/list', {}, 'raydr_revoked');
    expect(r.status).toBe(401);
    expect(r.body.error.code).toBe('api_token.invalid');
  });

  it('returns service data as JSON text, and domain errors as tool errors', async () => {
    const ok = await call('search_open_tasks', { skill: 'docs' });
    expect(JSON.parse(ok.body.result.content[0].text).items[0]).toMatchObject({
      id: 't1',
      at: '1970-01-01T00:00:00.000Z',
    });
    const err = await call(
      'get_readiness',
      { projectId: '01a24288-d6c5-738b-b432-715a87466d37' },
      'raydr_read',
    );
    expect(err.body.result.isError).toBe(true);
    expect(JSON.parse(err.body.result.content[0].text).code).toBe('project.not_found');
  });

  it('a read token cannot call write tools, and set_task_state never accepts work', async () => {
    const taskId = '01a24288-d6c5-738b-b432-715a87466d37';
    const denied = await call('set_task_state', { taskId, to: 'DEFERRED' }, 'raydr_read');
    expect(denied.body.result?.isError ?? denied.body.error).toBeTruthy();
    const accepted = await call('set_task_state', { taskId, to: 'ACCEPTED' }, 'raydr_write');
    expect(accepted.body.result?.isError ?? accepted.body.error).toBeTruthy();
    expect(transition).not.toHaveBeenCalled();
    await call('set_task_state', { taskId, to: 'DEFERRED' }, 'raydr_write');
    expect(transition).toHaveBeenCalledWith(
      { kind: 'user', userId: 'u1', platformRoles: [], tokenScopes: ['read', 'tasks:write'] },
      taskId,
      'DEFERRED',
      undefined,
      expect.anything(),
    );
  });
});
