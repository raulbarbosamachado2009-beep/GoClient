import { File, Paths } from 'expo-file-system';
import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { perfStart } from '../perf';
import { bumpBadge } from '../shell/badges';
import { kyteAgent, kyteAgentAvailable, kyteLogged } from './agent';
import {
  type AccountPayment,
  brl,
  type KyteCustomer,
  type KyteProduct,
  type KyteSale,
  summarize,
} from './model';
import { SAMPLE, SAMPLE_PAYMENTS, SAMPLE_STORE } from './sample';

/**
 * Dados do Kyte para as telas: lidos pela janela invisível, guardados na memória e num
 * arquivo do aparelho (abrem na hora da próxima vez) e atualizados quando ficam velhos.
 * No Preview (navegador) as telas mostram dados de exemplo.
 */
export type Kind = 'product' | 'customer' | 'sale';
type Row = { product: KyteProduct; customer: KyteCustomer; sale: KyteSale };

// Vendas mudam o tempo todo; cadastros quase nunca (e são listas grandes de ler).
const STALE_MS: Record<Kind, number> = {
  sale: 3 * 60_000,
  product: 30 * 60_000,
  customer: 30 * 60_000,
};
const cache: { [K in Kind]?: { list: Row[K][]; at: number } } = {};
const loading: { [K in Kind]?: Promise<void> } = {};
const listeners = new Set<() => void>();
const emit = () => {
  for (const l of listeners) l();
};

export const PREVIEW = Platform.OS === 'web';
const file = () => new File(Paths.document, 'kyte-dados.json');

let restored = false;
async function restore() {
  if (restored || PREVIEW) return;
  restored = true;
  try {
    const f = file();
    if (!f.exists) return;
    const saved = JSON.parse(await f.text()) as typeof cache;
    for (const k of ['product', 'customer', 'sale'] as Kind[]) {
      const s = saved[k];
      if (s && !cache[k]) (cache as Record<Kind, unknown>)[k] = s;
    }
    emit();
  } catch {
    // Arquivo velho ou corrompido: lê tudo de novo do Kyte.
  }
}

function persist() {
  if (PREVIEW) return;
  try {
    file().write(JSON.stringify(cache));
  } catch {}
}

async function load(kind: Kind) {
  if (loading[kind]) return loading[kind];
  const p = (async () => {
    const end = perfStart(
      `Kyte: ler ${{ product: 'produtos', customer: 'clientes', sale: 'vendas' }[kind]}`,
    );
    const r = await kyteAgent.readData(kind);
    end();
    if (!r.list.length) {
      const what = { product: 'os produtos', customer: 'os clientes', sale: 'as vendas' }[kind];
      throw new Error(
        `Não reconheci ${what} do Kyte. Abra Ajustes → Diagnóstico do Kyte, toque em "Ler agora" e mande o texto.`,
      );
    }
    if (kind === 'sale' && cache.sale) {
      // Vendas que não conhecíamos: acendem a bolinha do Kyte no menu.
      const known = new Set(cache.sale.list.map((s) => s.id));
      bumpBadge('kyte', (r.list as KyteSale[]).filter((s) => !known.has(s.id)).length);
    }
    (cache as Record<Kind, unknown>)[kind] = { list: r.list as Row[Kind][], at: Date.now() };
    persist();
    emit();
  })();
  loading[kind] = p;
  try {
    await p;
  } finally {
    loading[kind] = undefined;
  }
}

/** Carrega o que já foi lido antes (arquivo do aparelho). */
export const restoreKyteCache = () => restore();

/** Clientes já lidos do Kyte (ou null se ainda não leu). */
export const cachedCustomers = (): KyteCustomer[] | null => cache.customer?.list ?? null;

/** Cliente do Kyte pelo nome (da lista já lida), com o endereço para a rota. */
export function findCustomer(name: string): KyteCustomer | null {
  const n = name.trim().toLowerCase();
  return cache.customer?.list.find((c) => c.name.trim().toLowerCase() === n) ?? null;
}

export const customerAddress = (c: KyteCustomer) =>
  [c.address, c.complement, c.district, c.city].filter(Boolean).join(', ');

/** Depois de mexer no Kyte completo: relê tudo na próxima vez que uma tela abrir. */
export function staleKyteData() {
  for (const k of ['product', 'customer', 'sale'] as Kind[]) {
    const c = cache[k];
    if (c) c.at = 0;
  }
  invalidateNumbers();
}

/** Esquece o que foi lido (ao sair da conta). */
export function clearKyteData() {
  for (const k of ['product', 'customer', 'sale'] as Kind[]) delete cache[k];
  persist();
  emit();
}

/**
 * Vendas canceladas somem de tudo (Histórico, Início, cliente, última venda, Diferencial,
 * conta), pedido do usuário em 01/12/2026. Os ids cancelados pelo GoClient ficam guardados
 * no aparelho: se a leitura do Kyte não trouxer a marca de cancelada, a venda continua fora.
 */
const canceledFile = () => new File(Paths.document, 'kyte-canceladas.json');
let canceledIds: Set<string> | null = null;
function canceledSet(): Set<string> {
  if (canceledIds) return canceledIds;
  canceledIds = new Set();
  if (!PREVIEW)
    try {
      const f = canceledFile();
      if (f.exists)
        for (const id of JSON.parse(f.textSync()) as string[]) canceledIds.add(String(id));
    } catch {}
  return canceledIds;
}
function rememberCanceled(id: string) {
  const set = canceledSet();
  set.add(id);
  if (!PREVIEW)
    try {
      canceledFile().write(JSON.stringify([...set].slice(-500)));
    } catch {}
}
/** Só as vendas que valem (sem as canceladas). */
const live = (list: KyteSale[]) => {
  const gone = canceledSet();
  return list.filter((s) => !s.canceled && !gone.has(s.id));
};

/** Vendas feitas pelo GoClient no Preview (lá não há Kyte de verdade). */
const previewSales: KyteSale[] = [];
/** Mudanças nas vendas do Preview (ex.: cancelada), por id. */
const previewPatches = new Map<string, Partial<KyteSale>>();
const previewSaleList = () =>
  [...previewSales, ...SAMPLE.sale].map((s) => {
    const p = previewPatches.get(s.id);
    return p ? { ...s, ...p } : s;
  });

/** Venda recém-registrada: entra no topo do Histórico na hora, sem esperar ler o Kyte. */
export function addLocalSale(sale: KyteSale) {
  invalidateNumbers();
  if (PREVIEW) previewSales.unshift(sale);
  else if (cache.sale) {
    cache.sale.list = [sale, ...cache.sale.list.filter((s) => s.id !== sale.id)];
    persist();
  }
  emit();
}

/** Próximo número de venda (o maior que conhecemos + 1), enquanto o Kyte não diz o dele. */
export function nextSaleNumber(): string {
  const all = PREVIEW ? previewSaleList() : (cache.sale?.list ?? []);
  const max = all.reduce((m, s) => Math.max(m, Number(s.number) || 0), 0);
  return max ? String(max + 1) : '';
}

/** Saldos mudados no Preview (lá a CONTA é de exemplo), por nome do cliente. */
const previewBalances = new Map<string, number>();
const previewCustomers = () =>
  SAMPLE.customer.map((c) =>
    previewBalances.has(c.name) ? { ...c, balance: previewBalances.get(c.name) ?? null } : c,
  );

/** Clientes como as telas veem (no Preview, os de exemplo com os saldos mudados). */
export const knownCustomers = (): KyteCustomer[] | null =>
  PREVIEW ? previewCustomers() : (cache.customer?.list ?? null);

/**
 * Saldo novo da CONTA de um cliente (depois de o Lucas registrar um recebimento e conferir no
 * Kyte): a Ficha e a lista de Clientes mostram na hora, sem esperar ler o Kyte de novo.
 */
export function setCustomerBalance(name: string, balance: number) {
  if (PREVIEW) previewBalances.set(name, balance);
  else if (cache.customer) {
    cache.customer.list = cache.customer.list.map((c) => (c.name === name ? { ...c, balance } : c));
    persist();
  }
  emit();
}

/**
 * Recebimentos registrados pelo GoClient na CONTA (para a linha do tempo da aba Conta). O
 * Kyte não entrega o extrato da CONTA à página, então guardamos os que o Lucas registrou.
 */
const paymentsFile = () => new File(Paths.document, 'kyte-recebimentos.json');
let payments: AccountPayment[] | null = null;
function loadPayments(): AccountPayment[] {
  if (payments) return payments;
  const list: AccountPayment[] = PREVIEW ? [...SAMPLE_PAYMENTS] : [];
  payments = list;
  if (!PREVIEW)
    (async () => {
      try {
        const f = paymentsFile();
        if (!f.exists) return;
        const saved = JSON.parse(await f.text()) as AccountPayment[];
        // Junta com o que foi registrado enquanto o arquivo abria.
        payments = [...(payments ?? []).filter((p) => !saved.some((q) => q.at === p.at)), ...saved];
        emit();
      } catch {}
    })();
  return list;
}

/** Guarda um recebimento registrado na CONTA (depois de conferido no Kyte). */
export function rememberAccountPayment(p: AccountPayment) {
  const list = [p, ...loadPayments()].slice(0, 500);
  payments = list;
  if (!PREVIEW)
    try {
      paymentsFile().write(JSON.stringify(list));
    } catch {}
  emit();
}

/** Recebimentos guardados (todos os clientes; a tela filtra). */
export function useAccountPayments(): AccountPayment[] {
  const [, tick] = useState(0);
  useEffect(() => {
    const l = () => tick((n) => n + 1);
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);
  return loadPayments();
}

/** Vendas já lidas, sem as canceladas (no Preview, as de exemplo). */
export const knownSales = (): KyteSale[] | null => {
  const all = PREVIEW ? previewSaleList() : (cache.sale?.list ?? null);
  return all ? live(all) : null;
};

/** Leitura discreta das vendas, de tempos em tempos (para a bolinha de venda nova). */
export function pollKyteSales() {
  if (PREVIEW || !kyteAgentAvailable() || !kyteLogged()) return;
  load('sale').catch(() => {});
}

/** Remove/atualiza uma venda localmente (ex.: depois de cancelar). */
export function patchSale(id: string, patch: Partial<KyteSale>) {
  invalidateNumbers();
  if (patch.canceled) rememberCanceled(id);
  if (PREVIEW) {
    previewPatches.set(id, { ...previewPatches.get(id), ...patch });
    emit();
    return;
  }
  const c = cache.sale;
  if (!c) return;
  c.list = c.list.map((s) => (s.id === id ? { ...s, ...patch } : s));
  persist();
  emit();
}

export function useKyteList<K extends Kind>(kind: K, active = true) {
  const [, tick] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const l = () => tick((n) => n + 1);
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);

  const refresh = useCallback(
    async (force = false) => {
      if (PREVIEW) return;
      await restore();
      const c = cache[kind];
      if (!force && c && Date.now() - c.at < STALE_MS[kind]) return;
      if (!kyteAgentAvailable() || !kyteLogged()) {
        setError('Entre no Kyte para ver os seus dados.');
        return;
      }
      setBusy(true);
      setError(null);
      try {
        await load(kind);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Não consegui ler o Kyte agora.');
      } finally {
        setBusy(false);
      }
    },
    [kind],
  );

  useEffect(() => {
    if (active) void refresh();
  }, [refresh, active]);

  const raw = (
    PREVIEW
      ? kind === 'sale'
        ? previewSaleList()
        : kind === 'customer'
          ? previewCustomers()
          : SAMPLE[kind]
      : (cache[kind]?.list ?? null)
  ) as Row[K][] | null;
  // Vendas canceladas não aparecem em lugar nenhum.
  const list = (kind === 'sale' && raw ? live(raw as KyteSale[]) : raw) as Row[K][] | null;
  return {
    list,
    /** Primeira leitura ainda em andamento (sem nada para mostrar). */
    loading: !list && (busy || (!error && !PREVIEW)),
    busy,
    error,
    refresh: () => refresh(true),
    sample: PREVIEW,
  };
}

export interface Figure {
  count: number | null;
  total: string;
}

let kyteNumbers: {
  at: number;
  data: Record<'today' | 'yesterday' | 'month' | 'last30', Figure | null>;
} | null = null;
let numbersVersion = 0;

/** Uma venda entrou ou foi cancelada: os totais do Kyte lidos antes ficaram velhos. */
function invalidateNumbers() {
  kyteNumbers = null;
  numbersVersion += 1;
}

/**
 * Números do Início. Preferência: os totais que o próprio Kyte mostra no Histórico (incluem
 * vendas que a lista lida pode não ter); sem eles, a soma das vendas lidas.
 */
export function useKyteSummary(sales: KyteSale[] | null) {
  const [, tick] = useState(0);
  const version = numbersVersion;
  // biome-ignore lint/correctness/useExhaustiveDependencies: relê os totais do Kyte quando uma venda muda (version).
  useEffect(() => {
    if (PREVIEW || !kyteAgentAvailable() || !kyteLogged()) return;
    if (kyteNumbers && Date.now() - kyteNumbers.at < 2 * 60_000) return;
    let alive = true;
    // Logo depois de uma venda/cancelamento o Kyte ainda está atualizando os totais.
    const wait = version ? new Promise((r) => setTimeout(r, 4000)) : Promise.resolve();
    wait
      .then(() => kyteAgent.salesSummary())
      .then((d) => {
        const f = (v: { count: number; total: string } | null) =>
          v ? { count: v.count, total: v.total } : null;
        kyteNumbers = {
          at: Date.now(),
          data: {
            today: f(d.today),
            yesterday: f(d.yesterday),
            month: f(d.month),
            last30: f(d.last30 ?? null),
          },
        };
        if (alive) tick((n) => n + 1);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [version]);
  const mine = summarize(sales ?? []);
  const own = (k: 'today' | 'yesterday' | 'month' | 'last30'): Figure =>
    kyteNumbers?.data[k] ?? { count: mine[k].count, total: brl(mine[k].total) };
  return {
    today: own('today'),
    yesterday: own('yesterday'),
    month: own('month'),
    last30: own('last30'),
  };
}

export type KyteStoreInfo = { name: string; header: string; footer: string; logo: string };
let storeInfo: { at: number; data: KyteStoreInfo | null } | null = null;

/** Nome e textos da loja para o recibo (do próprio Kyte). */
export function useKyteStore(): KyteStoreInfo | null {
  const [, tick] = useState(0);
  useEffect(() => {
    if (PREVIEW || storeInfo || !kyteAgentAvailable() || !kyteLogged()) return;
    let alive = true;
    kyteAgent
      .readStore()
      .then((d) => {
        storeInfo = { at: Date.now(), data: d };
        if (alive) tick((n) => n + 1);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  return PREVIEW ? SAMPLE_STORE : (storeInfo?.data ?? null);
}
