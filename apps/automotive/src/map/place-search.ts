import { useEffect, useState } from 'react';
import { MAPS_ENABLED } from '../integrations/env';
import { searchPlaces } from './routing';
import { getLastPosition } from './use-live-map';

/**
 * Lugares na busca do Mapa (pedido do usuário de 01/12/2026): além dos clientes, a busca acha
 * ruas, bairros, cidades e estabelecimentos, e dá para ir até eles. Os resultados aparecem
 * separados em "Clientes" e "Lugares".
 *
 * No app, os lugares vêm do OpenRouteService (o mesmo `searchPlaces` que o Lucas usa), perto
 * da posição do carro. A busca espera a pessoa parar de digitar (~0,5 s) e só procura com 3
 * letras ou mais, para não gastar a cota diária a cada tecla.
 */
export interface PlaceResult {
  /** Nome do lugar (primeira parte do endereço: "Rua Papa Gregório Magno"). */
  title: string;
  /** O resto do endereço ("Jardim Novo Campos Elíseos, Campinas, SP"). */
  sub: string;
  /** Endereço completo, usado para traçar a rota. */
  label: string;
  /** Distância do carro, quando houver ("2,4 km"). */
  distance: string | null;
}

const MIN_CHARS = 3;
const WAIT_MS = 450;

/** Divide "Rua X, Bairro, Cidade, SP" em título e resto. */
export function splitPlace(label: string): { title: string; sub: string } {
  const parts = label
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  const [first = label, ...rest] = parts;
  // "Rua X, 120, ..." → o número fica no título.
  if (rest[0] && /^\d+[a-zA-Z]?$/.test(rest[0])) {
    return { title: `${first}, ${rest[0]}`, sub: rest.slice(1).join(', ') };
  }
  return { title: first, sub: rest.join(', ') };
}

function km(value: number | null): string | null {
  if (value == null) return null;
  return value < 1
    ? `${Math.round(value * 1000)} m`
    : `${value.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} km`;
}

/**
 * Preview (sem mapa real): mostra o próprio texto como um lugar de exemplo, para a seção
 * "Lugares" e o "ir até lá" poderem ser vistos no navegador.
 */
const PREVIEW_PLACES = [
  ['Avenida Norte-Sul', 'Cambuí, Campinas, SP', '1,8 km'],
  ['Avenida Francisco Glicério', 'Centro, Campinas, SP', '2,4 km'],
  ['Avenida Brasil', 'Jardim Guanabara, Campinas, SP', '3,1 km'],
  ['Avenida Júlio de Mesquita', 'Cambuí, Campinas, SP', '1,2 km'],
  ['Rua Barão de Jaguara', 'Centro, Campinas, SP', '2,6 km'],
  ['Rua 13 de Maio', 'Centro, Campinas, SP', '2,7 km'],
  ['Rua Coronel Quirino', 'Cambuí, Campinas, SP', '0,9 km'],
  ['Parque Portugal (Lagoa do Taquaral)', 'Taquaral, Campinas, SP', '4,3 km'],
  ['Shopping Iguatemi Campinas', 'Vila Brandina, Campinas, SP', '5,0 km'],
  ['Escola Estadual Carlos Gomes', 'Centro, Campinas, SP', '2,2 km'],
  ['Estação Cultura', 'Centro, Campinas, SP', '3,0 km'],
] as const;

const fold = (t: string) =>
  t
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

/**
 * Preview (sem mapa real): sugestões de exemplo em Campinas que combinam com o texto (cada
 * palavra digitada precisa aparecer), mais o próprio texto como lugar, para a busca da ilha
 * mostrar as sugestões mudando enquanto a pessoa digita.
 */
function previewPlaces(text: string): PlaceResult[] {
  const words = fold(text).split(/\s+/).filter(Boolean);
  const hits: PlaceResult[] = PREVIEW_PLACES.filter(([title, sub]) =>
    words.every((w) => fold(`${title} ${sub}`).includes(w)),
  )
    .slice(0, 5)
    .map(([title, sub, distance]) => ({ title, sub, label: `${title}, ${sub}`, distance }));
  const title = text.replace(/\s+/g, ' ').replace(/(^|\s)\S/g, (m) => m.toUpperCase());
  if (!hits.some((h) => fold(h.title) === fold(title)))
    hits.push({
      title,
      sub: 'Campinas, SP (exemplo)',
      label: `${title}, Campinas, SP`,
      distance: '2,4 km',
    });
  return hits;
}

/** Lugares para o texto buscado; `loading` enquanto a resposta não chega. */
export function usePlaceSearch(query: string): { places: PlaceResult[]; loading: boolean } {
  const [places, setPlaces] = useState<PlaceResult[]>([]);
  const [loading, setLoading] = useState(false);
  const text = query.trim();
  useEffect(() => {
    if (text.length < MIN_CHARS) {
      setPlaces([]);
      setLoading(false);
      return;
    }
    if (!MAPS_ENABLED) {
      setPlaces(previewPlaces(text));
      setLoading(false);
      return;
    }
    let alive = true;
    setLoading(true);
    const t = setTimeout(() => {
      searchPlaces(text, getLastPosition(), 6)
        .then((hits) => {
          if (!alive) return;
          setPlaces(
            hits.map((h) => ({ ...splitPlace(h.label), label: h.label, distance: km(h.km) })),
          );
        })
        .catch(() => alive && setPlaces([]))
        .finally(() => alive && setLoading(false));
    }, WAIT_MS);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [text]);
  return { places, loading };
}

/**
 * Categorias da tela "Lugares" (pedido de 13/12/2026): o que há perto do carro. Cada uma é uma
 * busca de texto no mesmo serviço da busca digitada, já ordenada pela posição do carro.
 */
export const PLACE_CATEGORIES = [
  { id: 'fuel', label: 'Combustível', icon: 'speedometer', query: 'posto de combustível' },
  { id: 'food', label: 'Restaurantes', icon: 'restaurant', query: 'restaurante' },
  { id: 'cafe', label: 'Cafés', icon: 'cafe', query: 'cafeteria' },
  { id: 'pharmacy', label: 'Farmácias', icon: 'medkit', query: 'farmácia' },
  { id: 'market', label: 'Mercados', icon: 'cart', query: 'supermercado' },
  { id: 'parking', label: 'Estacionamento', icon: 'car', query: 'estacionamento' },
] as const;
export type PlaceCategoryId = (typeof PLACE_CATEGORIES)[number]['id'];

/** Preview (sem mapa real): alguns lugares de exemplo por categoria, em Campinas. */
const PREVIEW_NEARBY: Record<PlaceCategoryId, readonly (readonly [string, string, string])[]> = {
  fuel: [
    ['Posto Ipiranga Cambuí', 'Av. Norte-Sul, Cambuí, Campinas, SP', '0,6 km'],
    ['Shell Select Taquaral', 'Av. Dr. Heitor Penteado, Taquaral, Campinas, SP', '2,1 km'],
    ['Posto BR Centro', 'Rua Barão de Jaguara, Centro, Campinas, SP', '2,4 km'],
  ],
  food: [
    ['Cantina do Cambuí', 'Rua Coronel Quirino, Cambuí, Campinas, SP', '0,8 km'],
    ['Churrascaria Gaúcha', 'Av. Júlio de Mesquita, Cambuí, Campinas, SP', '1,3 km'],
    ['Pizzaria Napoli', 'Rua 13 de Maio, Centro, Campinas, SP', '2,7 km'],
  ],
  cafe: [
    ['Café Cultura', 'Rua Coronel Quirino, Cambuí, Campinas, SP', '0,9 km'],
    ['Padaria Santa Clara', 'Av. Brasil, Guanabara, Campinas, SP', '1,9 km'],
  ],
  pharmacy: [
    ['Drogaria São Paulo', 'Av. Norte-Sul, Cambuí, Campinas, SP', '0,5 km'],
    ['Farmácia Pague Menos', 'Rua Barão de Jaguara, Centro, Campinas, SP', '2,5 km'],
  ],
  market: [
    ['Supermercado Dalben', 'Rua Coronel Quirino, Cambuí, Campinas, SP', '1,0 km'],
    ['Pão de Açúcar Cambuí', 'Av. Júlio de Mesquita, Cambuí, Campinas, SP', '1,2 km'],
  ],
  parking: [
    ['Estacionamento Centro', 'Rua 13 de Maio, Centro, Campinas, SP', '2,6 km'],
    ['Estacionamento Cambuí', 'Rua Coronel Quirino, Cambuí, Campinas, SP', '0,9 km'],
  ],
};

/** Lugares de uma categoria perto do carro (`null` = nada escolhido, lista vazia). */
export function useNearbyPlaces(id: PlaceCategoryId | null): {
  places: PlaceResult[];
  loading: boolean;
} {
  const [places, setPlaces] = useState<PlaceResult[]>([]);
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    const cat = PLACE_CATEGORIES.find((x) => x.id === id);
    if (!cat) {
      setPlaces([]);
      setLoading(false);
      return;
    }
    if (!MAPS_ENABLED) {
      setPlaces(
        PREVIEW_NEARBY[cat.id].map(([title, label, distance]) => ({
          title,
          sub: label.split(', ').slice(1).join(', '),
          label: `${title}, ${label}`,
          distance,
        })),
      );
      setLoading(false);
      return;
    }
    let alive = true;
    setLoading(true);
    searchPlaces(cat.query, getLastPosition(), 8)
      .then((hits) => {
        if (!alive) return;
        setPlaces(
          hits.map((h) => ({ ...splitPlace(h.label), label: h.label, distance: km(h.km) })),
        );
      })
      .catch(() => alive && setPlaces([]))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [id]);
  return { places, loading };
}
