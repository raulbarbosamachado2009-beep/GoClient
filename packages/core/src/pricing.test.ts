import { describe, expect, it } from 'vitest';
import { lastPaidPrice, type PricedSale, priceDifferences, unitPaidCents } from './pricing';

const day = (d: number) => Date.UTC(2026, 10, d, 15);
const sale = (d: number, items: PricedSale['items'], canceled = false): PricedSale => ({
  date: day(d),
  canceled,
  items,
});
const item = (name: string, qty: number, unit: number, total = qty * unit) => ({
  name,
  qty,
  unitPrice: unit,
  total,
});

describe('unitPaidCents', () => {
  it('usa total ÷ quantidade (desconto do item conta)', () => {
    expect(unitPaidCents(item('Pomada', 2, 8, 13))).toBe(650);
  });
  it('cai para o valor unitário quando falta o total', () => {
    expect(unitPaidCents({ name: 'Pomada', qty: 1, unitPrice: 6.5, total: null })).toBe(650);
  });
  it('null quando o Kyte não informou valor', () => {
    expect(unitPaidCents({ name: 'Pomada', qty: 1, unitPrice: null, total: null })).toBeNull();
  });
});

describe('lastPaidPrice', () => {
  const claudio = [
    sale(10, [item('Pomada', 1, 7)]),
    sale(20, [item('Pomada', 3, 6.5), item('Shampoo', 1, 20)]),
    sale(25, [item('pomáda ', 1, 6.5)]),
    sale(28, [item('Pomada', 1, 1)], true),
  ];
  it('vale a compra mais recente, sem acento e sem diferença de maiúsculas', () => {
    expect(lastPaidPrice(claudio, 'Pomada')).toEqual({ cents: 650, date: day(25), times: 2 });
  });
  it('ignora vendas canceladas e brindes', () => {
    expect(lastPaidPrice([sale(1, [item('Gel', 1, 0)])], 'Gel')).toBeNull();
    expect(lastPaidPrice([sale(1, [item('Gel', 1, 9)], true)], 'Gel')).toBeNull();
  });
  it('null sem histórico do produto', () => {
    expect(lastPaidPrice(claudio, 'Cera')).toBeNull();
  });
});

describe('priceDifferences', () => {
  const sales = [sale(20, [item('Pomada', 1, 6.5), item('Shampoo', 1, 20)])];
  it('mostra o produto que ele paga diferente do cadastro', () => {
    const d = priceDifferences(
      [
        { name: 'Pomada', listCents: 800, unitCents: 800 },
        { name: 'Shampoo', listCents: 2000, unitCents: 2000 },
        { name: 'Cera', listCents: 1500, unitCents: 1500 },
      ],
      sales,
    );
    expect(d).toEqual([
      { name: 'Pomada', listCents: 800, paidCents: 650, date: day(20), times: 1 },
    ]);
  });
  it('nada quando ele paga o preço padrão ou o valor já foi aplicado', () => {
    expect(
      priceDifferences([{ name: 'Shampoo', listCents: 2000, unitCents: 2000 }], sales),
    ).toEqual([]);
    expect(priceDifferences([{ name: 'Pomada', listCents: 800, unitCents: 650 }], sales)).toEqual(
      [],
    );
  });
  it('também avisa quando ele paga mais que o cadastro', () => {
    const d = priceDifferences(
      [{ name: 'Pomada', listCents: 600, unitCents: 600 }],
      [sale(3, [item('Pomada', 1, 8)])],
    );
    expect(d[0]?.paidCents).toBe(800);
  });
  it('produto sem preço cadastrado fica de fora', () => {
    expect(priceDifferences([{ name: 'Pomada', listCents: 0, unitCents: 0 }], sales)).toEqual([]);
  });
});
