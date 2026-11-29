/**
 * Diferencial (pedido do usuário em 29/11/2026): cliente que paga um preço diferente do preço
 * cadastrado no produto. Ao montar uma venda no nome de um cliente, o app olha o histórico de
 * vendas dele no Kyte e, para cada produto do carrinho, vê quanto ele pagou. Se for diferente
 * do preço padrão, mostra a diferença e pergunta se quer usar esse valor nesta venda.
 *
 * Critério do "preço que ele paga": o valor por unidade da **compra mais recente** daquele
 * produto (total do item ÷ quantidade, então o desconto dado no item conta). É o que reflete o
 * combinado mais novo com o cliente: se o preço dele mudou, vale o último. Vendas canceladas e
 * itens de valor zero (brinde) não contam. Desconto da venda inteira não entra, porque o Kyte
 * não diz em qual produto ele caiu.
 *
 * Nada aqui grava no Kyte: o valor aplicado vale só para a venda atual (como o "Editar valor
 * unitário" do próprio Kyte). Valores em centavos.
 */

export interface PricedSaleItem {
  name: string;
  qty: number;
  unitPrice: number | null;
  total: number | null;
}

export interface PricedSale {
  /** Data em milissegundos. */
  date: number | null;
  canceled?: boolean;
  items: PricedSaleItem[];
}

export interface PricedLine {
  name: string;
  /** Preço do cadastro, em centavos. */
  listCents: number;
  /** Preço usado agora nesta venda, em centavos. */
  unitCents: number;
}

export interface PaidPrice {
  cents: number;
  /** Data da compra mais recente desse produto. */
  date: number;
  /** Quantas compras seguidas (das mais novas para trás) saíram por esse valor. */
  times: number;
}

export interface PriceDifference {
  name: string;
  listCents: number;
  paidCents: number;
  /** Data da compra mais recente desse produto. */
  date: number;
  times: number;
}

/** Nome do produto para comparar: sem acentos, minúsculas, espaços simples. */
export const productKey = (name: string) =>
  name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

/** Valor pago por unidade num item de venda, em centavos (null se o Kyte não informou). */
export function unitPaidCents(item: PricedSaleItem): number | null {
  if (item.total != null && item.qty > 0) return Math.round((item.total * 100) / item.qty);
  if (item.unitPrice != null) return Math.round(item.unitPrice * 100);
  return null;
}

/**
 * Quanto o cliente pagou no produto na compra mais recente (as vendas já devem ser só dele).
 */
export function lastPaidPrice(sales: PricedSale[], productName: string): PaidPrice | null {
  const key = productKey(productName);
  if (!key) return null;
  const paid: { cents: number; date: number }[] = [];
  for (const s of sales) {
    if (s.canceled || s.date == null) continue;
    for (const it of s.items) {
      if (productKey(it.name) !== key) continue;
      const c = unitPaidCents(it);
      if (c != null && c > 0) paid.push({ cents: c, date: s.date });
    }
  }
  if (!paid.length) return null;
  paid.sort((a, b) => b.date - a.date);
  const last = paid[0] as { cents: number; date: number };
  let times = 0;
  for (const p of paid) {
    if (p.cents !== last.cents) break;
    times++;
  }
  return { cents: last.cents, date: last.date, times };
}

/**
 * Produtos do carrinho em que o cliente costuma pagar diferente do preço cadastrado. Fica de
 * fora o produto sem preço cadastrado, sem histórico, com o mesmo preço ou que já está com o
 * valor do cliente nesta venda. Lista vazia = não mostrar nada.
 */
export function priceDifferences(lines: PricedLine[], sales: PricedSale[]): PriceDifference[] {
  const out: PriceDifference[] = [];
  for (const l of lines) {
    if (l.listCents <= 0) continue;
    const p = lastPaidPrice(sales, l.name);
    if (!p || p.cents === l.listCents || p.cents === l.unitCents) continue;
    out.push({
      name: l.name,
      listCents: l.listCents,
      paidCents: p.cents,
      date: p.date,
      times: p.times,
    });
  }
  return out;
}
