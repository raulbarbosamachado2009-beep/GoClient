/**
 * Dados do Kyte no formato das telas do GoClient (vêm de data-page.ts, na janela invisível).
 * Campos que o Kyte não mandou ficam vazios/nulos e as telas os escondem.
 */
export interface KyteProduct {
  id: string;
  name: string;
  price: number | null;
  stock: number | null;
  image: string;
  code: string;
  category: string;
}

export interface KyteCustomer {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  complement: string;
  district: string;
  city: string;
  balance: number | null;
}

export interface KyteSaleItem {
  name: string;
  qty: number;
  unitPrice: number | null;
  total: number | null;
}

export interface KyteSale {
  id: string;
  number: string;
  /** Data em milissegundos. */
  date: number | null;
  total: number | null;
  payment: string;
  seller: string;
  canceled: boolean;
  customer: { name: string; phone: string; district: string } | null;
  items: KyteSaleItem[];
  /**
   * Observação da venda no Kyte. Na Brasil Cosméticos é ali que ficam as parcelas
   * ("3x de R$ 100,00 — 10/12, 10/01, 10/02"). Vazio quando a venda não tem.
   */
  note?: string;
}

export const brl = (v: number | null | undefined) =>
  v == null
    ? '—'
    : `R$ ${v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** "Hoje", "Ontem" ou "21 de novembro". */
export function dayLabel(ms: number, now = Date.now()): string {
  const d = new Date(ms);
  const start = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((start(new Date(now)) - start(d)) / 86_400_000);
  if (diff === 0) return 'Hoje';
  if (diff === 1) return 'Ontem';
  return d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' });
}

export const hhmm = (ms: number) =>
  new Date(ms).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

export interface SalesSummary {
  today: { count: number; total: number };
  yesterday: { count: number; total: number };
  month: { count: number; total: number };
  last30: { count: number; total: number };
}

/** Números do Início e do rodapé do Histórico (vendas canceladas não contam). */
export function summarize(sales: KyteSale[], now = Date.now()): SalesSummary {
  const d = new Date(now);
  const today = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const yesterday = today - 86_400_000;
  const month = new Date(d.getFullYear(), d.getMonth(), 1).getTime();
  const last30 = today - 29 * 86_400_000;
  const z = () => ({ count: 0, total: 0 });
  const out: SalesSummary = { today: z(), yesterday: z(), month: z(), last30: z() };
  for (const s of sales) {
    if (s.canceled || s.date == null) continue;
    const add = (b: { count: number; total: number }) => {
      b.count++;
      b.total += s.total ?? 0;
    };
    if (s.date >= today) add(out.today);
    else if (s.date >= yesterday) add(out.yesterday);
    if (s.date >= month) add(out.month);
    if (s.date >= last30) add(out.last30);
  }
  return out;
}

/** Resumo dos itens numa linha: "3 itens: 1x Shaving  2x Fixador". */
export function itemsLine(items: KyteSaleItem[]): string {
  const parts = items.map((i) => `${fmtQty(i.qty)}x ${i.name}`);
  return items.length > 1 ? `${items.length} itens: ${parts.join('  ')}` : (parts[0] ?? '');
}

export const fmtQty = (q: number) =>
  Number.isInteger(q) ? String(q) : q.toLocaleString('pt-BR', { maximumFractionDigits: 3 });

export const onlyDigits = (t: string) => t.replace(/\D/g, '');

/** Texto para busca: sem acentos e em minúsculas. */
export const norm = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/**
 * Últimas vendas de um cliente (Histórico do cartão de destino no Mapa). Casa pelo nome do
 * cliente no Kyte (nome ou nome fantasia, sem acentos) ou pelo telefone (ao menos 8 dígitos).
 * Mais novas primeiro; vendas canceladas ficam de fora.
 */
export function salesForCustomer(
  sales: KyteSale[],
  who: { name: string; tradeName?: string; phone?: string },
  limit = 5,
): KyteSale[] {
  const names = [who.name, who.tradeName ?? '']
    .map((n) => norm(n).replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  const tail = (t: string) => onlyDigits(t).slice(-8);
  const phone = who.phone ? tail(who.phone) : '';
  return sales
    .filter((s) => {
      if (s.canceled || !s.customer) return false;
      const n = norm(s.customer.name).replace(/\s+/g, ' ').trim();
      if (n && names.includes(n)) return true;
      return phone.length === 8 && tail(s.customer.phone) === phone;
    })
    .sort((a, b) => (b.date ?? 0) - (a.date ?? 0))
    .slice(0, limit);
}

/** "28/11/2026 às 21:50", como o topo da comanda no Kyte. */
export function comandaDate(ms: number): string {
  const d = new Date(ms);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} às ${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** Tipo da forma de pagamento, para escolher o ícone ("Dinheiro" → cash, "Pix" → pix…). */
export function paymentKind(payment: string): 'cash' | 'card' | 'pix' | 'credit' | 'other' {
  const p = norm(payment);
  if (p.includes('dinheiro')) return 'cash';
  if (p.includes('pix')) return 'pix';
  if (p.includes('fiado') || p.includes('conta do cliente') || p.includes('a prazo'))
    return 'credit';
  if (p.includes('cartao') || p.includes('credito') || p.includes('debito')) return 'card';
  return 'other';
}

/** Recebimento registrado na CONTA pelo GoClient (Lucas), guardado no aparelho. */
export interface AccountPayment {
  customer: string;
  /** Valor recebido, em centavos. */
  cents: number;
  method: string;
  /** Quando foi registrado (ms). */
  at: number;
}

/** Uma linha da linha do tempo da CONTA. */
export interface AccountMove {
  id: string;
  date: number;
  kind: 'fiado' | 'paid-sale' | 'payment';
  /** "Venda #14160 · fiado", "Recebimento · Dinheiro". */
  title: string;
  /** Itens da venda, numa linha. */
  detail: string;
  /** Efeito na CONTA em centavos: negativo = virou dívida, positivo = abateu. 0 = pago na hora. */
  cents: number;
  /** Valor da venda ou do recebimento (centavos, sem sinal). */
  amount: number;
}

/**
 * Linha do tempo da CONTA de um cliente (aba Conta da ficha): as vendas dele lidas do Kyte
 * (fiado vira dívida; as outras foram pagas na hora) e os recebimentos registrados pelo
 * GoClient. Mais novas primeiro. O saldo oficial continua sendo o da CONTA do Kyte.
 */
export function accountTimeline(
  sales: KyteSale[],
  payments: AccountPayment[],
  who: { name: string; phone?: string },
  limit = 30,
): AccountMove[] {
  const toCents = (v: number | null) => Math.round((v ?? 0) * 100);
  const moves: AccountMove[] = salesForCustomer(sales, who, limit).map((s) => {
    const fiado = paymentKind(s.payment) === 'credit';
    const amount = toCents(s.total);
    return {
      id: `s-${s.id || s.number}`,
      date: s.date ?? 0,
      kind: fiado ? 'fiado' : 'paid-sale',
      title: `Venda${s.number ? ` #${s.number}` : ''} · ${fiado ? 'fiado' : s.payment || 'paga'}`,
      detail: itemsLine(s.items),
      cents: fiado ? -amount : 0,
      amount,
    };
  });
  const name = norm(who.name).replace(/\s+/g, ' ').trim();
  for (const p of payments) {
    if (norm(p.customer).replace(/\s+/g, ' ').trim() !== name) continue;
    moves.push({
      id: `p-${p.at}`,
      date: p.at,
      kind: 'payment',
      title: `Recebimento${p.method ? ` · ${p.method}` : ''}`,
      detail: 'Registrado pelo Lucas na Conta do Kyte',
      cents: p.cents,
      amount: p.cents,
    });
  }
  return moves.sort((a, b) => b.date - a.date).slice(0, limit);
}

/** Quantas parcelas a observação da venda descreve ("3x", "3 parcelas", "1/3"…), ou null. */
export function installmentsIn(note: string): number | null {
  const t = norm(note);
  const ok = (n: number) => (n >= 1 && n <= 48 ? n : null);
  // "3x", "3 vezes", "3 parcelas", "parcelado em 3".
  const direct =
    /\b(\d{1,2})\s*(?:x|vezes|parcelas)\b/.exec(t) ?? /parcelad[oa]s?\s+em\s+(\d{1,2})\b/.exec(t);
  if (direct) return ok(Number(direct[1]));
  // "parcela 2/3", "parcela 2 de 3": o segundo número é o total.
  const of = /parc(?:ela|\.)?\s*(\d{1,2})\s*(?:\/|de)\s*(\d{1,2})\b/.exec(t);
  if (of) return ok(Number(of[2]));
  // Lista de parcelas ("1ª parcela…", "2ª …"): conta as linhas.
  const ordinals = new Set(
    [...t.matchAll(/\b(\d{1,2})\s*(?:[ªº°]|a\s+parcela|o\s+parcela)/g)].map((m) => m[1]),
  );
  return ordinals.size >= 2 ? ok(ordinals.size) : null;
}

/** Cliente do Kyte que corresponde ao cliente do Mapa (nome, nome fantasia ou telefone). */
export function customerFor(
  customers: KyteCustomer[],
  who: { name: string; tradeName?: string; phone?: string },
): KyteCustomer | null {
  const key = (t: string) => norm(t).replace(/\s+/g, ' ').trim();
  const names = [who.name, who.tradeName ?? ''].map(key).filter(Boolean);
  const byName = customers.find((c) => names.includes(key(c.name)));
  if (byName) return byName;
  const tail = (t: string) => onlyDigits(t).slice(-8);
  const phone = who.phone ? tail(who.phone) : '';
  if (phone.length !== 8) return null;
  return customers.find((c) => tail(c.phone) === phone) ?? null;
}

/** Uma venda que explica a dívida do cliente (cartão "Situação" do Mapa). */
export interface OpenSale {
  sale: KyteSale;
  /** Quanto dessa venda ainda está em aberto (centavos). Menor que o total se já pagou parte. */
  openCents: number;
  /** Observação da venda (parcelas), sem espaços sobrando. */
  note: string;
  installments: number | null;
}

/** Situação financeira de um cliente: quanto deve e por quê. */
export interface CustomerSituation {
  /** Quanto deve, em centavos (0 se está em dia). */
  owesCents: number;
  /** Crédito a favor do cliente, em centavos. */
  creditCents: number;
  /** true quando o Kyte não mandou o saldo e o valor foi calculado pelas vendas fiado. */
  estimated: boolean;
  /** Vendas que explicam a dívida, mais novas primeiro. */
  open: OpenSale[];
  /** Vendas recentes com observação que não entram na dívida (já pagas). */
  notes: OpenSale[];
}

/**
 * "Situação" do cliente (pedido do usuário em 01/12/2026): quanto ele deve e por quê.
 *
 * - O saldo oficial é o da CONTA do Kyte (`balance`, negativo = deve). Sem ele, soma as vendas
 *   fiado e desconta os recebimentos registrados pelo GoClient.
 * - As vendas que explicam a dívida são as fiado mais recentes, até cobrir o valor devido (a
 *   mais antiga delas pode estar paga em parte). Se nenhuma venda é fiado, usa as que têm
 *   observação. Cada uma leva a observação, onde a loja anota as parcelas.
 */
export function customerSituation(
  sales: KyteSale[],
  payments: AccountPayment[],
  who: { name: string; tradeName?: string; phone?: string },
  balance: number | null,
): CustomerSituation {
  const cents = (v: number | null | undefined) => Math.round((v ?? 0) * 100);
  const mine = salesForCustomer(sales, who, 200);
  const fiado = mine.filter((s) => paymentKind(s.payment) === 'credit');
  let owesCents: number;
  let creditCents = 0;
  let estimated = false;
  if (balance != null) {
    owesCents = balance < 0 ? cents(-balance) : 0;
    creditCents = balance > 0 ? cents(balance) : 0;
  } else {
    estimated = true;
    const name = norm(who.name).replace(/\s+/g, ' ').trim();
    const paid = payments
      .filter((p) => norm(p.customer).replace(/\s+/g, ' ').trim() === name)
      .reduce((sum, p) => sum + p.cents, 0);
    const net = fiado.reduce((sum, s) => sum + cents(s.total), 0) - paid;
    owesCents = Math.max(0, net);
    creditCents = Math.max(0, -net);
  }
  const noteOf = (s: KyteSale) => (s.note ?? '').replace(/[ \t]+/g, ' ').trim();
  const pool = fiado.length > 0 ? fiado : mine.filter((s) => noteOf(s));
  const open: OpenSale[] = [];
  let left = owesCents;
  for (const s of pool) {
    if (left <= 0) break;
    const total = cents(s.total);
    const openCents = Math.min(total, left);
    left -= openCents;
    const note = noteOf(s);
    open.push({ sale: s, openCents, note, installments: note ? installmentsIn(note) : null });
  }
  const inOpen = new Set(open.map((o) => o.sale));
  const notes = mine
    .filter((s) => !inOpen.has(s) && noteOf(s))
    .slice(0, 3)
    .map((s) => ({
      sale: s,
      openCents: 0,
      note: noteOf(s),
      installments: installmentsIn(noteOf(s)),
    }));
  return { owesCents, creditCents, estimated, open, notes };
}

/* ---------------- Histórico de vendas de um cliente (aba VENDAS da ficha) ---------------- */

/** Períodos do filtro, como os atalhos do filtro do Kyte (mais "Todo o período"). */
export type SalePeriod =
  | 'tudo'
  | 'hoje'
  | 'ontem'
  | 'semana'
  | 'semanaPassada'
  | 'mes'
  | 'mesPassado'
  | 'ano'
  | 'anoPassado'
  | '30dias';

export const SALE_PERIODS: { key: SalePeriod; label: string }[] = [
  { key: 'tudo', label: 'Todo o período' },
  { key: '30dias', label: 'Últimos 30 dias' },
  { key: 'hoje', label: 'Hoje' },
  { key: 'ontem', label: 'Ontem' },
  { key: 'semana', label: 'Esta semana' },
  { key: 'semanaPassada', label: 'Semana passada' },
  { key: 'mes', label: 'Este mês' },
  { key: 'mesPassado', label: 'Mês passado' },
  { key: 'ano', label: 'Este ano' },
  { key: 'anoPassado', label: 'Ano passado' },
];

/** Começo (inclusive) e fim (exclusive) do período, em ms; `null` = sem limite. */
export function periodRange(
  p: SalePeriod,
  now = Date.now(),
): { from: number | null; to: number | null } {
  const d = new Date(now);
  const day = (y: number, m: number, dd: number) => new Date(y, m, dd).getTime();
  const today = day(d.getFullYear(), d.getMonth(), d.getDate());
  const tomorrow = day(d.getFullYear(), d.getMonth(), d.getDate() + 1);
  // Semana de domingo a sábado, como no calendário brasileiro.
  const week = day(d.getFullYear(), d.getMonth(), d.getDate() - d.getDay());
  switch (p) {
    case 'tudo':
      return { from: null, to: null };
    case 'hoje':
      return { from: today, to: tomorrow };
    case 'ontem':
      return { from: day(d.getFullYear(), d.getMonth(), d.getDate() - 1), to: today };
    case 'semana':
      return { from: week, to: tomorrow };
    case 'semanaPassada':
      return { from: week - 7 * 86_400_000, to: week };
    case 'mes':
      return { from: day(d.getFullYear(), d.getMonth(), 1), to: tomorrow };
    case 'mesPassado':
      return {
        from: day(d.getFullYear(), d.getMonth() - 1, 1),
        to: day(d.getFullYear(), d.getMonth(), 1),
      };
    case 'ano':
      return { from: day(d.getFullYear(), 0, 1), to: tomorrow };
    case 'anoPassado':
      return { from: day(d.getFullYear() - 1, 0, 1), to: day(d.getFullYear(), 0, 1) };
    case '30dias':
      return { from: today - 29 * 86_400_000, to: tomorrow };
  }
}

export type PaymentKind = ReturnType<typeof paymentKind>;

export const PAYMENT_KINDS: { key: PaymentKind; label: string }[] = [
  { key: 'cash', label: 'Dinheiro' },
  { key: 'card', label: 'Cartão' },
  { key: 'pix', label: 'Pix' },
  { key: 'credit', label: 'Fiado (conta)' },
  { key: 'other', label: 'Outros' },
];

export interface SaleFilter {
  period: SalePeriod;
  /** Vazio = todas as formas de pagamento. */
  payments: PaymentKind[];
  canceledOnly: boolean;
  /** Item, número (#) ou cliente. */
  query: string;
}

export const NO_SALE_FILTER: SaleFilter = {
  period: 'tudo',
  payments: [],
  canceledOnly: false,
  query: '',
};

/** Vendas que passam no filtro, mais novas primeiro. */
export function filterSales(sales: KyteSale[], f: SaleFilter, now = Date.now()): KyteSale[] {
  const { from, to } = periodRange(f.period, now);
  const t = norm(f.query).trim().replace(/^#/, '');
  return sales
    .filter((v) => v.date != null)
    .filter((v) => (from == null || (v.date ?? 0) >= from) && (to == null || (v.date ?? 0) < to))
    .filter((v) => !f.payments.length || f.payments.includes(paymentKind(v.payment)))
    .filter((v) => !f.canceledOnly || v.canceled)
    .filter(
      (v) =>
        !t ||
        v.number.includes(t) ||
        norm(v.customer?.name ?? '').includes(t) ||
        v.items.some((i) => norm(i.name).includes(t)),
    )
    .sort((a, b) => (b.date ?? 0) - (a.date ?? 0));
}

const WEEKDAYS = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
];
const MON = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

/** "Terça-feira, 27 de Fev de 2024", como os dias do histórico do cliente no Kyte. */
export function longDay(ms: number): string {
  const d = new Date(ms);
  return `${WEEKDAYS[d.getDay()]}, ${d.getDate()} de ${MON[d.getMonth()]} de ${d.getFullYear()}`;
}

export interface SaleDay {
  key: string;
  title: string;
  /** Vendas não canceladas do dia e o total delas. */
  count: number;
  total: number;
  data: KyteSale[];
}

/** Agrupa por dia (lista já ordenada, mais novas primeiro). */
export function groupSalesByDay(sales: KyteSale[]): SaleDay[] {
  const out: SaleDay[] = [];
  for (const v of sales) {
    const d = new Date(v.date ?? 0);
    const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    let g = out[out.length - 1];
    if (!g || g.key !== key) {
      g = { key, title: longDay(v.date ?? 0), count: 0, total: 0, data: [] };
      out.push(g);
    }
    g.data.push(v);
    if (!v.canceled) {
      g.count++;
      g.total += v.total ?? 0;
    }
  }
  return out;
}

/** Total das vendas não canceladas. */
export function salesTotal(sales: KyteSale[]): { count: number; total: number } {
  return sales.reduce(
    (a, v) => (v.canceled ? a : { count: a.count + 1, total: a.total + (v.total ?? 0) }),
    { count: 0, total: 0 },
  );
}
