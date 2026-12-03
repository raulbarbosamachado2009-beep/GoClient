import { describe, expect, it } from 'vitest';
import {
  filterSales,
  groupSalesByDay,
  type KyteSale,
  longDay,
  NO_SALE_FILTER,
  periodRange,
  salesTotal,
} from './model';

const NOW = new Date(2026, 11, 3, 12, 0).getTime(); // quinta, 3 de dez de 2026
const sale = (
  id: string,
  date: Date,
  total: number,
  payment = 'Pix',
  canceled = false,
): KyteSale => ({
  id,
  number: id,
  date: date.getTime(),
  total,
  payment,
  seller: '',
  canceled,
  customer: { name: 'Barbearia Deny', phone: '', district: '' },
  items: [{ name: 'Pomada mate', qty: 1, unitPrice: total, total }],
});
const S = [
  sale('1', new Date(2026, 11, 3, 9), 100),
  sale('2', new Date(2026, 11, 3, 15), 50, 'Dinheiro'),
  sale('3', new Date(2026, 10, 20, 10), 70, 'Cartão de crédito', true),
  sale('4', new Date(2024, 1, 27, 14), 120, 'Dinheiro'),
];

describe('histórico de vendas do cliente', () => {
  it('períodos: hoje, mês passado e ano passado', () => {
    expect(periodRange('hoje', NOW).from).toBe(new Date(2026, 11, 3).getTime());
    expect(periodRange('mesPassado', NOW)).toEqual({
      from: new Date(2026, 10, 1).getTime(),
      to: new Date(2026, 11, 1).getTime(),
    });
    expect(periodRange('tudo', NOW)).toEqual({ from: null, to: null });
    // semana começa no domingo (29/11/2026)
    expect(periodRange('semana', NOW).from).toBe(new Date(2026, 10, 29).getTime());
  });

  it('filtra por período, pagamento, canceladas e busca', () => {
    expect(filterSales(S, NO_SALE_FILTER, NOW).map((v) => v.id)).toEqual(['2', '1', '3', '4']);
    expect(filterSales(S, { ...NO_SALE_FILTER, period: 'hoje' }, NOW)).toHaveLength(2);
    expect(filterSales(S, { ...NO_SALE_FILTER, payments: ['cash'] }, NOW).map((v) => v.id)).toEqual(
      ['2', '4'],
    );
    expect(filterSales(S, { ...NO_SALE_FILTER, canceledOnly: true }, NOW).map((v) => v.id)).toEqual(
      ['3'],
    );
    expect(filterSales(S, { ...NO_SALE_FILTER, query: '#4' }, NOW).map((v) => v.id)).toEqual(['4']);
  });

  it('agrupa por dia sem contar canceladas no total', () => {
    const days = groupSalesByDay(filterSales(S, NO_SALE_FILTER, NOW));
    expect(days.map((d) => [d.title, d.count, d.total])).toEqual([
      ['Quinta-feira, 3 de Dez de 2026', 2, 150],
      ['Sexta-feira, 20 de Nov de 2026', 0, 0],
      ['Terça-feira, 27 de Fev de 2024', 1, 120],
    ]);
    expect(salesTotal(S)).toEqual({ count: 3, total: 270 });
    expect(longDay(new Date(2023, 11, 14).getTime())).toBe('Quinta-feira, 14 de Dez de 2023');
  });
});
