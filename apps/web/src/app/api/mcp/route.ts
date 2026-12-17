import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import type { NextRequest } from 'next/server';
import { requestMeta } from '@/server/apiHandler';
import { getContainer } from '@/server/container';
import { buildMcpServer } from '@/server/mcp';

export const runtime = 'nodejs';

/**
 * Raydr MCP server (#145), stateless Streamable HTTP. No token: public tools only. `Authorization: Bearer raydr_…`:
 * acts as that user, with the tools the token's scopes allow (#146).
 */
async function handle(req: NextRequest) {
  const { services } = getContainer();
  const token = req.headers.get('authorization')?.match(/^Bearer\s+(\S+)$/i)?.[1];
  const actor = await services.apiTokens.actorForToken(token);
  // A token that doesn't resolve is an error, not a quiet drop to public: the user should know it stopped working.
  if (token && actor.kind !== 'user')
    return Response.json(
      { error: { code: 'api_token.invalid', message: 'Invalid, expired or revoked Raydr token' } },
      { status: 401 },
    );
  const server = buildMcpServer(actor, services, requestMeta(req, crypto.randomUUID()));
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });
  await server.connect(transport);
  return transport.handleRequest(req);
}

export { handle as GET, handle as POST, handle as DELETE };
