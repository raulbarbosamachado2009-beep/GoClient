import { Directory, File, Paths } from 'expo-file-system';
import * as Location from 'expo-location';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';
import { IS_APP } from '../../platform';
import { regionTiles, tileName } from './tiles';

/**
 * Mapa sem internet (pedido do usuário de 01/12/2026: "ando muito em periferia e em algum
 * momento não vou ter internet"). Em Ajustes → Mapa sem internet, a pessoa baixa o mapa da
 * região em volta de onde está (raio de 25, 50 ou 100 km). Fica tudo na pasta interna do app:
 *
 * - `t/` os blocos do mapa (mesmo desenho do mapa online, do OpenFreeMap), níveis 0 a 14;
 * - `g/` as letras dos nomes e `s/` os ícones;
 * - `style.json` o estilo do mapa apontando para esses arquivos;
 * - `busca.json` o índice da busca (ruas, lugares, bairros), montado pelo motor;
 * - `meta.json` o que foi baixado e quando.
 *
 * Com o pacote, o mapa lê os blocos do aparelho (mais rápido que a internet) e só pede à
 * internet o que estiver fora da região. Sem internet, a rota e a busca usam o motor do
 * aparelho (`engine-host.tsx`). O download continua de onde parou.
 */
export const STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';
const META_VERSION = 1;
/** Letras baixadas: latim básico, acentos e pontuação (o resto vem da internet se houver). */
const GLYPH_RANGES = ['0-255', '256-511', '8192-8447'];
const PARALLEL = 8;

export interface OfflineMeta {
  version: number;
  center: [number, number];
  radiusKm: number;
  date: string;
  tiles: number;
  bytes: number;
  /** Endereços de origem (para buscar na internet o que não estiver no aparelho). */
  tileUrl: string;
  glyphUrl: string;
  sprites: Record<string, string>;
  /** O índice da busca ficou pronto. */
  indexed: boolean;
}

export type PackStatus = 'none' | 'downloading' | 'indexing' | 'ready' | 'paused' | 'error';
export interface PackState {
  status: PackStatus;
  done: number;
  total: number;
  bytes: number;
  meta: OfflineMeta | null;
  error?: string;
}

export const RADII = [25, 50, 100] as const;
/** Tamanho aproximado do download por raio (blocos de cidade pesam mais que os de campo). */
export const RADIUS_MB: Record<number, number> = { 25: 45, 50: 150, 100: 450 };

const supported = IS_APP;
const root = () => new Directory(Paths.document, 'mapa-offline');
const sub = (name: string) => new Directory(root(), name);
const slash = (u: string) => (u.endsWith('/') ? u : `${u}/`);
/** Endereço da pasta do pacote (file:///…/mapa-offline/). */
export const packDir = () => slash(root().uri);

function readMeta(): OfflineMeta | null {
  if (!supported) return null;
  try {
    const f = new File(root(), 'meta.json');
    if (!f.exists) return null;
    const m = JSON.parse(f.textSync()) as OfflineMeta;
    return m.version === META_VERSION ? m : null;
  } catch {
    return null;
  }
}

let state: PackState | null = null;
const listeners = new Set<() => void>();
const get = (): PackState => {
  if (!state) {
    const meta = readMeta();
    state = { status: meta ? 'ready' : 'none', done: 0, total: 0, bytes: meta?.bytes ?? 0, meta };
  }
  return state;
};
function set(next: Partial<PackState>) {
  state = { ...get(), ...next };
  for (const l of listeners) l();
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Pacote pronto (o mapa pode ler do aparelho). */
export function offlinePack(): OfflineMeta | null {
  return get().meta;
}

export function useOfflinePack(): PackState {
  return useSyncExternalStore(subscribe, get);
}

let cancelled = false;

async function here(): Promise<[number, number] | null> {
  try {
    const perm = await Location.getForegroundPermissionsAsync();
    if (!perm.granted) {
      const asked = await Location.requestForegroundPermissionsAsync();
      if (!asked.granted) return null;
    }
    const last =
      (await Location.getLastKnownPositionAsync()) ??
      (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
    return last ? [last.coords.longitude, last.coords.latitude] : null;
  } catch {
    return null;
  }
}

async function getJson<T>(url: string): Promise<T> {
  const r = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return (await r.json()) as T;
}

/** Baixa um arquivo para `dest` (primeiro num `.part`, para um corte não deixar meio arquivo). */
async function fetchTo(url: string, dest: File): Promise<number> {
  const part = new File(`${dest.uri}.part`);
  if (part.exists) part.delete();
  try {
    const f = await File.downloadFileAsync(url, part, { idempotent: true });
    f.move(dest);
    return dest.size ?? 0;
  } catch (e) {
    if (part.exists) part.delete();
    // Bloco que não existe (mar, fora do mapa): fica vazio, para não pedir de novo.
    if (/40[34]|204/.test(String((e as Error).message))) {
      dest.create({ overwrite: true });
      return 0;
    }
    throw e;
  }
}

type Style = {
  sources: Record<string, { type: string; url?: string; tiles?: string[]; [k: string]: unknown }>;
  glyphs?: string;
  sprite?: string | { id: string; url: string }[];
  layers: { layout?: Record<string, unknown> }[];
  [k: string]: unknown;
};

/** Fontes usadas pelos nomes do estilo ("Noto Sans Regular"...). */
function fontsOf(style: Style): string[] {
  const set = new Set<string>();
  for (const l of style.layers) {
    const f = l.layout?.['text-font'];
    if (Array.isArray(f)) set.add(f.join(','));
    else if (typeof f === 'string') set.add(f);
  }
  return [...set];
}

export const fontFile = (stack: string, range: string) =>
  `${stack.replace(/[^a-z0-9,]/gi, '_')}-${range}.pbf`;

/**
 * Baixa (ou continua) o mapa da região em volta de onde o aparelho está.
 * `radiusKm` = 25, 50 ou 100.
 */
export async function downloadPack(radiusKm: number) {
  if (!supported) return;
  const s = get();
  if (s.status === 'downloading' || s.status === 'indexing') return;
  cancelled = false;
  set({ status: 'downloading', done: 0, total: 0, error: undefined });
  try {
    const center = await here();
    if (!center) throw new Error('Sem a localização: permita a localização e tente de novo');
    const need = (RADIUS_MB[radiusKm] ?? 150) * 1048576 * 1.3;
    if (Paths.availableDiskSpace < need) throw new Error('Falta espaço no aparelho');
    for (const d of [root(), sub('t'), sub('g'), sub('s')])
      if (!d.exists) d.create({ intermediates: true, idempotent: true });

    // 1. Estilo, endereço dos blocos, ícones e letras.
    const style = await getJson<Style>(STYLE_URL);
    const vector = Object.entries(style.sources).find(([, v]) => v.type === 'vector');
    if (!vector) throw new Error('Estilo do mapa sem blocos');
    const [srcId, src] = vector;
    const tj = src.url ? await getJson<{ tiles?: string[]; maxzoom?: number }>(src.url) : src;
    const tileUrl = tj.tiles?.[0];
    if (!tileUrl) throw new Error('Endereço dos blocos não encontrado');
    const maxzoom = Math.min(14, Number(tj.maxzoom ?? 14));
    const glyphUrl = style.glyphs ?? '';
    const sprites: Record<string, string> = {};
    if (typeof style.sprite === 'string') sprites.sprite = style.sprite;
    else for (const sp of style.sprite ?? []) sprites[sp.id] = sp.url;

    for (const [id, url] of Object.entries(sprites))
      for (const suffix of ['.json', '.png', '@2x.json', '@2x.png']) {
        const dest = new File(sub('s'), `${id}${suffix}`);
        if (!dest.exists) await fetchTo(`${url}${suffix}`, dest);
      }
    if (glyphUrl)
      for (const stack of fontsOf(style))
        for (const range of GLYPH_RANGES) {
          const dest = new File(sub('g'), fontFile(stack, range));
          if (!dest.exists)
            await fetchTo(
              glyphUrl.replace('{fontstack}', encodeURIComponent(stack)).replace('{range}', range),
              dest,
            );
        }

    // Estilo local: blocos, letras e ícones pelo endereço "gcoff://" (lidos do aparelho,
    // com a internet de reserva; ver map-html.ts).
    const local: Style = JSON.parse(JSON.stringify(style));
    local.sources[srcId] = {
      type: 'vector',
      tiles: ['gcoff://t/{z}/{x}/{y}'],
      minzoom: 0,
      maxzoom,
      attribution: (src.attribution as string) ?? '© OpenStreetMap',
    };
    if (glyphUrl) local.glyphs = 'gcoff://g/{fontstack}/{range}';
    if (typeof style.sprite === 'string') local.sprite = 'gcoff://s/sprite';
    else if (style.sprite)
      local.sprite = style.sprite.map((sp) => ({ id: sp.id, url: `gcoff://s/${sp.id}` }));
    new File(root(), 'style.json').write(JSON.stringify(local));

    // 2. Blocos da região.
    const list = regionTiles(center, radiusKm, maxzoom);
    set({ total: list.length, done: 0 });
    let done = 0;
    let bytes = 0;
    let next = 0;
    let lastPush = 0;
    const worker = async () => {
      while (next < list.length && !cancelled) {
        const [z, x, y] = list[next++] as [number, number, number];
        const dest = new File(sub('t'), tileName(z, x, y));
        if (dest.exists) bytes += dest.size ?? 0;
        else
          bytes += await fetchTo(
            tileUrl.replace('{z}', String(z)).replace('{x}', String(x)).replace('{y}', String(y)),
            dest,
          );
        done++;
        // Atualiza a tela de vez em quando (não a cada bloco).
        if (Date.now() - lastPush > 400) {
          lastPush = Date.now();
          set({ done, bytes });
        }
      }
    };
    await Promise.all(Array.from({ length: PARALLEL }, worker));
    if (cancelled) {
      set({ status: 'paused', done, bytes });
      return;
    }

    const meta: OfflineMeta = {
      version: META_VERSION,
      center,
      radiusKm,
      date: new Date().toISOString(),
      tiles: list.length,
      bytes,
      tileUrl,
      glyphUrl,
      sprites,
      indexed: false,
    };
    new File(root(), 'meta.json').write(JSON.stringify(meta));
    set({ status: 'indexing', done, bytes, meta });

    // 3. Índice da busca (no motor, fora da linha do app).
    const { buildSearchIndex } = await import('./search');
    await buildSearchIndex(
      list.filter(([z]) => z === maxzoom).map(([, x, y]) => [x, y] as [number, number]),
      (d, t) => set({ done: d, total: t }),
    );
    meta.indexed = true;
    new File(root(), 'meta.json').write(JSON.stringify(meta));
    set({ status: 'ready', meta, done: list.length, total: list.length });
  } catch (e) {
    const msg = String((e as Error).message ?? '');
    set({
      status: get().meta ? 'ready' : 'error',
      error: /espaço|localização|Estilo|Endereço/.test(msg)
        ? msg
        : 'A internet caiu. Toque para continuar.',
    });
  }
}

export function pauseDownload() {
  cancelled = true;
}

/** Apaga o mapa baixado. */
export function deletePack() {
  cancelled = true;
  try {
    const r = root();
    if (r.exists) r.delete();
  } catch {}
  set({ status: 'none', done: 0, total: 0, bytes: 0, meta: null, error: undefined });
}
