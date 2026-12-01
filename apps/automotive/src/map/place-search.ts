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
function previewPlaces(text: string): PlaceResult[] {
  const title = text.replace(/\s+/g, ' ').replace(/(^|\s)\S/g, (m) => m.toUpperCase());
  return [
    {
      title,
      sub: 'Campinas, SP (exemplo)',
      label: `${title}, Campinas, SP`,
      distance: '2,4 km',
    },
  ];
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
