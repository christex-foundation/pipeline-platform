export type PlatformRole = 'ADMIN' | 'MODERATOR';

/** Who is acting. Agent actors carry a fixed capability allowlist and can never approve, pay, admit, certify or submit. */
export type Actor =
  | { kind: 'anonymous' }
  | {
      kind: 'user';
      userId: string;
      platformRoles: readonly PlatformRole[];
      /** The database session behind this request (for revoke-current and step-up). */
      sessionId?: string;
      /** Admin step-up (TOTP) is valid until this time; set from the session, never from the client. */
      elevatedUntil?: Date;
      /** Set only for a personal access token (MCP server): what the token may do. Never elevated, never staff. */
      tokenScopes?: readonly string[];
    }
  | { kind: 'system'; name: string }
  | { kind: 'agent'; agentName: string; onBehalfOfUserId?: string; capabilities: readonly string[] };

export const ANONYMOUS: Actor = { kind: 'anonymous' };
