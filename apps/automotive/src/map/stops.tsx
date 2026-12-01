import { applyOrder } from '@goclient/core';
import { useRouter } from 'expo-router';
import { createContext, type ReactNode, useCallback, useContext, useMemo, useState } from 'react';
import { Platform } from 'react-native';
import { CLIENTS, type MockClient, TODAY_ROUTE } from '../mocks/data';
import { useMapNav } from './map-nav';
import { noteRecent } from './places';

/**
 * Paradas da rota vindas de fora da lista de exemplo: clientes do **Kyte** (botões da ficha
 * "Colocar na rota" / "Ir agora") e pedidos da Havena ("coloca o Marcos na rota"). Elas usam o
 * endereço cadastrado no Kyte e entram na mesma rota do dia (uma rota só, na melhor ordem).
 */
export interface ExternalStop {
  name: string;
  address: string;
  phone?: string;
}

interface StopsState {
  /** Clientes de fora (Kyte/Havena), no formato usado pelo Mapa. */
  extra: MockClient[];
  /** Ids da rota do dia (exemplo + os acrescentados). */
  dayIds: string[];
  find: (id: string | undefined) => MockClient | null;
  /** Põe o cliente na rota do dia. Devolve o id. */
  add: (s: ExternalStop) => string;
  /** Vai agora até o cliente (rota só até ele). */
  goNow: (s: ExternalStop) => string;
  /**
   * Vai até um lugar achado na busca (rua, bairro, loja...): rota só até ele, sem entrar na
   * rota do dia (pedido de 01/12/2026).
   */
  goPlace: (s: ExternalStop, opts?: { remember?: boolean }) => string;
  remove: (id: string) => void;
  /** Mostra a rota do dia no Mapa. */
  showDay: () => void;
  /** Troca a rota do dia pela lista escolhida (montar rota), com o nome dado pelo usuário. */
  setDay: (list: ExternalStop[], name?: string) => void;
  /** Grava a ordem escolhida pelo usuário (arrastando na lista "Rota"). */
  reorder: (ids: string[]) => void;
  /** `true` depois que o usuário reordenou: o Mapa segue essa ordem em vez da otimizada. */
  manual: boolean;
  /**
   * Rotas montadas no celular (Regra 3: só o celular monta). A multimídia lista estas rotas e
   * começa uma delas. Hoje ficam no aparelho; a sincronização celular → carro passa pela API
   * (rota ainda não criada nela).
   */
  saved: SavedRoute[];
  /**
   * Começa uma rota montada: ela vira a rota do dia e o Mapa abre nela. `order` = a fila
   * reordenada em "Começar rota?" (sem ela, o Mapa usa a melhor ordem calculada). `go` = abre
   * o pop-up "Calculando a melhor rota" e começa a navegação quando a rota fica pronta.
   */
  startSaved: (id: string, opts?: { order?: string[]; go?: boolean }) => void;
  /** Hora (ms) em que "Ir" foi tocado em "Começar rota?"; `null` fora do carregamento. */
  starting: number | null;
  /** Fecha o pop-up de carregamento (o Mapa chama quando a rota fica pronta). */
  doneStarting: () => void;
}

export interface SavedRoute {
  id: string;
  name: string;
  /** Quando foi montada (texto curto: "Hoje, 08:12"). */
  when: string;
  /** Clientes da lista de exemplo (ids) e paradas de fora (Kyte), na ordem montada. */
  ids: string[];
  stops: ExternalStop[];
}

/** Rotas de exemplo, só no Preview (como se tivessem sido montadas no celular). */
const DEMO_SAVED: SavedRoute[] = [
  { id: 'r-hoje', name: 'Rota de hoje', when: 'Hoje, 08:12', ids: TODAY_ROUTE, stops: [] },
  {
    id: 'r-centro',
    name: 'Centro e Cambuí',
    when: 'Ontem, 18:40',
    ids: ['c1', 'c2', 'c3'],
    stops: [],
  },
  {
    id: 'r-sexta',
    name: 'Visitas de sexta',
    when: 'Sex., 07:55',
    ids: ['c4', 'c6', 'c8', 'c9'],
    stops: [],
  },
];

/** Nome padrão quando o usuário não dá um nome à rota. */
export function routeName(): string {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `Rota de ${d.toLocaleDateString('pt-BR', { weekday: 'long' })}, ${hh}:${mm}`;
}

/** Ids das paradas de uma rota montada, na ordem em que foi montada. */
export function savedRouteIds(r: SavedRoute): string[] {
  return [...r.ids, ...r.stops.map(idOf)];
}

/** `true` se `next` tem as mesmas paradas de `ids` em outra ordem. */
function isReordered(ids: string[], next: string[]): boolean {
  if (next.length !== ids.length || next.some((x) => !ids.includes(x))) return false;
  return next.some((x, i) => x !== ids[i]);
}

const Ctx = createContext<StopsState | null>(null);

const idOf = (s: ExternalStop) =>
  `k:${s.name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')}`;

/** Lugares (busca do Mapa) têm id começando com "p:"; clientes, não. */
export const isPlace = (id: string | undefined) => !!id?.startsWith('p:');

function toClient(s: ExternalStop, id = idOf(s)): MockClient {
  return {
    id,
    name: s.name,
    tradeName: s.name,
    region: 'Todas',
    address: s.address,
    district: '',
    phone: s.phone ?? '',
    lastVisit: '—',
    lastPurchaseTotal: '—',
    purchases: [],
    order: [],
    status: 'Ativo',
  };
}

export function StopsProvider({ children }: { children: ReactNode }) {
  const _router = useRouter();
  const mapNav = useMapNav();
  const [extra, setExtra] = useState<MockClient[]>([]);
  // Lugares avulsos da busca (fora da rota do dia).
  const [places, setPlaces] = useState<MockClient[]>([]);
  const [removed, setRemoved] = useState<string[]>([]);
  // Ordem manual (null = ordem automática, a melhor calculada pelo roteamento).
  const [order, setOrder] = useState<string[] | null>(null);
  // Base da rota do dia (no Preview, a rota de exemplo) e as rotas montadas no celular.
  const [base, setBase] = useState<string[]>(() => (Platform.OS === 'web' ? TODAY_ROUTE : []));
  const [saved, setSaved] = useState<SavedRoute[]>(() => (Platform.OS === 'web' ? DEMO_SAVED : []));
  const [starting, setStarting] = useState<number | null>(null);

  const upsert = useCallback((s: ExternalStop) => {
    const c = toClient(s);
    setExtra((cur) => [...cur.filter((x) => x.id !== c.id), c]);
    setRemoved((cur) => cur.filter((x) => x !== c.id));
    return c.id;
  }, []);

  const value = useMemo<StopsState>(() => {
    // Visitas de exemplo só no Preview; no app, a rota é só de clientes reais (Kyte/Havena).
    const dayIds = applyOrder(
      [...base, ...extra.map((x) => x.id)].filter((id) => !removed.includes(id)),
      order,
    );
    return {
      extra,
      dayIds,
      find: (id) =>
        id
          ? (CLIENTS.find((c) => c.id === id) ??
            extra.find((c) => c.id === id) ??
            places.find((c) => c.id === id) ??
            null)
          : null,
      add: (s) => upsert(s),
      goNow: (s) => {
        const id = upsert(s);
        // Recentes da busca do Mapa (01/12/2026).
        noteRecent({ title: s.name, address: s.address, phone: s.phone, kind: 'client' });
        mapNav({ rota: 'cliente', id });
        return id;
      },
      goPlace: (s, opts) => {
        if (opts?.remember !== false)
          noteRecent({ title: s.name, address: s.address, phone: s.phone, kind: 'place' });
        const place = toClient(s, `p:${idOf(s).slice(2)}`);
        setPlaces((cur) => [...cur.filter((x) => x.id !== place.id), place].slice(-10));
        mapNav({ rota: 'cliente', id: place.id });
        return place.id;
      },
      remove: (id) => setRemoved((cur) => [...cur, id]),
      showDay: () => mapNav({ rota: 'dia' }),
      setDay: (list, name) => {
        setExtra(list.map((x) => toClient(x)));
        setBase([]);
        setRemoved([]);
        setOrder(null);
        // Montar a rota também a guarda em "Rotas montadas" (para começar depois no carro).
        const route: SavedRoute = {
          id: `r-${Date.now()}`,
          name: name?.trim() || routeName(),
          when: 'Agora',
          ids: [],
          stops: list,
        };
        setSaved((cur) => [route, ...cur]);
      },
      reorder: (ids) => setOrder(ids),
      manual: order !== null,
      saved,
      startSaved: (id, opts) => {
        const r = saved.find((x) => x.id === id);
        if (!r) return;
        setBase(r.ids);
        setExtra(r.stops.map((x) => toClient(x)));
        setRemoved([]);
        // Regra 3: a fila só muda de ordem (mesmas paradas); a ordem vale só se reordenada.
        const ids = savedRouteIds(r);
        setOrder(opts?.order && isReordered(ids, opts.order) ? opts.order : null);
        setStarting(opts?.go ? Date.now() : null);
        mapNav({ rota: 'dia' });
      },
      starting,
      doneStarting: () => setStarting(null),
    };
  }, [extra, places, removed, order, upsert, base, saved, mapNav, starting]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStops(): StopsState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStops fora do StopsProvider');
  return v;
}
