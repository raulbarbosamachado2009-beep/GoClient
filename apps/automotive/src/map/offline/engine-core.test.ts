import { describe, expect, it } from 'vitest';
import {
  corridorTiles,
  decodeMvt,
  IndexBuilder,
  routeThrough,
  tileOf,
  tileRoads,
} from './engine-core';

// ─── Um codificador mínimo de MVT, só para montar blocos de teste ───────────────────────
function varint(n: number, out: number[]) {
  let v = n;
  while (v >= 0x80) {
    out.push((v & 0x7f) | 0x80);
    v = Math.floor(v / 128);
  }
  out.push(v);
}
function bytes(field: number, payload: number[], out: number[]) {
  varint((field << 3) | 2, out);
  varint(payload.length, out);
  out.push(...payload);
}
function str(field: number, s: string, out: number[]) {
  bytes(field, [...new TextEncoder().encode(s)], out);
}
const zig = (n: number) => (n << 1) ^ (n >> 31);

type Feat = { tags: Record<string, string | number>; line?: number[][]; point?: number[] };
function layer(name: string, feats: Feat[]): number[] {
  const keys: string[] = [];
  const vals: (string | number)[] = [];
  const out: number[] = [];
  varint((15 << 3) | 0, out);
  varint(2, out);
  str(1, name, out);
  for (const f of feats) {
    const tags: number[] = [];
    for (const [k, v] of Object.entries(f.tags)) {
      let ki = keys.indexOf(k);
      if (ki < 0) ki = keys.push(k) - 1;
      let vi = vals.indexOf(v);
      if (vi < 0) vi = vals.push(v) - 1;
      tags.push(ki, vi);
    }
    const geom: number[] = [];
    let x = 0;
    let y = 0;
    const pts = f.line ?? [f.point as number[]];
    pts.forEach((p, i) => {
      if (i === 0) geom.push((1 & 7) | (1 << 3));
      if (i === 1) geom.push((2 & 7) | ((pts.length - 1) << 3));
      geom.push(zig((p[0] as number) - x), zig((p[1] as number) - y));
      x = p[0] as number;
      y = p[1] as number;
    });
    const fb: number[] = [];
    const t: number[] = [];
    for (const n of tags) varint(n, t);
    bytes(2, t, fb);
    varint((3 << 3) | 0, fb);
    varint(f.line ? 2 : 1, fb);
    const g: number[] = [];
    for (const n of geom) varint(n, g);
    bytes(4, g, fb);
    bytes(2, fb, out);
  }
  for (const k of keys) str(3, k, out);
  for (const v of vals) {
    const vb: number[] = [];
    if (typeof v === 'string') str(1, v, vb);
    else {
      varint((6 << 3) | 0, vb);
      varint(zig(v), vb);
    }
    bytes(4, vb, out);
  }
  varint((5 << 3) | 0, out);
  varint(4096, out);
  return out;
}
function tile(layers: [string, Feat[]][]): Uint8Array {
  const out: number[] = [];
  for (const [n, f] of layers) bytes(3, layer(n, f), out);
  return new Uint8Array(out);
}

// Quarteirão de teste: Rua A (horizontal, y=1000), Rua B (vertical, x=2000) que só toca a
// Rua A no meio de um trecho reto (o ponto do cruzamento foi tirado do bloco) e Rua C de mão
// única (y=3000, só da direita para a esquerda).
const T = tile([
  [
    'transportation',
    [
      {
        tags: { class: 'minor' },
        line: [
          [500, 1000],
          [3500, 1000],
        ],
      },
      {
        tags: { class: 'minor' },
        line: [
          [2000, 1001],
          [2000, 3000],
        ],
      },
      {
        tags: { class: 'minor', oneway: 1 },
        line: [
          [3500, 3000],
          [500, 3000],
        ],
      },
      {
        tags: { class: 'minor' },
        line: [
          [3500, 1000],
          [3500, 3000],
        ],
      },
      {
        tags: { class: 'path' },
        line: [
          [500, 1000],
          [500, 3000],
        ],
      },
    ],
  ],
  [
    'transportation_name',
    [
      {
        tags: { name: 'Rua A', class: 'minor' },
        line: [
          [500, 1000],
          [3500, 1000],
        ],
      },
      {
        tags: { name: 'Rua B', class: 'minor' },
        line: [
          [2000, 1001],
          [2000, 3000],
        ],
      },
      {
        tags: { name: 'Avenida C', class: 'minor' },
        line: [
          [3500, 3000],
          [500, 3000],
        ],
      },
    ],
  ],
  ['poi', [{ tags: { name: 'Padaria Central', class: 'bakery' }, point: [2100, 1100] }]],
  ['place', [{ tags: { name: 'Centro', class: 'suburb' }, point: [2000, 2000] }]],
]);
const TX = 6070;
const TY = 9290;
const ll = (x: number, y: number) => {
  const w = 2 ** 14 * 4096;
  const lon = ((TX * 4096 + x) / w) * 360 - 180;
  const n = Math.PI - (2 * Math.PI * (TY * 4096 + y)) / w;
  return [lon, (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)))];
};

describe('decodeMvt', () => {
  it('lê camadas, propriedades e linhas', () => {
    const d = decodeMvt(T);
    expect(Object.keys(d)).toContain('transportation');
    const f = d.transportation?.features[2];
    expect(f?.tags).toEqual({ class: 'minor', oneway: 1 });
    expect(f?.geom[0]).toEqual([
      [3500, 3000],
      [500, 3000],
    ]);
    expect(d.poi?.features[0]?.tags.name).toBe('Padaria Central');
  });
  it('pula as camadas que não foram pedidas', () => {
    expect(Object.keys(decodeMvt(T, ['poi']))).toEqual(['poi']);
  });
});

describe('routeThrough', () => {
  const roads = [tileRoads(decodeMvt(T), TX, TY)];
  it('liga a rua que só encosta na outra e dá as manobras com o nome', () => {
    const r = routeThrough([ll(600, 1000), ll(2000, 2900)], roads);
    expect(r).not.toBeNull();
    const types = r?.steps.map((s) => s.type);
    expect(types?.[0]).toBe(11);
    expect(types?.[types.length - 1]).toBe(10);
    expect(r?.steps.some((s) => s.instruction === 'Vire à direita na Rua B')).toBe(true);
    expect(r?.steps[0]?.instruction).toBe('Siga pela Rua A');
  });
  it('respeita a mão única (dá a volta em vez de entrar na contramão)', () => {
    // De (3400, 3000) para (600, 3000): a Avenida C vai nesse sentido → caminho direto.
    const ok = routeThrough([ll(3400, 3000), ll(600, 3000)], roads);
    expect(ok?.distanceMeters).toBeLessThan(ok ? 3000 * 0.6 : 0);
    // No sentido contrário, a avenida não serve: o caminho é bem mais longo.
    const back = routeThrough([ll(2100, 3000), ll(3400, 3000)], roads);
    expect(back).not.toBeNull();
    expect(back?.distanceMeters).toBeGreaterThan(1300 * 0.55 * 2);
  });
  it('não usa trilha de pedestre', () => {
    const r = routeThrough([ll(600, 1000), ll(600, 2950)], roads);
    // A trilha (x=500) ligaria direto; sem ela, o carro vai pela Rua B ou pela Avenida C.
    expect(r?.distanceMeters ?? 0).toBeGreaterThan(2000 * 0.55);
  });
  it('várias paradas: uma chegada por parada', () => {
    const r = routeThrough([ll(600, 1000), ll(2000, 2000), ll(3500, 2000)], roads);
    expect(r?.steps.filter((s) => s.type === 10)).toHaveLength(2);
  });
});

describe('corridorTiles', () => {
  it('cobre as duas pontas', () => {
    const a = [-47.06, -22.9];
    const b = [-47.0, -22.85];
    const tiles = corridorTiles([a, b], 1).map(([x, y]) => `${x}/${y}`);
    expect(tiles).toContain(tileOf(a[0] as number, a[1] as number).join('/'));
    expect(tiles).toContain(tileOf(b[0] as number, b[1] as number).join('/'));
  });
});

describe('IndexBuilder', () => {
  it('junta ruas, lugares e bairros, com a região', () => {
    const b = new IndexBuilder();
    b.add(decodeMvt(T), TX, TY);
    const items = b.finish();
    const padaria = items.find((i) => i[0] === 'Padaria Central');
    expect(padaria?.[1]).toBe(1);
    expect(padaria?.[4]).toBe('Centro');
    expect(items.find((i) => i[0] === 'Rua B')?.[1]).toBe(0);
    expect(items.find((i) => i[0] === 'Centro')?.[1]).toBe(2);
  });
});
