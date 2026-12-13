import * as SecureStore from 'expo-secure-store';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';
import { type AuthResult, loginWithPassword, refreshSession, verifyPairing } from './supabase';

/**
 * Sessão do app, salva no aparelho:
 * - `onboarded`: a apresentação já foi vista (aparece uma vez só, ao instalar);
 * - `email`: quem entrou (vazio = precisa fazer login);
 * - `refreshToken`: a sessão renovável do Supabase (a senha nunca é guardada).
 * Até ler o que está salvo (`ready` falso), quem decide a tela inicial espera.
 */
export interface Session {
  ready: boolean;
  onboarded: boolean;
  email: string;
  refreshToken: string;
}

const KEY = 'app.session.v1';
let state: Session = { ready: false, onboarded: false, email: '', refreshToken: '' };
const listeners = new Set<() => void>();

function set(next: Partial<Session>, save = true) {
  state = { ...state, ...next };
  if (save) persist();
  for (const l of listeners) l();
}

function persist() {
  const raw = JSON.stringify({
    onboarded: state.onboarded,
    email: state.email,
    refreshToken: state.refreshToken,
  });
  if (Platform.OS === 'web') {
    try {
      globalThis.localStorage?.setItem(KEY, raw);
    } catch {}
    return;
  }
  SecureStore.setItemAsync(KEY, raw).catch(() => {});
}

async function load(): Promise<void> {
  let raw: string | null = null;
  try {
    raw =
      Platform.OS === 'web'
        ? (globalThis.localStorage?.getItem(KEY) ?? null)
        : await SecureStore.getItemAsync(KEY);
  } catch {}
  let saved: Partial<Session> = {};
  try {
    saved = raw ? JSON.parse(raw) : {};
  } catch {}
  // Compilação de teste do emulador (EXPO_PUBLIC_SMOKE, só em ramos debug/** que não são
  // publicados): já entra, para o teste automático chegar às telas do app.
  const smoke = process.env.EXPO_PUBLIC_SMOKE === '1';
  set(
    {
      ready: true,
      onboarded: smoke || !!saved.onboarded,
      email: smoke ? 'teste@goclient' : typeof saved.email === 'string' ? saved.email : '',
      refreshToken: typeof saved.refreshToken === 'string' ? saved.refreshToken : '',
    },
    false,
  );
}
load();

export function getSession(): Session {
  return state;
}

export function useSession(): Session {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
    () => state,
  );
}

/** A apresentação terminou: não aparece mais neste aparelho. */
export function markOnboarded(): void {
  if (!state.onboarded) set({ onboarded: true });
}

function accept(r: AuthResult): 'ok' | 'invalid' | 'offline' | 'blocked' {
  if (!r.ok) return r.reason;
  set({ email: r.session.email, refreshToken: r.session.refreshToken, onboarded: true });
  return 'ok';
}

/** Entra com e-mail e senha da conta do GoClient (conferidos pelo Supabase). */
export async function signIn(
  email: string,
  password: string,
): Promise<'ok' | 'invalid' | 'offline' | 'blocked'> {
  return accept(await loginWithPassword(email, password));
}

/** Entrada autorizada por outro aparelho da mesma conta (código QR): troca o token por uma sessão própria. */
export async function signInPaired(
  refreshToken: string,
): Promise<'ok' | 'invalid' | 'offline' | 'blocked'> {
  return accept(await refreshSession(refreshToken));
}

/** O Supabase troca o token a cada renovação: guarda o novo para não perder a sessão. */
export function rememberRefreshToken(refreshToken: string): void {
  set({ refreshToken });
}

export function signOut(): void {
  set({ email: '', refreshToken: '' });
}
