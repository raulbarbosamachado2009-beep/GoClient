import { describe, expect, it } from 'vitest';
import { comandaDate, type KyteSale, paymentKind, salesForCustomer } from './model';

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
