import * as SecureStore from 'expo-secure-store';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';
import { checkAccount, normalizeEmail } from './account';

/**
 * Sessão do app, salva no aparelho:
 * - `onboarded`: a apresentação já foi vista (aparece uma vez só, ao instalar);
 * - `email`: quem entrou (vazio = precisa fazer login).
 * Até ler o que está salvo (`ready` falso), quem decide a tela inicial espera.
 */
export interface Session {
  ready: boolean;
  onboarded: boolean;
  email: string;
}

const KEY = 'app.session.v1';
let state: Session = { ready: false, onboarded: false, email: '' };
const listeners = new Set<() => void>();

function set(next: Partial<Session>, save = true) {
  state = { ...state, ...next };
  if (save) persist();
  for (const l of listeners) l();
}

function persist() {
  const raw = JSON.stringify({ onboarded: state.onboarded, email: state.email });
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

/**
 * Entra com e-mail e senha. A conferência leva ~1 s no aparelho (de propósito: dificulta
 * tentativas em massa); roda depois de a tela mostrar o "entrando".
 */
export function signIn(email: string, password: string): Promise<boolean> {
  return new Promise((resolve) =>
    setTimeout(() => {
      const ok = checkAccount(email, password);
      if (ok) set({ email: normalizeEmail(email), onboarded: true });
      resolve(ok);
    }, 30),
  );
}

/** Entrada já autorizada por outro aparelho da mesma conta (código QR da multimídia). */
export function signInPaired(email: string): void {
  set({ email: normalizeEmail(email), onboarded: true });
}

export function signOut(): void {
  set({ email: '' });
}
