import * as SecureStore from 'expo-secure-store';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

/**
 * Preferências simples (liga/desliga) da tela de Ajustes, salvas no aparelho. Cada uma é lida
 * por quem usa (voz do Lucas, voz da navegação, modo offline) na hora de agir.
 */
export interface Pref {
  get: () => boolean;
  set: (v: boolean) => void;
  subscribe: (l: () => void) => () => void;
}

export function createPref(key: string, initial: boolean): Pref {
  let value = initial;
  const listeners = new Set<() => void>();
  const apply = (v: boolean, save: boolean) => {
    if (v === value) return;
    value = v;
    if (save && Platform.OS !== 'web') SecureStore.setItemAsync(key, v ? '1' : '0').catch(() => {});
    for (const l of listeners) l();
  };
  if (Platform.OS !== 'web')
    SecureStore.getItemAsync(key)
      .then((v) => {
        if (v === '1' || v === '0') apply(v === '1', false);
      })
      .catch(() => {});
  return {
    get: () => value,
    set: (v) => apply(v, true),
    subscribe: (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };
}

export function usePref(p: Pref): [boolean, (v: boolean) => void] {
  return [useSyncExternalStore(p.subscribe, p.get, p.get), p.set];
}

/** O Lucas responde falando (desligado: só a legenda aparece). */
export const voiceRepliesPref = createPref('lucas.voiceReplies', true);
/**
 * Quanto a navegação avisa (barra de 0 a 4 em Ajustes):
 * 0 desligada; 1 só a chegada; 2 a curva na hora de virar; 3 também ~150 m antes;
 * 4 completa (também ~400 m antes). Padrão: completa.
 */
export type NavVoiceLevel = 0 | 1 | 2 | 3 | 4;
export const NAV_VOICE_LEVELS: { level: NavVoiceLevel; label: string; hint: string }[] = [
  { level: 0, label: 'Desligado', hint: 'Sem avisos de voz, só as setas na tela' },
  { level: 1, label: 'Mínimo', hint: 'Só avisa quando chegar' },
  { level: 2, label: 'Reduzido', hint: 'Avisa na hora de virar' },
  { level: 3, label: 'Normal', hint: 'Avisa um pouco antes e na hora de virar' },
  {
    level: 4,
    label: 'Completo',
    hint: 'Avisa cada curva, retorno e rotatória, de longe e de perto',
  },
];
/** Fases de aviso de uma manobra: de longe (~400 m), de perto (~150 m), na hora, chegada. */
export type NavPhase = 'far' | 'near' | 'now' | 'arrive';
const PHASE_MIN: Record<NavPhase, NavVoiceLevel> = { far: 4, near: 3, now: 2, arrive: 1 };
export const navAnnounces = (level: NavVoiceLevel, phase: NavPhase) =>
  level > 0 && level >= PHASE_MIN[phase];

export interface LevelPref {
  get: () => NavVoiceLevel;
  set: (v: NavVoiceLevel) => void;
  subscribe: (l: () => void) => () => void;
}
export function createLevelPref(key: string, initial: NavVoiceLevel): LevelPref {
  let value = initial;
  const listeners = new Set<() => void>();
  const apply = (v: NavVoiceLevel, save: boolean) => {
    if (v === value) return;
    value = v;
    if (save && Platform.OS !== 'web') SecureStore.setItemAsync(key, String(v)).catch(() => {});
    for (const l of listeners) l();
  };
  if (Platform.OS !== 'web')
    SecureStore.getItemAsync(key)
      .then((v) => {
        const n = Number(v);
        if (v != null && Number.isInteger(n) && n >= 0 && n <= 4) apply(n as NavVoiceLevel, false);
      })
      .catch(() => {});
  return {
    get: () => value,
    set: (v) => apply(v, true),
    subscribe: (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };
}
export const navVoiceLevelPref = createLevelPref('map.navVoiceLevel', 4);
export const useNavVoiceLevel = (): [NavVoiceLevel, (v: NavVoiceLevel) => void] => [
  useSyncExternalStore(navVoiceLevelPref.subscribe, navVoiceLevelPref.get, navVoiceLevelPref.get),
  navVoiceLevelPref.set,
];

/** Modo offline: o Lucas e o mapa usam só o que está no aparelho, mesmo com internet. */
export const forceOfflinePref = createPref('app.forceOffline', false);
/** Mapa inclinado (3D), botão ao lado da busca do Mapa no celular. */
export const mapTiltPref = createPref('map.tilt', false);

/**
 * Com a voz do Lucas desligada, quanto tempo a legenda fica antes de ele voltar a ouvir:
 * tempo de leitura (~15 caracteres por segundo), entre 1,2 s e 6 s.
 */
export function readingMs(text: string): number {
  return Math.min(6000, Math.max(1200, Math.round((text.length / 15) * 1000)));
}
