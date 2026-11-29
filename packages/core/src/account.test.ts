import { describe, expect, it } from 'vitest';
import {
  balanceAfterPayment,
  balanceMatches,
  balanceSpoken,
  composeBalanceMessage,
  moneyIn,
  parseAccountRequest,
  parseBalanceText,
  paymentAnswer,
} from './account';

describe('moneyIn', () => {
  it('lê números escritos e falados', () => {
    expect(moneyIn('75')).toBe(7500);
    expect(moneyIn('R$ 75,50')).toBe(7550);
    expect(moneyIn('1.200 reais')).toBe(120000);
    expect(moneyIn('75 reais e 50 centavos')).toBe(7550);
    expect(moneyIn('setenta e cinco reais')).toBe(7500);
    expect(moneyIn('cem conto')).toBe(10000);
    expect(moneyIn('mil e duzentos')).toBe(120000);
    expect(moneyIn('cento e vinte e cinco')).toBe(12500);
  });
  it('não confunde "um pagamento" com valor', () => {
    expect(moneyIn('fez um pagamento')).toBeNull();
    expect(moneyIn('um real')).toBe(100);
  });
});

describe('parseAccountRequest', () => {
  it('compra sem dizer o pagamento', () => {
    expect(parseAccountRequest('Lucas, o Claudio comprou')).toEqual({
      kind: 'purchase',
      name: 'claudio',
      payment: { kind: 'unknown' },
    });
    expect(parseAccountRequest('o Claudio fez uma compra agora')?.kind).toBe('purchase');
  });
  it('compra com pagamento (exemplo do usuário)', () => {
    expect(
      parseAccountRequest('O Claudio fez uma compra de 50 reais e pagou 75 em dinheiro'),
    ).toEqual({
      kind: 'purchase',
      name: 'claudio',
      payment: { kind: 'paid', cents: 7500, method: 'dinheiro' },
    });
  });
  it('compra sem pagamento', () => {
    expect(parseAccountRequest('o Claudio comprou e não pagou nada')).toMatchObject({
      payment: { kind: 'none' },
    });
    expect(parseAccountRequest('o Claudio comprou 50 e ficou fiado')).toMatchObject({
      payment: { kind: 'none' },
    });
  });
  it('só pagamento', () => {
    expect(parseAccountRequest('o Claudio pagou 75 no pix')).toEqual({
      kind: 'payment',
      name: 'claudio',
      payment: { kind: 'paid', cents: 7500, method: 'pix' },
    });
    expect(parseAccountRequest('recebi 75 reais do Claudio')).toMatchObject({
      kind: 'payment',
      name: 'claudio',
      payment: { kind: 'paid', cents: 7500 },
    });
  });
  it('consulta de saldo', () => {
    expect(parseAccountRequest('qual o saldo do Claudio?')).toEqual({
      kind: 'balance',
      name: 'claudio',
    });
    expect(parseAccountRequest('quanto o Claudio deve')).toEqual({
      kind: 'balance',
      name: 'claudio',
    });
  });
  it('ignora outros pedidos', () => {
    expect(parseAccountRequest('me leva até o Claudio')).toBeNull();
    expect(parseAccountRequest('avisa o próximo cliente que estamos indo')).toBeNull();
    expect(parseAccountRequest('eu comprei pão')).toBeNull();
    expect(parseAccountRequest('o Lucas comprou')).toBeNull();
  });
});

describe('paymentAnswer', () => {
  it('entende a resposta a "Ele fez algum pagamento?"', () => {
    expect(paymentAnswer('não')).toEqual({ kind: 'none' });
    expect(paymentAnswer('ficou na conta')).toEqual({ kind: 'none' });
    expect(paymentAnswer('sim')).toEqual({ kind: 'paid', cents: null, method: null });
    expect(paymentAnswer('pagou setenta e cinco em dinheiro')).toEqual({
      kind: 'paid',
      cents: 7500,
      method: 'dinheiro',
    });
    expect(paymentAnswer('75')).toEqual({ kind: 'paid', cents: 7500, method: null });
    expect(paymentAnswer('que horas são')).toBeNull();
  });
});

describe('saldo', () => {
  it('exemplo do usuário: devia 100, comprou 50, pagou 75 → deve 75', () => {
    const afterSale = -10000 - 5000;
    const expected = balanceAfterPayment(afterSale, 7500);
    expect(expected).toBe(-7500);
    expect(balanceMatches(expected, parseBalanceText('-R$ 75,00') ?? 0)).toBe(true);
    expect(balanceMatches(expected, -15000)).toBe(false);
    expect(balanceSpoken(expected)).toBe('deve R$ 75,00');
  });
  it('lê o saldo do Kyte em vários formatos', () => {
    expect(parseBalanceText('R$ -150,00')).toBe(-15000);
    expect(parseBalanceText('−R$ 1.200,50')).toBe(-120050);
    expect(parseBalanceText('R$ 20,00')).toBe(2000);
    expect(parseBalanceText('Saldo devedor R$ 75,00')).toBe(-7500);
    expect(parseBalanceText('sem número')).toBeNull();
  });
  it('mensagem modelo do usuário', () => {
    expect(
      composeBalanceMessage({
        name: 'Claudio',
        balanceCents: -7500,
        now: new Date(2026, 10, 29, 15),
      }),
    ).toBe(
      'Olá, Claudio, boa tarde, tudo bem? Após a sua compra de hoje, sua situação atual é de R$ 75,00. Muito obrigado pela preferência e tenha um ótimo dia!',
    );
    expect(
      composeBalanceMessage({ name: 'Ana', balanceCents: 2000, now: new Date(2026, 10, 29, 9) }),
    ).toContain('bom dia');
    expect(
      composeBalanceMessage({
        name: 'Ana',
        balanceCents: -1000,
        afterPurchase: false,
        now: new Date(2026, 10, 29, 20),
      }),
    ).toBe(
      'Olá, Ana, boa noite, tudo bem? Sua situação atual é de R$ 10,00. Muito obrigado pela preferência e tenha um ótimo dia!',
    );
    expect(composeBalanceMessage({ name: 'Ana', balanceCents: 2000 })).toContain(
      'R$ 20,00 de crédito',
    );
  });
});
