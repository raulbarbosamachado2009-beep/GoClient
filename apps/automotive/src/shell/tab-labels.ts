import * as SecureStore from 'expo-secure-store';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

/**
 * Nomes embaixo dos ícones da barra de abas do celular (Mapa, Kyte, Lucas, WhatsApp, Ajustes).
 * Ligado por padrão, como no iOS; dá para desligar em Ajustes → Aparência. Fica salvo no
 * aparelho.
 */
const KEY = 'shell.tabLabels';
let value = true;
const listeners = new Set<() => void>();

function apply(v: boolean, save: boolean) {
  if (v === value) return;
  value = v;
  if (save && Platform.OS !== 'web') SecureStore.setItemAsync(KEY, v ? '1' : '0').catch(() => {});
  for (const l of listeners) l();
}

if (Platform.OS !== 'web') {
  SecureStore.getItemAsync(KEY)
    .then((v) => {
      if (v === '1' || v === '0') apply(v === '1', false);
    })
    .catch(() => {});
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
const get = () => value;

export function setTabLabels(v: boolean): void {
  apply(v, true);
}

export function useTabLabels(): [boolean, (v: boolean) => void] {
  return [useSyncExternalStore(subscribe, get, get), setTabLabels];
}
