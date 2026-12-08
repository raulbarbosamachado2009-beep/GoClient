import * as SecureStore from 'expo-secure-store';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';
import { CLIENTS, DEMO, type MockClient } from '../mocks/data';
import {
  addFavorite,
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
      favorites: [],
      recent: demoRecent(),
    }
  : { home: null, school: null, work: null, favorites: [], recent: [] };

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
        favorites: Array.isArray(saved.favorites) ? saved.favorites : [],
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
  /** Favorito novo, com o nome que a pessoa deu (aparece ao lado de Casa, Escola e Trabalho). */
  addFavorite: (p: { title: string; address: string; phone?: string; ref?: string }) =>
    set({
      ...state,
      favorites: addFavorite(state.favorites ?? [], p, `fav:${Date.now().toString(36)}`),
    }),
  editFavorite: (id: string, patch: { title?: string; address?: string }) =>
    set({ ...state, favorites: editRecent(state.favorites ?? [], id, patch) }),
  removeFavorite: (id: string) =>
    set({ ...state, favorites: removeRecent(state.favorites ?? [], id) }),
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

/** Nome de quem está recebendo o endereço escolhido na busca (Casa, Escola, Trabalho ou novo). */
export const slotLabel = (slot: FixedSlot | 'new') =>
  slot === 'new' ? 'o novo favorito' : FIXED_LABEL[slot];

export const FIXED_LABEL: Record<FixedSlot, string> = {
  home: 'Casa',
  school: 'Escola',
  work: 'Trabalho',
};
