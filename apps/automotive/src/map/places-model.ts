/**
 * Locais da busca do Mapa (pedido de 01/12/2026): os fixos (Casa e Trabalho) e os recentes,
 * com editar, apagar e compartilhar. Só regras puras aqui (testadas); o estado e a gravação
 * no aparelho ficam em `places.ts`.
 */
export interface SavedPlace {
  id: string;
  /** Nome mostrado ("Boutique Albuquerque", "Casa"). */
  title: string;
  address: string;
  phone?: string;
  /** Cliente (vai como cliente: cartão com a última venda) ou lugar avulso. */
  kind: 'client' | 'place';
  /** Id do cliente de exemplo (só no Preview), para abrir o cartão completo dele. */
  ref?: string;
}

export type FixedSlot = 'home' | 'school' | 'work';
/** Ids dos lugares fixos (não entram nos recentes ao ir até eles). */
export const isFixedId = (id: string) =>
  id === 'home' || id === 'school' || id === 'work' || id.startsWith('fav:');

export interface PlacesState {
  /** Favoritos criados pela pessoa (além de Casa, Escola e Trabalho), com nome dado por ela. */
  favorites?: SavedPlace[];
  home: SavedPlace | null;
  /** Escola (pedido de 02/12/2026, junto de Casa e Trabalho na ilha do Mapa). */
  school?: SavedPlace | null;
  work: SavedPlace | null;
  recent: SavedPlace[];
}

/** "Novo favorito": o lugar escolhido na busca, ainda sem nome. */
export type AssignSlot = FixedSlot | 'new';

/** Favoritos criados (poucos: a faixa de favoritos do Mapa tem que continuar legível). */
export const MAX_FAVORITES = 12;

/** Acrescenta um favorito no fim da lista. Sem nome ou sem endereço, nada muda. */
export function addFavorite(
  list: SavedPlace[],
  p: { title: string; address: string; phone?: string; ref?: string },
  id: string,
  max = MAX_FAVORITES,
): SavedPlace[] {
  const title = p.title.trim();
  const address = p.address.trim();
  if (!title || !address || list.length >= max) return list;
  return [...list, { id, title, address, phone: p.phone, ref: p.ref, kind: 'place' }];
}

/** Recentes guardados (poucos: cabem no armazenamento seguro do aparelho). */
export const MAX_RECENT = 8;

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

/** Id estável: o mesmo cliente ou endereço não aparece duas vezes nos recentes. */
export function placeId(p: Pick<SavedPlace, 'title' | 'address' | 'kind'>): string {
  return `${p.kind}:${fold(p.title)}|${fold(p.address)}`.replace(/\s+/g, '-');
}

/** Põe o local no topo dos recentes (sem repetir) e corta no limite. */
export function pushRecent(list: SavedPlace[], p: SavedPlace, max = MAX_RECENT): SavedPlace[] {
  const same = (x: SavedPlace) =>
    x.id === p.id || (fold(x.title) === fold(p.title) && fold(x.address) === fold(p.address));
  return [p, ...list.filter((x) => !same(x))].slice(0, max);
}

/** Troca nome e endereço de um recente (Editar). Texto vazio mantém o valor antigo. */
export function editRecent(
  list: SavedPlace[],
  id: string,
  patch: { title?: string; address?: string },
): SavedPlace[] {
  return list.map((x) =>
    x.id === id
      ? {
          ...x,
          title: patch.title?.trim() || x.title,
          address: patch.address?.trim() || x.address,
        }
      : x,
  );
}

export function removeRecent(list: SavedPlace[], id: string): SavedPlace[] {
  return list.filter((x) => x.id !== id);
}

/** Link de mapa para mandar pelo WhatsApp (abre no app de mapas de quem recebe). */
export function mapsLink(q: string | { lat: number; lng: number }): string {
  const query =
    typeof q === 'string' ? encodeURIComponent(q) : `${q.lat.toFixed(6)},${q.lng.toFixed(6)}`;
  return `https://maps.google.com/?q=${query}`;
}

/** Texto do "Compartilhar" de um local salvo. */
export function placeShareText(p: Pick<SavedPlace, 'title' | 'address'>): string {
  return `📍 ${p.title}\n${p.address}\n${mapsLink(`${p.title}, ${p.address}`)}`;
}

/** Texto do "Compartilhar localização" (onde o carro está agora). */
export function locationShareText(at: { lat: number; lng: number } | null): string {
  if (!at) return '📍 Minha localização';
  return `📍 Minha localização agora\n${mapsLink(at)}`;
}

/**
 * Tags de região da lista rápida de clientes: as regiões (ou bairros, no Kyte) que mais
 * aparecem, na ordem de quantidade e depois alfabética. Vazias e repetidas saem.
 */
export function regionTags(tags: (string | null | undefined)[], max = 10): string[] {
  const count = new Map<string, { label: string; n: number }>();
  for (const raw of tags) {
    const label = raw?.trim();
    if (!label) continue;
    const key = fold(label);
    if (key === 'todas') continue;
    const cur = count.get(key);
    if (cur) cur.n += 1;
    else count.set(key, { label, n: 1 });
  }
  return [...count.values()]
    .sort((a, b) => b.n - a.n || a.label.localeCompare(b.label, 'pt-BR'))
    .slice(0, max)
    .map((x) => x.label);
}

/** Filtro da lista rápida: tag escolhida e texto (sem acento, sem caixa). */
export function filterQuick<T extends { title: string; sub: string; tag?: string }>(
  rows: T[],
  tag: string | null,
  query: string,
): T[] {
  const q = fold(query);
  const t = tag ? fold(tag) : null;
  return rows.filter(
    (r) =>
      (!t || fold(r.tag ?? '') === t) &&
      (!q || fold(`${r.title} ${r.sub} ${r.tag ?? ''}`).includes(q)),
  );
}
