// How this phone last signed in, so Welcome can offer the same way back. Clerk signs everyone out after 7 days (the
// free plan's fixed session lifetime), and Welcome's main button is otherwise "Crear cuenta". Kept on the device only
// (src/api/lastSignIn.ts) and forgotten when the account is deleted.

export type SignInMethod = 'google' | 'apple' | 'password';

export interface LastSignIn {
  method: SignInMethod;
  /** Only for password: Iniciar sesión opens with it filled in. */
  email?: string;
}

const METHODS: readonly SignInMethod[] = ['google', 'apple', 'password'];

export function serializeLastSignIn(last: LastSignIn): string {
  return JSON.stringify(last.method === 'password' && last.email ? { method: last.method, email: last.email } : { method: last.method });
}

/** What was stored, or null when nothing was or it can't be read (an older or damaged value never shows a button). */
export function parseLastSignIn(raw: string | null): LastSignIn | null {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== 'object' || value === null) return null;
    const { method, email } = value as { method?: unknown; email?: unknown };
    if (!METHODS.includes(method as SignInMethod)) return null;
    if (method === 'password' && typeof email === 'string' && email.length > 0) return { method, email };
    return { method: method as SignInMethod };
  } catch {
    return null;
  }
}

/** The provider's name as its button shows it; null for password. */
export function providerLabel(method: SignInMethod): string | null {
  return method === 'google' ? 'Google' : method === 'apple' ? 'Apple' : null;
}
