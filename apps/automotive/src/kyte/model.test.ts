import { describe, expect, it } from 'vitest';
import {
  accountTimeline,
  comandaDate,
  customerFor,
  customerSituation,
  installmentsIn,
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

describe('installmentsIn (parcelas na observação)', () => {
  it('entende os jeitos comuns de anotar', () => {
    expect(installmentsIn('Parcelado em 3x de R$ 200,00')).toBe(3);
    expect(installmentsIn('4 vezes no boleto')).toBe(4);
    expect(installmentsIn('2 parcelas: 10/12 e 10/01')).toBe(2);
    expect(installmentsIn('parcelado em 5')).toBe(5);
    expect(installmentsIn('parcela 2/6')).toBe(6);
    expect(installmentsIn('1ª 10/12 R$ 100\n2ª 10/01 R$ 100\n3ª 10/02 R$ 100')).toBe(3);
  });
  it('não confunde datas com parcelas', () => {
    expect(installmentsIn('entregar dia 10/12, pagar 15/12')).toBeNull();
    expect(installmentsIn('cliente pediu embrulho')).toBeNull();
  });
});

describe('customerSituation (cartão Situação do Mapa)', () => {
  const fiado = (id: string, date: number, total: number, note?: string): KyteSale => ({
    ...sale(id, date, 'Menezes'),
    total,
    payment: 'Venda Fiado',
    note,
  });
  const sales = [
    fiado('a', 5, 600, 'Parcelado em 3x de R$ 200,00'),
    fiado('b', 3, 450, '2x de R$ 225,00'),
    fiado('c', 1, 100),
    { ...sale('d', 4, 'Menezes'), note: 'entregar sexta' },
  ];
  const who = { name: 'Menezes' };

  it('usa o saldo da Conta e mostra as vendas fiado que explicam a dívida', () => {
    const s = customerSituation(sales, [], who, -900);
    expect(s.owesCents).toBe(90000);
    expect(s.estimated).toBe(false);
    expect(s.open.map((o) => [o.sale.id, o.openCents, o.installments])).toEqual([
      ['a', 60000, 3],
      ['b', 30000, 2],
    ]);
    expect(s.notes.map((o) => o.sale.id)).toEqual(['d']);
  });

  it('em dia: nenhuma venda em aberto; crédito fica separado', () => {
    expect(customerSituation(sales, [], who, 0).open).toEqual([]);
    expect(customerSituation(sales, [], who, 50).creditCents).toBe(5000);
  });

  it('sem saldo do Kyte, estima pelas vendas fiado menos os recebimentos', () => {
    const pay = [{ customer: 'menezes', cents: 15000, method: 'Pix', at: 9 }];
    const s = customerSituation(sales, pay, who, null);
    expect(s.estimated).toBe(true);
    expect(s.owesCents).toBe(100000);
    expect(s.open.map((o) => o.openCents)).toEqual([60000, 40000]);
  });

  it('acha o cliente do Kyte pelo nome fantasia ou pelo telefone', () => {
    const k = (name: string, phone: string) => ({
      id: name,
      name,
      phone,
      email: '',
      address: '',
      complement: '',
      district: '',
      city: '',
      balance: 0,
    });
    const list = [k('Menezes Moda', ''), k('Outro', '(19) 98140-2277')];
    expect(customerFor(list, { name: 'Ricardo', tradeName: 'menezes  moda' })?.id).toBe(
      'Menezes Moda',
    );
    expect(customerFor(list, { name: 'X', phone: '19981402277' })?.id).toBe('Outro');
    expect(customerFor(list, { name: 'X' })).toBeNull();
  });
});
