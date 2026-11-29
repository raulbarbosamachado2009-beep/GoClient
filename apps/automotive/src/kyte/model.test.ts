import { describe, expect, it } from 'vitest';
import {
  accountTimeline,
  comandaDate,
  type KyteSale,
  paymentKind,
  salesForCustomer,
} from './model';

const sale = (id: string, date: number, name: string, phone = '', canceled = false): KyteSale => ({
  id,
  number: id,
  date,
  total: 10,
  payment: 'Pix',
  seller: 'Raul',
  canceled,
  customer: { name, phone, district: '' },
  items: [],
});

describe('salesForCustomer (Histórico do cartão de destino)', () => {
  const sales = [
    sale('1', 1, 'Adão Barb. Jd. Selma'),
    sale('2', 3, 'adao barb.  jd. selma'),
    sale('3', 2, 'Outro cliente', '(11) 98888-1234'),
    sale('4', 4, 'Adão Barb. Jd. Selma', '', true),
    sale('5', 5, 'Adão'),
  ];

  it('casa pelo nome sem acentos, mais novas primeiro, sem canceladas', () => {
    const r = salesForCustomer(sales, { name: 'Adão Barb. Jd. Selma' });
    expect(r.map((s) => s.id)).toEqual(['2', '1']);
  });

  it('casa pelo nome fantasia ou pelo telefone', () => {
    expect(salesForCustomer(sales, { name: 'X', tradeName: 'Adão' }).map((s) => s.id)).toEqual([
      '5',
    ]);
    expect(salesForCustomer(sales, { name: 'X', phone: '11988881234' }).map((s) => s.id)).toEqual([
      '3',
    ]);
  });

  it('limita a quantidade', () => {
    expect(salesForCustomer(sales, { name: 'Adão Barb. Jd. Selma' }, 1)).toHaveLength(1);
  });
});

describe('comanda da Última venda', () => {
  it('formata a data como no topo da comanda do Kyte', () => {
    expect(comandaDate(new Date(2026, 10, 28, 21, 50).getTime())).toBe('28/11/2026 às 21:50');
    expect(comandaDate(new Date(2026, 0, 3, 8, 5).getTime())).toBe('03/01/2026 às 08:05');
  });

  it('reconhece a forma de pagamento para o ícone', () => {
    expect(paymentKind('Dinheiro')).toBe('cash');
    expect(paymentKind('PIX')).toBe('pix');
    expect(paymentKind('Cartão de crédito')).toBe('card');
    expect(paymentKind('Débito')).toBe('card');
    expect(paymentKind('Fiado')).toBe('credit');
    expect(paymentKind('Vale')).toBe('other');
  });
});

describe('accountTimeline (aba Conta)', () => {
  const fiado = { ...sale('10', 100, 'Claudio Barbeiro'), total: 100, payment: 'Venda Fiado' };
  const pix = { ...sale('11', 300, 'Claudio Barbeiro'), total: 50, payment: 'Pix' };
  const other = { ...sale('12', 400, 'Fernando'), total: 80 };
  it('junta vendas e recebimentos do cliente, mais novos primeiro', () => {
    const t = accountTimeline(
      [fiado, pix, other],
      [
        { customer: 'claudio barbeiro', cents: 7500, method: 'Dinheiro', at: 200 },
        { customer: 'Fernando', cents: 100, method: '', at: 500 },
      ],
      { name: 'Claudio Barbeiro' },
    );
    expect(t.map((m) => [m.kind, m.cents])).toEqual([
      ['paid-sale', 0],
      ['payment', 7500],
      ['fiado', -10000],
    ]);
    expect(t[0]?.title).toBe('Venda #11 · Pix');
    expect(t[1]?.title).toBe('Recebimento · Dinheiro');
    expect(t[2]?.title).toBe('Venda #10 · fiado');
  });
});
