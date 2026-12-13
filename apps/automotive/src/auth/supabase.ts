/**
 * Conta do GoClient no Supabase (login único para celular, multimídia e site).
 *
 * A URL e a chave "publishable" são públicas por definição: só abrem o que as regras do banco
 * (RLS) deixam abrir para cada pessoa logada. Por isso podem ficar no app. A senha nunca é
 * guardada: só a sessão (renovável) que o Supabase devolve.
 */
export const SUPABASE_URL =
  process.env.EXPO_PUBLIC_SUPABASE_URL ?? 'https://lkzdpaxopqjefiaqbuwm.supabase.co';
export const SUPABASE_KEY =
  process.env.EXPO_PUBLIC_SUPABASE_KEY ?? 'sb_publishable_fTvaEdTZOZX06VM9spAK7Q_tRndBfYk';

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  /** Quando o accessToken vence (ms). */
  expiresAt: number;
  userId: string;
  email: string;
}

export type AuthResult =
  | { ok: true; session: AuthSession }
  | { ok: false; reason: 'invalid' | 'offline' | 'blocked' };

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

interface TokenReply {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  user?: { id?: string; email?: string };
}

async function token(grant: 'password' | 'refresh_token', body: object): Promise<AuthResult> {
  let r: Response;
  try {
    r = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=${grant}`, {
      method: 'POST',
      headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    return { ok: false, reason: 'offline' };
  }
  if (r.status === 429) return { ok: false, reason: 'blocked' };
  if (r.status >= 500) return { ok: false, reason: 'offline' };
  if (!r.ok) return { ok: false, reason: 'invalid' };
  const j = (await r.json().catch(() => ({}))) as TokenReply;
  if (!j.access_token || !j.refresh_token || !j.user?.id) return { ok: false, reason: 'invalid' };
  return {
    ok: true,
    session: {
      accessToken: j.access_token,
      refreshToken: j.refresh_token,
      expiresAt: Date.now() + (j.expires_in ?? 3600) * 1000,
      userId: j.user.id,
      email: normalizeEmail(j.user.email ?? ''),
    },
  };
}

export function loginWithPassword(email: string, password: string): Promise<AuthResult> {
  return token('password', { email: normalizeEmail(email), password });
}

export function refreshSession(refreshToken: string): Promise<AuthResult> {
  return token('refresh_token', { refresh_token: refreshToken });
}

/** Multimídia: troca o código de uso único vindo do celular por uma sessão própria. */
export async function verifyPairing(tokenHash: string): Promise<AuthResult> {
  let r: Response;
  try {
    r = await fetch(`${SUPABASE_URL}/auth/v1/verify`, {
      method: 'POST',
      headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'magiclink', token_hash: tokenHash }),
    });
  } catch {
    return { ok: false, reason: 'offline' };
  }
  if (r.status >= 500) return { ok: false, reason: 'offline' };
  if (!r.ok) return { ok: false, reason: 'invalid' };
  const j = (await r.json().catch(() => ({}))) as TokenReply & { email?: string };
  if (!j.access_token || !j.refresh_token || !j.user?.id) return { ok: false, reason: 'invalid' };
  return {
    ok: true,
    session: {
      accessToken: j.access_token,
      refreshToken: j.refresh_token,
      expiresAt: Date.now() + (j.expires_in ?? 3600) * 1000,
      userId: j.user.id,
      email: normalizeEmail(j.user.email ?? ''),
    },
  };
}

/**
 * Celular: pede ao Supabase um código de uso único para autorizar outro aparelho. Antes renova
 * a própria sessão (o token novo é entregue em `onRefreshed` para ser guardado).
 */
export async function requestPairingCode(
  refreshToken: string,
  onRefreshed: (newRefreshToken: string) => void,
): Promise<{ ok: true; tokenHash: string } | { ok: false; reason: 'invalid' | 'offline' }> {
  const s = await refreshSession(refreshToken);
  if (!s.ok) return { ok: false, reason: s.reason === 'offline' ? 'offline' : 'invalid' };
  onRefreshed(s.session.refreshToken);
  try {
    const r = await fetch(`${SUPABASE_URL}/functions/v1/pair-device`, {
      method: 'POST',
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${s.session.accessToken}` },
    });
    if (!r.ok) return { ok: false, reason: 'invalid' };
    const j = (await r.json().catch(() => ({}))) as { token_hash?: string };
    return j.token_hash ? { ok: true, tokenHash: j.token_hash } : { ok: false, reason: 'invalid' };
  } catch {
    return { ok: false, reason: 'offline' };
  }
}
