import { describe, expect, it } from 'vitest';
import { regionTiles, tileName } from './tiles';

describe('regionTiles', () => {
  it('começa pelos níveis baixos e cobre o raio pedido', () => {
    const list = regionTiles([-47.06, -22.9], 50);
    expect(list[0]).toEqual([0, 0, 0]);
    const z14 = list.filter(([z]) => z === 14);
    // ~100 km de lado / ~2,25 km por bloco ≈ 45 blocos por lado.
    expect(z14.length).toBeGreaterThan(40 * 40);
    expect(z14.length).toBeLessThan(50 * 50);
  });
  it('nomeia os arquivos', () => {
    expect(tileName(14, 6070, 9290)).toBe('14-6070-9290.pbf');
  });
});
