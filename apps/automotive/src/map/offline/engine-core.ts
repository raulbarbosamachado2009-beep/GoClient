/**
 * Motor do mapa sem internet (pedido do usuário de 01/12/2026): lê os blocos do mapa baixados
 * no aparelho (formato Mapbox Vector Tile, esquema OpenMapTiles do OpenFreeMap) e, com eles,
 * calcula rotas de carro e monta o índice da busca de lugares.
 *
 * Este arquivo não importa nada: ele roda dentro de uma página invisível (WebView, com o motor
 * JavaScript rápido do Chrome, em outra linha de execução — o app não trava) e também nos
 * testes. `scripts/vendor-maplibre.mjs` o transforma em texto (`vendor/engine.generated.ts`).
 *
 * Rotas: as ruas do nível 14 viram um grafo (cruzamentos = pontos em comum; mão única
 * respeitada; pontas soltas ligadas à rua mais perto, porque o bloco pode ter tirado o ponto
 * do cruzamento). O caminho é o **mais curto**, evitando vias expressas, como a rota online
 * (OpenRouteService). As manobras e os nomes das ruas saem da geometria e da camada de nomes.
 */

// ─── Leitura dos blocos (protobuf / MVT) ────────────────────────────────────────────────

export type Tags = Record<string, string | number | boolean>;
export interface MvtFeature {
  type: number;
  tags: Tags;
  /** Linhas/anéis com pontos [x, y] em unidades do bloco (0..extent). */
  geom: number[][][];
}
export interface MvtLayer {
  extent: number;
  features: MvtFeature[];
}

interface Reader {
  b: Uint8Array;
  p: number;
}

function varint(r: Reader): number {
  let result = 0;
  let mul = 1;
  for (;;) {
    const byte = r.b[r.p++] as number;
    result += (byte & 0x7f) * mul;
    if (byte < 0x80) return result;
    mul *= 128;
  }
}

function skip(r: Reader, wire: number) {
  if (wire === 0) varint(r);
  else if (wire === 1) r.p += 8;
  else if (wire === 2) {
    // Lê o tamanho antes de somar (em `r.p += varint(r)` o r.p antigo seria usado).
    const len = varint(r);
    r.p += len;
  } else if (wire === 5) r.p += 4;
  else throw new Error('protobuf: tipo desconhecido');
}

function utf8(b: Uint8Array, start: number, end: number): string {
  let s = '';
  let i = start;
  while (i < end) {
    const c = b[i++] as number;
    if (c < 0x80) s += String.fromCharCode(c);
    else if (c < 0xe0) s += String.fromCharCode(((c & 0x1f) << 6) | ((b[i++] as number) & 0x3f));
    else if (c < 0xf0)
      s += String.fromCharCode(
        ((c & 0x0f) << 12) | (((b[i++] as number) & 0x3f) << 6) | ((b[i++] as number) & 0x3f),
      );
    else {
      const cp =
        ((c & 0x07) << 18) |
        (((b[i++] as number) & 0x3f) << 12) |
        (((b[i++] as number) & 0x3f) << 6) |
        ((b[i++] as number) & 0x3f);
      const v = cp - 0x10000;
      s += String.fromCharCode(0xd800 + (v >> 10), 0xdc00 + (v & 0x3ff));
    }
  }
  return s;
}

function readValue(r: Reader, end: number): string | number | boolean {
  let v: string | number | boolean = '';
  while (r.p < end) {
    const tag = varint(r);
    const field = tag >> 3;
    const wire = tag & 7;
    if (field === 1) {
      const len = varint(r);
      v = utf8(r.b, r.p, r.p + len);
      r.p += len;
    } else if (field === 2) {
      v = new DataView(r.b.buffer, r.b.byteOffset + r.p, 4).getFloat32(0, true);
      r.p += 4;
    } else if (field === 3) {
      v = new DataView(r.b.buffer, r.b.byteOffset + r.p, 8).getFloat64(0, true);
      r.p += 8;
    } else if (field === 4 || field === 5) v = varint(r);
    else if (field === 6) {
      const n = varint(r);
      v = n % 2 === 1 ? -(n + 1) / 2 : n / 2;
    } else if (field === 7) v = varint(r) === 1;
    else skip(r, wire);
  }
  return v;
}

function packed(r: Reader): number[] {
  const end = varint(r) + r.p;
  const out: number[] = [];
  while (r.p < end) out.push(varint(r));
  return out;
}

const zz = (n: number) => (n >> 1) ^ -(n & 1);

function geometry(cmds: number[]): number[][][] {
  const lines: number[][][] = [];
  let line: number[][] | null = null;
  let x = 0;
  let y = 0;
  let i = 0;
  while (i < cmds.length) {
    const c = cmds[i++] as number;
    const id = c & 7;
    const count = c >> 3;
    if (id === 1 || id === 2) {
      for (let k = 0; k < count; k++) {
        x += zz(cmds[i++] as number);
        y += zz(cmds[i++] as number);
        if (id === 1) {
          line = [];
          lines.push(line);
        }
        line?.push([x, y]);
      }
    } else if (id === 7 && line && line.length) line.push((line[0] as number[]).slice());
  }
  return lines;
}

/** Lê um bloco. `want` = só estas camadas (as outras são puladas sem ler). */
export function decodeMvt(b: Uint8Array, want?: string[]): Record<string, MvtLayer> {
  const r: Reader = { b, p: 0 };
  const out: Record<string, MvtLayer> = {};
  while (r.p < b.length) {
    const tag = varint(r);
    if (tag >> 3 !== 3 || (tag & 7) !== 2) {
      skip(r, tag & 7);
      continue;
    }
    const end = varint(r) + r.p;
    const start = r.p;
    // Primeiro o nome (para pular camadas que não interessam).
    let name = '';
    while (r.p < end) {
      const t = varint(r);
      if (t >> 3 === 1) {
        const len = varint(r);
        name = utf8(b, r.p, r.p + len);
        break;
      }
      skip(r, t & 7);
    }
    if (want && !want.includes(name)) {
      r.p = end;
      continue;
    }
    r.p = start;
    const keys: string[] = [];
    const values: (string | number | boolean)[] = [];
    const raw: { tags: number[]; type: number; geom: number[] }[] = [];
    let extent = 4096;
    while (r.p < end) {
      const t = varint(r);
      const f = t >> 3;
      if (f === 2) {
        const fend = varint(r) + r.p;
        const feat = { tags: [] as number[], type: 0, geom: [] as number[] };
        while (r.p < fend) {
          const ft = varint(r);
          const ff = ft >> 3;
          if (ff === 2) feat.tags = packed(r);
          else if (ff === 3) feat.type = varint(r);
          else if (ff === 4) feat.geom = packed(r);
          else skip(r, ft & 7);
        }
        raw.push(feat);
      } else if (f === 3) {
        const len = varint(r);
        keys.push(utf8(b, r.p, r.p + len));
        r.p += len;
      } else if (f === 4) {
        const vend = varint(r) + r.p;
        values.push(readValue(r, vend));
        r.p = vend;
      } else if (f === 5) extent = varint(r);
      else skip(r, t & 7);
    }
    out[name] = {
      extent,
      features: raw.map((f) => {
        const tags: Tags = {};
        for (let k = 0; k + 1 < f.tags.length; k += 2)
          tags[keys[f.tags[k] as number] as string] = values[f.tags[k + 1] as number] as string;
        return { type: f.type, tags, geom: geometry(f.geom) };
      }),
    };
    r.p = end;
  }
  return out;
}

// ─── Coordenadas ────────────────────────────────────────────────────────────────────────

export const Z = 14;
const N = 2 ** Z;

/** Bloco (nível 14) que contém o ponto. */
export function tileOf(lon: number, lat: number): [number, number] {
  const x = Math.floor(((lon + 180) / 360) * N);
  const s = Math.sin((lat * Math.PI) / 180);
  const y = Math.floor((0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * N);
  return [Math.max(0, Math.min(N - 1, x)), Math.max(0, Math.min(N - 1, y))];
}

/** Ponto do mundo (em unidades de bloco × extent) → [lon, lat]. */
function toLonLat(gx: number, gy: number, ext: number): [number, number] {
  const w = N * ext;
  const lon = (gx / w) * 360 - 180;
  const n = Math.PI - (2 * Math.PI * gy) / w;
  const lat = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
  return [lon, lat];
}

const M = 111320;
function meters(a: number[], b: number[]): number {
  const k = Math.cos((((a[1] as number) + (b[1] as number)) * Math.PI) / 360);
  return Math.hypot(
    ((b[0] as number) - (a[0] as number)) * M * k,
    ((b[1] as number) - (a[1] as number)) * M,
  );
}
function bearing(a: number[], b: number[]): number {
  const k = Math.cos(((a[1] as number) * Math.PI) / 180);
  const dx = ((b[0] as number) - (a[0] as number)) * k;
  const dy = (b[1] as number) - (a[1] as number);
  return (Math.atan2(dx, dy) * 180) / Math.PI;
}

// ─── Grafo das ruas ─────────────────────────────────────────────────────────────────────

/** Classe da via → [peso no custo, km/h para o tempo]. Fora daqui não é rua de carro. */
const ROADS: Record<string, [number, number]> = {
  motorway: [1.6, 80],
  trunk: [1.3, 60],
  primary: [1, 45],
  secondary: [1, 40],
  tertiary: [1, 35],
  minor: [1, 25],
  service: [1.4, 15],
  track: [3, 10],
};

/** Trechos de rua de um bloco, em coordenadas do mundo (inteiras, no nível 14). */
export interface TileRoads {
  ext: number;
  /** Cada linha: classe, mão única (1 ida, -1 volta, 0 dupla) e os pontos [gx, gy]. */
  lines: { cls: string; oneway: number; pts: number[][] }[];
  /** Linhas com nome (camada `transportation_name`). */
  names: { name: string; pts: number[][] }[];
}

export function tileRoads(tile: Record<string, MvtLayer>, tx: number, ty: number): TileRoads {
  const t = tile.transportation;
  const ext = t?.extent ?? tile.transportation_name?.extent ?? 4096;
  const g = (p: number[]) => [tx * ext + (p[0] as number), ty * ext + (p[1] as number)];
  const lines: TileRoads['lines'] = [];
  for (const f of t?.features ?? []) {
    if (f.type !== 2) continue;
    const cls = String(f.tags.class ?? '');
    if (!ROADS[cls]) continue;
    if (f.tags.access === 'no' || f.tags.brunnel === 'ford') continue;
    const ow = Number(f.tags.oneway ?? 0);
    for (const l of f.geom) if (l.length > 1) lines.push({ cls, oneway: ow, pts: l.map(g) });
  }
  const names: TileRoads['names'] = [];
  for (const f of tile.transportation_name?.features ?? []) {
    const name = String(f.tags['name:pt'] ?? f.tags.name ?? '');
    if (!name || f.type !== 2) continue;
    for (const l of f.geom) if (l.length > 1) names.push({ name, pts: l.map(g) });
  }
  return { ext, lines, names };
}

interface Seg {
  a: number;
  b: number;
  cls: string;
  /** 0 = mão dupla; 1 = só de a para b. */
  dir: number;
}

class Graph {
  ext: number;
  gx: number[] = [];
  gy: number[] = [];
  ll: number[][] = [];
  ids = new Map<number, number>();
  segs: Seg[] = [];
  seen = new Set<string>();
  grid = new Map<number, number[]>();
  cell: number;
  names: { name: string; a: number[]; b: number[] }[] = [];
  nameGrid = new Map<number, number[]>();
  // Lista de adjacência (montada no fim).
  head: number[] = [];
  next: number[] = [];
  to: number[] = [];
  cost: number[] = [];
  len: number[] = [];
  secs: number[] = [];
  cls: string[] = [];

  constructor(ext: number) {
    this.ext = ext;
    // ~35 m por célula (no nível 14 com extent 4096, 1 unidade ≈ 0,55 m).
    this.cell = Math.round((64 * ext) / 4096);
  }

  node(x: number, y: number): number {
    const key = x * 67108864 + y;
    let id = this.ids.get(key);
    if (id === undefined) {
      id = this.gx.length;
      this.ids.set(key, id);
      this.gx.push(x);
      this.gy.push(y);
      this.ll.push(toLonLat(x, y, this.ext));
    }
    return id;
  }

  cellKey(cx: number, cy: number) {
    return cx * 1048576 + cy;
  }

  index(i: number) {
    const s = this.segs[i] as Seg;
    const x0 = Math.floor(Math.min(this.gx[s.a] as number, this.gx[s.b] as number) / this.cell);
    const x1 = Math.floor(Math.max(this.gx[s.a] as number, this.gx[s.b] as number) / this.cell);
    const y0 = Math.floor(Math.min(this.gy[s.a] as number, this.gy[s.b] as number) / this.cell);
    const y1 = Math.floor(Math.max(this.gy[s.a] as number, this.gy[s.b] as number) / this.cell);
    for (let cx = x0; cx <= x1; cx++)
      for (let cy = y0; cy <= y1; cy++) {
        const k = this.cellKey(cx, cy);
        const list = this.grid.get(k);
        if (list) list.push(i);
        else this.grid.set(k, [i]);
      }
  }

  addSeg(a: number, b: number, cls: string, dir: number) {
    if (a === b) return;
    const key = a < b ? `${a}:${b}` : `${b}:${a}`;
    if (this.seen.has(key)) return;
    this.seen.add(key);
    this.segs.push({ a, b, cls, dir });
    this.index(this.segs.length - 1);
  }

  addTile(t: TileRoads) {
    for (const l of t.lines) {
      const pts = l.oneway === -1 ? l.pts.slice().reverse() : l.pts;
      let prev = this.node(pts[0]?.[0] as number, pts[0]?.[1] as number);
      for (let i = 1; i < pts.length; i++) {
        const cur = this.node(pts[i]?.[0] as number, pts[i]?.[1] as number);
        this.addSeg(prev, cur, l.cls, l.oneway ? 1 : 0);
        prev = cur;
      }
    }
    for (const n of t.names)
      for (let i = 1; i < n.pts.length; i++) {
        const a = n.pts[i - 1] as number[];
        const b = n.pts[i] as number[];
        const idx = this.names.length;
        this.names.push({ name: n.name, a, b });
        // Em todas as células que o trecho atravessa (trechos longos e retos).
        const x0 = Math.floor(Math.min(a[0] as number, b[0] as number) / this.cell);
        const x1 = Math.floor(Math.max(a[0] as number, b[0] as number) / this.cell);
        const y0 = Math.floor(Math.min(a[1] as number, b[1] as number) / this.cell);
        const y1 = Math.floor(Math.max(a[1] as number, b[1] as number) / this.cell);
        for (let cx = x0; cx <= x1; cx++)
          for (let cy = y0; cy <= y1; cy++) {
            const k = this.cellKey(cx, cy);
            const list = this.nameGrid.get(k);
            if (list) list.push(idx);
            else this.nameGrid.set(k, [idx]);
          }
      }
  }

  /** Segmento mais perto de (x, y) até `max` unidades: índice, ponto projetado e distância. */
  nearestSeg(x: number, y: number, max: number, skipNode = -1) {
    let best = { i: -1, px: 0, py: 0, d: max };
    const r = Math.ceil(max / this.cell);
    const cx = Math.floor(x / this.cell);
    const cy = Math.floor(y / this.cell);
    for (let dx = -r; dx <= r; dx++)
      for (let dy = -r; dy <= r; dy++) {
        const list = this.grid.get(this.cellKey(cx + dx, cy + dy));
        if (!list) continue;
        for (const i of list) {
          const s = this.segs[i] as Seg;
          if (s.a === skipNode || s.b === skipNode) continue;
          const ax = this.gx[s.a] as number;
          const ay = this.gy[s.a] as number;
          const vx = (this.gx[s.b] as number) - ax;
          const vy = (this.gy[s.b] as number) - ay;
          const l2 = vx * vx + vy * vy;
          const t = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / l2)) : 0;
          const px = ax + t * vx;
          const py = ay + t * vy;
          const d = Math.hypot(x - px, y - py);
          if (d < best.d) best = { i, px, py, d };
        }
      }
    return best;
  }

  /** Divide o segmento `i` no ponto (px, py) e devolve o nó novo (ou a ponta, se bem perto). */
  split(i: number, px: number, py: number): number {
    const s = this.segs[i] as Seg;
    const x = Math.round(px);
    const y = Math.round(py);
    if (x === this.gx[s.a] && y === this.gy[s.a]) return s.a;
    if (x === this.gx[s.b] && y === this.gy[s.b]) return s.b;
    const p = this.node(x, y);
    const b = s.b;
    s.b = p;
    this.segs.push({ a: p, b, cls: s.cls, dir: s.dir });
    this.index(this.segs.length - 1);
    return p;
  }

  /**
   * Pontas soltas (ruas que terminam sem tocar outra) a poucos metros de uma rua: liga as
   * duas. Acontece quando o bloco simplifica a linha e tira o ponto do cruzamento.
   */
  repair() {
    const deg = new Array<number>(this.gx.length).fill(0);
    for (const s of this.segs) {
      deg[s.a] = (deg[s.a] as number) + 1;
      deg[s.b] = (deg[s.b] as number) + 1;
    }
    const tol = (8 * this.ext) / 4096;
    const count = this.segs.length;
    for (let n = 0; n < deg.length; n++) {
      if (deg[n] !== 1) continue;
      const best = this.nearestSeg(this.gx[n] as number, this.gy[n] as number, tol, n);
      if (best.i < 0 || best.i >= count) continue;
      const p = this.split(best.i, best.px, best.py);
      if (p !== n) this.addSeg(n, p, (this.segs[best.i] as Seg).cls, 0);
    }
  }

  /** Liga um ponto qualquer à rua mais perto (até ~600 m). */
  snap(lon: number, lat: number): number {
    const w = N * this.ext;
    const x = ((lon + 180) / 360) * w;
    const s = Math.sin((lat * Math.PI) / 180);
    const y = (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * w;
    for (const max of [60, 300, 1100]) {
      const best = this.nearestSeg(x, y, (max * this.ext) / 4096);
      if (best.i >= 0) return this.split(best.i, best.px, best.py);
    }
    return -1;
  }

  build() {
    const n = this.gx.length;
    this.head = new Array<number>(n).fill(-1);
    const add = (a: number, b: number, s: Seg) => {
      const [w, kmh] = ROADS[s.cls] ?? [1, 25];
      const d = meters(this.ll[a] as number[], this.ll[b] as number[]);
      this.to.push(b);
      this.len.push(d);
      this.cost.push(d * w);
      this.secs.push(d / ((kmh * 1000) / 3600));
      this.cls.push(s.cls);
      this.next.push(this.head[a] as number);
      this.head[a] = this.to.length - 1;
    };
    for (const s of this.segs) {
      add(s.a, s.b, s);
      if (!s.dir) add(s.b, s.a, s);
    }
  }

  degree(n: number): number {
    let d = 0;
    for (let e = this.head[n] as number; e >= 0; e = this.next[e] as number) d++;
    return d;
  }

  /** A* (o custo é a distância com peso por tipo de via). Devolve as arestas do caminho. */
  path(from: number, to: number): number[] | null {
    if (from === to) return [];
    const n = this.gx.length;
    const g = new Float64Array(n).fill(Number.POSITIVE_INFINITY);
    const via = new Int32Array(n).fill(-1);
    const done = new Uint8Array(n);
    const goal = this.ll[to] as number[];
    const h = (i: number) => meters(this.ll[i] as number[], goal);
    // Fila de prioridade (heap binário).
    const heapN: number[] = [];
    const heapF: number[] = [];
    const push = (node: number, f: number) => {
      heapN.push(node);
      heapF.push(f);
      let i = heapN.length - 1;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if ((heapF[p] as number) <= f) break;
        heapN[i] = heapN[p] as number;
        heapF[i] = heapF[p] as number;
        i = p;
      }
      heapN[i] = node;
      heapF[i] = f;
    };
    const pop = () => {
      const top = heapN[0] as number;
      const lastN = heapN.pop() as number;
      const lastF = heapF.pop() as number;
      if (heapN.length) {
        let i = 0;
        for (;;) {
          const l = 2 * i + 1;
          if (l >= heapN.length) break;
          const r = l + 1;
          const c = r < heapN.length && (heapF[r] as number) < (heapF[l] as number) ? r : l;
          if ((heapF[c] as number) >= lastF) break;
          heapN[i] = heapN[c] as number;
          heapF[i] = heapF[c] as number;
          i = c;
        }
        heapN[i] = lastN;
        heapF[i] = lastF;
      }
      return top;
    };
    g[from] = 0;
    push(from, h(from));
    while (heapN.length) {
      const u = pop();
      if (done[u]) continue;
      done[u] = 1;
      if (u === to) break;
      for (let e = this.head[u] as number; e >= 0; e = this.next[e] as number) {
        const v = this.to[e] as number;
        const ng = (g[u] as number) + (this.cost[e] as number);
        if (ng < (g[v] as number)) {
          g[v] = ng;
          via[v] = e;
          push(v, ng + h(v));
        }
      }
    }
    if (!done[to]) return null;
    const edges: number[] = [];
    let cur = to;
    while (cur !== from) {
      const e = via[cur] as number;
      if (e < 0) return null;
      edges.push(e);
      cur = this.edgeFrom(e);
    }
    return edges.reverse();
  }

  private fromCache: Int32Array | null = null;
  edgeFrom(e: number): number {
    if (!this.fromCache) {
      this.fromCache = new Int32Array(this.to.length);
      for (let n = 0; n < this.head.length; n++)
        for (let k = this.head[n] as number; k >= 0; k = this.next[k] as number)
          this.fromCache[k] = n;
    }
    return this.fromCache[e] as number;
  }

  /** Nome da rua de um trecho (camada de nomes, mesmo sentido, até ~15 m). */
  nameAt(a: number, b: number): string {
    const ax = this.gx[a] as number;
    const ay = this.gy[a] as number;
    const bx = this.gx[b] as number;
    const by = this.gy[b] as number;
    const mx = (ax + bx) / 2;
    const my = (ay + by) / 2;
    const vx = bx - ax;
    const vy = by - ay;
    const vl = Math.hypot(vx, vy) || 1;
    const max = (28 * this.ext) / 4096;
    let best = { name: '', d: max };
    const cx = Math.floor(mx / this.cell);
    const cy = Math.floor(my / this.cell);
    for (let dx = -1; dx <= 1; dx++)
      for (let dy = -1; dy <= 1; dy++) {
        for (const i of this.nameGrid.get(this.cellKey(cx + dx, cy + dy)) ?? []) {
          const n = this.names[i] as { name: string; a: number[]; b: number[] };
          const sx = (n.b[0] as number) - (n.a[0] as number);
          const sy = (n.b[1] as number) - (n.a[1] as number);
          const sl = Math.hypot(sx, sy) || 1;
          if (Math.abs((sx * vx + sy * vy) / (sl * vl)) < 0.8) continue;
          const t = Math.max(
            0,
            Math.min(
              1,
              ((mx - (n.a[0] as number)) * sx + (my - (n.a[1] as number)) * sy) / (sl * sl),
            ),
          );
          const d = Math.hypot(
            mx - ((n.a[0] as number) + t * sx),
            my - ((n.a[1] as number) + t * sy),
          );
          if (d < best.d) best = { name: n.name, d };
        }
      }
    return best.name;
  }
}

// ─── Rota ───────────────────────────────────────────────────────────────────────────────

export interface EngineStep {
  instruction: string;
  type: number;
  name: string;
  distanceMeters: number;
  from: number;
  to: number;
}
export interface EngineRoute {
  /** [lon, lat] */
  path: number[][];
  durationSeconds: number;
  distanceMeters: number;
  steps: EngineStep[];
}

const FEM =
  /^(rua|avenida|av\.?|praça|estrada|rodovia|alameda|travessa|via|ladeira|marginal|viela|passagem|servidão)\b/i;
const MASC =
  /^(viaduto|largo|acesso|anel|contorno|beco|caminho|parque|túnel|tunel|complexo|elevado)\b/i;
const onto = (name: string) => (FEM.test(name) ? 'na' : MASC.test(name) ? 'no' : 'em');
const along = (name: string) => (FEM.test(name) ? 'pela' : MASC.test(name) ? 'pelo' : 'por');

const TURN: Record<number, string> = {
  0: 'Vire à esquerda',
  1: 'Vire à direita',
  2: 'Vire acentuadamente à esquerda',
  3: 'Vire acentuadamente à direita',
  4: 'Vire levemente à esquerda',
  5: 'Vire levemente à direita',
  6: 'Siga em frente',
};

function turnType(delta: number): number {
  const a = Math.abs(delta);
  if (a < 20) return 6;
  if (a < 45) return delta < 0 ? 4 : 5;
  if (a < 135) return delta < 0 ? 0 : 1;
  return delta < 0 ? 2 : 3;
}

/** Ponto a `dist` metros antes (dir = -1) ou depois (dir = 1) do índice `i` na linha. */
function pointAway(path: number[][], i: number, dist: number, dir: 1 | -1): number[] {
  let acc = 0;
  let j = i;
  while (j + dir >= 0 && j + dir < path.length) {
    acc += meters(path[j] as number[], path[j + dir] as number[]);
    j += dir;
    if (acc >= dist) break;
  }
  return path[j] as number[];
}

/**
 * Rota pelas paradas, na ordem dada. `tiles` = os blocos já lidos (o motor escolhe quais
 * ler com {@link corridorTiles}). Devolve `null` se não houver caminho com esses blocos.
 */
export function routeThrough(points: number[][], tiles: TileRoads[]): EngineRoute | null {
  if (points.length < 2 || !tiles.length) return null;
  const g = new Graph(tiles[0]?.ext ?? 4096);
  for (const t of tiles) g.addTile(t);
  g.repair();
  const snapped = points.map((p) => g.snap(p[0] as number, p[1] as number));
  if (snapped.some((s) => s < 0)) return null;
  g.build();

  const path: number[][] = [];
  const segName: string[] = [];
  const nodes: number[] = [];
  const legEnds: number[] = [];
  let secs = 0;
  let dist = 0;
  for (let k = 1; k < snapped.length; k++) {
    const edges = g.path(snapped[k - 1] as number, snapped[k] as number);
    if (!edges) return null;
    if (!nodes.length) nodes.push(snapped[0] as number);
    for (const e of edges) {
      nodes.push(g.to[e] as number);
      secs += g.secs[e] as number;
      dist += g.len[e] as number;
    }
    legEnds.push(nodes.length - 1);
  }
  for (const n of nodes) path.push(g.ll[n] as number[]);
  for (let i = 1; i < nodes.length; i++)
    segName.push(g.nameAt(nodes[i - 1] as number, nodes[i] as number));
  // Trechos sem nome herdam o nome de antes (pedaço curto entre dois blocos, por exemplo).
  for (let i = 1; i < segName.length; i++) if (!segName[i]) segName[i] = segName[i - 1] as string;
  for (let i = segName.length - 2; i >= 0; i--)
    if (!segName[i]) segName[i] = segName[i + 1] as string;

  const steps: EngineStep[] = [];
  const cum = [0];
  for (let i = 1; i < path.length; i++)
    cum.push((cum[i - 1] as number) + meters(path[i - 1] as number[], path[i] as number[]));
  let legStart = 0;
  for (const legEnd of legEnds) {
    const first = segName[legStart] ?? '';
    steps.push({
      instruction: first ? `Siga ${along(first)} ${first}` : 'Siga em frente',
      type: 11,
      name: first,
      distanceMeters: 0,
      from: legStart,
      to: legStart,
    });
    let lastAt = legStart;
    let curName = first;
    for (let i = legStart + 1; i < legEnd; i++) {
      const name = segName[i] ?? '';
      const before = pointAway(path, i, 20, -1);
      const after = pointAway(path, i, 20, 1);
      let delta = bearing(path[i] as number[], after) - bearing(before, path[i] as number[]);
      while (delta > 180) delta -= 360;
      while (delta < -180) delta += 360;
      const type = turnType(delta);
      const renamed = !!name && name !== curName;
      const junction = g.degree(nodes[i] as number) > 2;
      const turned = type !== 6 && junction && Math.abs(delta) >= 45;
      if (!renamed && !turned) continue;
      if ((cum[i] as number) - (cum[lastAt] as number) < 15 && steps.length) {
        // Duas manobras grudadas: fica a segunda (o nome novo).
        const prev = steps[steps.length - 1] as EngineStep;
        if (prev.type !== 11) steps.pop();
      }
      const verb = TURN[type] as string;
      steps.push({
        instruction: name ? `${verb} ${onto(name)} ${name}` : verb,
        type,
        name,
        distanceMeters: 0,
        from: i,
        to: i,
      });
      lastAt = i;
      curName = name;
    }
    steps.push({
      instruction: 'Você chegou ao destino',
      type: 10,
      name: '',
      distanceMeters: 0,
      from: legEnd,
      to: legEnd,
    });
    legStart = legEnd;
  }
  for (let s = 0; s < steps.length; s++) {
    const st = steps[s] as EngineStep;
    const nx = steps[s + 1];
    st.to = nx ? nx.from : st.from;
    st.distanceMeters = (cum[st.to] as number) - (cum[st.from] as number);
  }
  return { path, durationSeconds: secs, distanceMeters: dist, steps };
}

/**
 * Blocos (nível 14) num corredor em volta da linha reta entre as paradas: `widthKm` para
 * cada lado, mais um círculo de 2 km em volta de cada parada.
 */
export function corridorTiles(points: number[][], widthKm: number): [number, number][] {
  const set = new Map<string, [number, number]>();
  const add = (x: number, y: number) => set.set(`${x}/${y}`, [x, y]);
  const tileKm = (lat: number) => (40075 * Math.cos((lat * Math.PI) / 180)) / N;
  for (let k = 1; k < points.length; k++) {
    const a = points[k - 1] as number[];
    const b = points[k] as number[];
    const [ax, ay] = tileOf(a[0] as number, a[1] as number);
    const [bx, by] = tileOf(b[0] as number, b[1] as number);
    const km = tileKm(a[1] as number);
    const w = Math.ceil(widthKm / km);
    const near = Math.ceil(2 / km);
    const vx = bx - ax;
    const vy = by - ay;
    const l2 = vx * vx + vy * vy;
    for (let x = Math.min(ax, bx) - w; x <= Math.max(ax, bx) + w; x++)
      for (let y = Math.min(ay, by) - w; y <= Math.max(ay, by) + w; y++) {
        const t = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / l2)) : 0;
        const d = Math.hypot(x - (ax + t * vx), y - (ay + t * vy));
        const de = Math.min(Math.hypot(x - ax, y - ay), Math.hypot(x - bx, y - by));
        if (d <= w || de <= near) add(x, y);
      }
  }
  return [...set.values()];
}

// ─── Índice da busca ────────────────────────────────────────────────────────────────────

/** Item do índice: [nome, tipo (0 rua, 1 lugar, 2 bairro/cidade), lon, lat, região]. */
export type IndexItem = [string, number, number, number, string];

export class IndexBuilder {
  private streets = new Map<string, IndexItem>();
  private pois = new Map<string, IndexItem>();
  private places: { name: string; cls: string; lon: number; lat: number }[] = [];

  add(tile: Record<string, MvtLayer>, tx: number, ty: number) {
    const conv = (l: MvtLayer, p: number[]) =>
      toLonLat(tx * l.extent + (p[0] as number), ty * l.extent + (p[1] as number), l.extent);
    const tn = tile.transportation_name;
    for (const f of tn?.features ?? []) {
      const name = String(f.tags['name:pt'] ?? f.tags.name ?? '');
      const line = f.geom[0];
      if (!name || !line?.length || !tn) continue;
      const [lon, lat] = conv(tn, line[Math.floor(line.length / 2)] as number[]);
      // Uma entrada por rua a cada ~1,5 km (a mesma rua em bairros diferentes aparece).
      const key = `${name}|${Math.round(lon * 70)}|${Math.round(lat * 70)}`;
      if (!this.streets.has(key)) this.streets.set(key, [name, 0, lon, lat, '']);
    }
    const poi = tile.poi;
    for (const f of poi?.features ?? []) {
      const name = String(f.tags['name:pt'] ?? f.tags.name ?? '');
      const pt = f.geom[0]?.[0];
      if (!name || !pt || !poi) continue;
      const [lon, lat] = conv(poi, pt);
      const key = `${name}|${Math.round(lon * 300)}|${Math.round(lat * 300)}`;
      if (!this.pois.has(key)) this.pois.set(key, [name, 1, lon, lat, '']);
    }
    const place = tile.place;
    for (const f of place?.features ?? []) {
      const name = String(f.tags['name:pt'] ?? f.tags.name ?? '');
      const pt = f.geom[0]?.[0];
      if (!name || !pt || !place) continue;
      const [lon, lat] = conv(place, pt);
      if (!this.places.some((p) => p.name === name && Math.abs(p.lon - lon) < 0.01))
        this.places.push({ name, cls: String(f.tags.class ?? ''), lon, lat });
    }
  }

  /** Lista final, com o bairro e a cidade mais perto de cada item. */
  finish(): IndexItem[] {
    const towns = this.places.filter((p) => /city|town|village|municipality/.test(p.cls));
    const hoods = this.places.filter((p) => /suburb|neighbourhood|quarter|hamlet/.test(p.cls));
    const nearest = (list: typeof towns, lon: number, lat: number, maxKm: number) => {
      let best = '';
      let d = maxKm;
      for (const p of list) {
        const km = meters([lon, lat], [p.lon, p.lat]) / 1000;
        if (km < d) {
          d = km;
          best = p.name;
        }
      }
      return best;
    };
    const round = (n: number) => Math.round(n * 1e5) / 1e5;
    const out: IndexItem[] = [];
    const region = (lon: number, lat: number) =>
      [nearest(hoods, lon, lat, 3), nearest(towns, lon, lat, 25)].filter(Boolean).join(', ');
    for (const it of [...this.streets.values(), ...this.pois.values()])
      out.push([it[0], it[1], round(it[2]), round(it[3]), region(it[2], it[3])]);
    for (const p of this.places)
      out.push([
        p.name,
        2,
        round(p.lon),
        round(p.lat),
        /city|town|village|municipality/.test(p.cls) ? '' : nearest(towns, p.lon, p.lat, 25),
      ]);
    return out;
  }
}
