import { describe, expect, it } from 'vitest';
import { type KyteSale, salesForCustomer } from './model';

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
