import * as SecureStore from 'expo-secure-store';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';
import { CLIENTS, DEMO, type MockClient } from '../mocks/data';
import {
  editRecent,
  type FixedSlot,
  type PlacesState,
  placeId,
  pushRecent,
  removeRecent,
  type SavedPlace,
} from './places-model';

/**
 * Casa, Trabalho e os recentes da busca do Mapa (01/12/2026). No app ficam gravados no
 * aparelho; no Preview começam com exemplos (Casa definida, Trabalho vazio, 3 recentes).
 */
const KEY = 'goclient.map.places';

const demoRecent = (): SavedPlace[] =>
  ['c1', 'c6', 'c3'].flatMap((id) => {
    const x = CLIENTS.find((c) => c.id === id);
    return x ? [fromClient(x)] : [];
  });

let state: PlacesState = DEMO
  ? {
      home: {
        id: 'home',
        title: 'Casa',
        address: 'Rua Coronel Quirino, 1500 · Cambuí, Campinas',
        kind: 'place',
      },
      school: null,
      work: null,
      recent: demoRecent(),
    }
  : { home: null, school: null, work: null, recent: [] };

const listeners = new Set<() => void>();

function set(next: PlacesState) {
  state = next;
  for (const l of listeners) l();
  if (Platform.OS !== 'web') SecureStore.setItemAsync(KEY, JSON.stringify(next)).catch(() => {});
}

if (Platform.OS !== 'web')
  SecureStore.getItemAsync(KEY)
    .then((raw) => {
      if (!raw) return;
      const saved = JSON.parse(raw) as Partial<PlacesState>;
      state = {
        home: saved.home ?? null,
        school: saved.school ?? null,
        work: saved.work ?? null,
        recent: Array.isArray(saved.recent) ? saved.recent : [],
      };
      for (const l of listeners) l();
    })
    .catch(() => {});

export function usePlaces(): PlacesState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
    () => state,
  );
}

export function fromClient(x: MockClient): SavedPlace {
  const address = [x.address, x.district.split(' · ')[0]].filter(Boolean).join(' · ');
  return {
    id: placeId({ title: x.tradeName, address, kind: 'client' }),
    title: x.tradeName,
    address,
    phone: x.phone || undefined,
    kind: 'client',
    ref: x.id,
  };
}

/** Guarda nos recentes um destino escolhido (cliente ou lugar). */
export function noteRecent(p: Omit<SavedPlace, 'id'> & { id?: string }) {
  if (!p.title.trim() || !p.address.trim()) return;
  const item: SavedPlace = { ...p, id: p.id ?? placeId(p) };
  set({ ...state, recent: pushRecent(state.recent, item) });
}

export const places = {
  edit: (id: string, patch: { title?: string; address?: string }) =>
    set({ ...state, recent: editRecent(state.recent, id, patch) }),
  remove: (id: string) => set({ ...state, recent: removeRecent(state.recent, id) }),
  setFixed: (slot: FixedSlot, p: { address: string; phone?: string; ref?: string } | null) =>
    set({
      ...state,
      [slot]: p
        ? {
            id: slot,
            title: FIXED_LABEL[slot],
            address: p.address,
            phone: p.phone,
            ref: p.ref,
            kind: 'place',
          }
        : null,
    }),
};

export const FIXED_LABEL: Record<FixedSlot, string> = {
  home: 'Casa',
  school: 'Escola',
  work: 'Trabalho',
};
