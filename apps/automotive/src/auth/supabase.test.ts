import { afterEach, describe, expect, it, vi } from 'vitest';
import { loginWithPassword, refreshSession } from './supabase';

const reply = (status: number, body: object = {}) =>
  vi.fn(async () => new Response(JSON.stringify(body), { status }));

afterEach(() => vi.unstubAllGlobals());

describe('login no Supabase', () => {
  it('entra e devolve a sessão', async () => {
    vi.stubGlobal(
      'fetch',
      reply(200, {
        access_token: 'a',
        refresh_token: 'r',
        expires_in: 3600,
        user: { id: 'u1', email: 'A@B.com' },
      }),
    );
    const r = await loginWithPassword(' A@B.com ', 'x');
    expect(r.ok && r.session.email).toBe('a@b.com');
    expect(r.ok && r.session.refreshToken).toBe('r');
  });
  it('separa senha errada, bloqueio e falta de internet', async () => {
    vi.stubGlobal('fetch', reply(400));
    expect(await loginWithPassword('a@b.c', 'x')).toEqual({ ok: false, reason: 'invalid' });
    vi.stubGlobal('fetch', reply(429));
    expect(await refreshSession('r')).toEqual({ ok: false, reason: 'blocked' });
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Promise.reject(new Error('x'))),
    );
    expect(await loginWithPassword('a@b.c', 'x')).toEqual({ ok: false, reason: 'offline' });
  });
});
