import { describe, expect, it } from 'vitest';
import {
  addFavorite,
  editRecent,
  filterQuick,
  locationShareText,
  mapsLink,
  placeId,
  placeShareText,
  pushRecent,
  regionTags,
  removeRecent,
  type SavedPlace,
} from './places-model';

const p = (title: string, address = 'Rua A, 1'): SavedPlace => ({
  id: placeId({ title, address, kind: 'client' }),
  title,
  address,
  kind: 'client',
});

describe('recentes', () => {
  it('põe no topo sem repetir (mesmo nome e endereço, com ou sem acento)', () => {
    const list = [p('Ateliê Prado'), p('Boutique')];
    const out = pushRecent(list, { ...p('Atelie Prado'), id: 'outro' });
    expect(out.map((x) => x.title)).toEqual(['Atelie Prado', 'Boutique']);
  });

  it('corta no limite', () => {
    let list: SavedPlace[] = [];
    for (let i = 0; i < 12; i++) list = pushRecent(list, p(`Loja ${i}`), 8);
    expect(list).toHaveLength(8);
    expect(list[0]?.title).toBe('Loja 11');
  });

  it('edita nome e endereço; vazio mantém o antigo', () => {
    const a = p('Boutique');
    const out = editRecent([a], a.id, { title: '  Boutique Centro ', address: ' ' });
    expect(out[0]).toMatchObject({ title: 'Boutique Centro', address: 'Rua A, 1' });
  });

  it('apaga', () => {
    const a = p('A');
    const b = p('B');
    expect(removeRecent([a, b], a.id)).toEqual([b]);
  });
});

describe('compartilhar', () => {
  it('link do mapa com coordenadas ou endereço', () => {
    expect(mapsLink({ lat: -22.9, lng: -47.06 })).toBe(
      'https://maps.google.com/?q=-22.900000,-47.060000',
    );
    expect(mapsLink('Rua A, 1')).toBe('https://maps.google.com/?q=Rua%20A%2C%201');
  });

  it('texto do local e da localização atual', () => {
    expect(placeShareText({ title: 'Casa', address: 'Rua A, 1' })).toContain('Casa\nRua A, 1');
    expect(locationShareText({ lat: 1, lng: 2 })).toContain('q=1.000000,2.000000');
    expect(locationShareText(null)).toBe('📍 Minha localização');
  });
});

describe('lista rápida de clientes', () => {
  it('tags por quantidade, sem vazias nem "Todas"', () => {
    expect(regionTags(['Centro', 'Cambuí', 'centro', '', null, 'Todas', 'Taquaral'])).toEqual([
      'Centro',
      'Cambuí',
      'Taquaral',
    ]);
  });

  it('filtra por tag e texto', () => {
    const rows = [
      { title: 'Ateliê Prado', sub: 'Rua X', tag: 'Centro' },
      { title: 'Menezes', sub: 'Av. Brasil', tag: 'Zona Sul' },
    ];
    expect(filterQuick(rows, 'centro', '').map((r) => r.title)).toEqual(['Ateliê Prado']);
    expect(filterQuick(rows, null, 'brasil').map((r) => r.title)).toEqual(['Menezes']);
    expect(filterQuick(rows, 'Zona Sul', 'atelie')).toEqual([]);
  });
});

describe('addFavorite', () => {
  const p = { title: ' Academia ', address: ' Rua A, 10 ' };
  it('guarda nome e endereço sem espaços sobrando', () => {
    const r = addFavorite([], p, 'fav:1');
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ id: 'fav:1', title: 'Academia', address: 'Rua A, 10' });
  });
  it('ignora favorito sem nome ou sem endereço', () => {
    expect(addFavorite([], { title: '', address: 'Rua A' }, 'fav:1')).toEqual([]);
    expect(addFavorite([], { title: 'X', address: '  ' }, 'fav:1')).toEqual([]);
  });
  it('respeita o limite', () => {
    const cheio = addFavorite([], p, 'fav:1', 1);
    expect(addFavorite(cheio, p, 'fav:2', 1)).toBe(cheio);
  });
});
