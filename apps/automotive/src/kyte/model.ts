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
