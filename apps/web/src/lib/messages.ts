/**
 * Reads messages a server page passed as a prop, for a client form whose namespace isn't shipped to every
 * page (see i18n/client-namespaces.ts). Dotted keys, `{name}` placeholders.
 */
export const messageReader =
  (messages: Record<string, unknown>) =>
  (key: string, vars: Record<string, string | number> = {}) => {
    const text = key
      .split('.')
      .reduce<unknown>((m, k) => (m as Record<string, unknown> | undefined)?.[k], messages);
    return Object.entries(vars).reduce(
      (out, [k, v]) => out.replace(`{${k}}`, String(v)),
      String(text ?? key),
    );
  };
