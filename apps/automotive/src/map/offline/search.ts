import { File, Paths } from 'expo-file-system';
import type { IndexItem } from './engine-core';
import { engineCall } from './engine-host';
import { offlinePack } from './pack';

/**
 * Busca de lugares sem internet: o índice (`busca.json`) é montado pelo motor depois de
 * baixar o mapa (ruas, lugares, bairros e cidades da região, com o bairro e a cidade de cada
 * um). A busca do Mapa e o Lucas caem aqui quando a internet não responde.
 */
const indexFile = () => new File(Paths.document, 'mapa-offline', 'busca.json');

export async function buildSearchIndex(
  tiles: [number, number][],
  progress: (done: number, total: number) => void,
) {
  const items = await engineCall<IndexItem[]>('index', { tiles }, progress);
  indexFile().write(JSON.stringify(items));
  loaded = null;
}

let loaded: { items: IndexItem[]; norm: string[] } | null = null;

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function load() {
  if (loaded) return loaded;
  const f = indexFile();
  const items = f.exists ? (JSON.parse(f.textSync()) as IndexItem[]) : [];
  loaded = { items, norm: items.map((i) => norm(i[0])) };
  return loaded;
}

export interface OfflineHit {
  label: string;
  latitude: number;
  longitude: number;
  km: number | null;
}

/** Palavras que não ajudam a achar ("rua", "da", "de"...). */
const STOP = new Set(['rua', 'r', 'av', 'avenida', 'da', 'de', 'do', 'das', 'dos', 'e']);

/**
 * Ordena os itens do índice para o texto buscado: todas as palavras precisam aparecer no
 * nome; antes os que começam com o texto, depois bairros/cidades, e os mais perto do carro.
 */
export function rankOffline(
  items: IndexItem[],
  normNames: string[],
  text: string,
  near: { latitude: number; longitude: number } | null,
  limit = 6,
): OfflineHit[] {
  const q = norm(text)
    .replace(/[^a-z0-9 ]/g, ' ')
    .trim();
  if (!q) return [];
  const words = q.split(/\s+/).filter((w) => w && !STOP.has(w));
  const all = words.length ? words : q.split(/\s+/);
  const scored: { i: number; score: number; km: number | null }[] = [];
  for (let i = 0; i < items.length; i++) {
    const n = normNames[i] as string;
    if (!all.every((w) => n.includes(w))) continue;
    const it = items[i] as IndexItem;
    const km = near
      ? Math.hypot(
          (it[2] - near.longitude) * 111.32 * Math.cos((near.latitude * Math.PI) / 180),
          (it[3] - near.latitude) * 111.32,
        )
      : null;
    let score = km ?? 0;
    if (n.startsWith(all[0] as string) || n.includes(` ${all[0]}`)) score -= 5;
    if (it[1] === 2) score -= 3;
    scored.push({ i, score, km });
  }
  scored.sort((a, b) => a.score - b.score);
  const seen = new Set<string>();
  const out: OfflineHit[] = [];
  for (const s of scored) {
    const it = items[s.i] as IndexItem;
    const label = it[4] ? `${it[0]}, ${it[4]}` : it[0];
    if (seen.has(label)) continue;
    seen.add(label);
    out.push({
      label,
      latitude: it[3],
      longitude: it[2],
      km: s.km == null ? null : Math.round(s.km * 10) / 10,
    });
    if (out.length >= limit) break;
  }
  return out;
}

/** Lugares do mapa baixado para o texto (vazio sem o mapa baixado). */
export function searchOffline(
  text: string,
  near: { latitude: number; longitude: number } | null,
  limit = 6,
): OfflineHit[] {
  if (!offlinePack()?.indexed) return [];
  try {
    const { items, norm: names } = load();
    return rankOffline(items, names, text, near, limit);
  } catch {
    return [];
  }
}
