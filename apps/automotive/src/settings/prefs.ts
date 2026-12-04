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
/** A navegação fala as manobras ("Em 200 metros, vire à direita"). */
export const navVoicePref = createPref('map.navVoice', true);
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
