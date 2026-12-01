import { describe, expect, it, vi } from 'vitest';

vi.mock('expo-file-system', () => ({ File: class {}, Paths: {}, Directory: class {} }));
vi.mock('./engine-host', () => ({ engineCall: vi.fn() }));
vi.mock('./pack', () => ({ offlinePack: () => null }));

import type { IndexItem } from './engine-core';
import { rankOffline } from './search';

const items: IndexItem[] = [
  ['Rua Papa Gregório Magno', 0, -47.07, -22.88, 'Jardim Novo Campos Elíseos, Campinas'],
  ['Rua Papa Gregório Magno', 0, -46.6, -23.5, 'Mooca, São Paulo'],
  ['Padaria Papa Pão', 1, -47.06, -22.9, 'Centro, Campinas'],
  ['Jardim Paulicéia', 2, -47.05, -22.95, 'Campinas'],
];
const names = items.map((i) => i[0].normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase());

describe('rankOffline', () => {
  it('acha sem acento e sem "rua", o mais perto primeiro', () => {
    const r = rankOffline(items, names, 'rua papa gregorio', {
      latitude: -22.9,
      longitude: -47.06,
    });
    expect(r[0]?.label).toBe('Rua Papa Gregório Magno, Jardim Novo Campos Elíseos, Campinas');
    expect(r).toHaveLength(2);
  });
  it('todas as palavras precisam aparecer', () => {
    expect(rankOffline(items, names, 'papa pao', null).map((h) => h.label)).toEqual([
      'Padaria Papa Pão, Centro, Campinas',
    ]);
  });
  it('texto vazio não devolve nada', () => {
    expect(rankOffline(items, names, '  ', null)).toEqual([]);
  });
});
