import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Ask, HavenaDeps, Reply, ToolOutcome } from './tools';

/** Kyte de mentira: a CONTA guarda o saldo e registra recebimentos (como o Kyte Web). */
const kyte = vi.hoisted(() => ({ balance: -150, payments: [] as number[], live: true }));
const sent = vi.hoisted(() => [] as { phone: string; text: string }[]);
const customer = {
  id: 'c9',
  name: 'Claudio Barbeiro',
  phone: '11 90000-0003',
  email: '',
  address: '',
  complement: '',
  district: '',
  city: '',
  balance: -150,
};

vi.mock('../kyte/agent', () => ({
  kyteAgentAvailable: () => kyte.live,
  kyteLogged: () => kyte.live,
  kyteAgent: {
    findClient: async () => ({ matches: [] }),
    readAccount: async () => ({
      client: customer,
      balanceText: `${kyte.balance < 0 ? '-' : ''}R$ ${Math.abs(kyte.balance).toFixed(2).replace('.', ',')}`,
      context: '',
    }),
    addAccountPayment: async (p: { cents: number }) => {
      kyte.payments.push(p.cents);
      kyte.balance += p.cents / 100;
      return { done: true };
    },
  },
}));
vi.mock('../kyte/store', () => ({
  PREVIEW: false,
  restoreKyteCache: async () => {},
  knownCustomers: () => [customer],
  knownSales: () => [],
  setCustomerBalance: () => {},
  rememberAccountPayment: () => {},
}));
vi.mock('../integrations/contact', () => ({
  composeWhatsApp: (m: { phone: string; text: string }) => {
    sent.push(m);
    return 'in-app';
  },
}));
vi.mock('../whatsapp/store', () => ({ whatsappLinked: () => true }));
vi.mock('./voice', () => ({ say: () => {} }));

const { planAccount } = await import('./account');
const d = {
  proto: { setOverlay: () => {} },
  stops: {},
  router: { replace: () => {} },
} as unknown as HavenaDeps;

const ask = (o: ToolOutcome | Reply): Ask => {
  if (typeof o === 'object' && 'ask' in o) return o.ask;
  throw new Error(`esperava uma pergunta: ${JSON.stringify(o)}`);
};
const spoken = (o: ToolOutcome | Reply): string => {
  if (typeof o === 'string') return o;
  if ('done' in o) return spoken(o.done);
  if ('result' in o) return String(o.result);
  if ('say' in o) return o.say;
  throw new Error(`esperava uma fala: ${JSON.stringify(o)}`);
};

describe('comunicação financeira (exemplo do usuário)', () => {
  beforeEach(() => {
    kyte.balance = -150; // devia R$ 100 e a venda de R$ 50 já foi feita no Kyte
    kyte.payments = [];
    kyte.live = true;
    sent.length = 0;
  });

  it('pergunta do pagamento, confirma o valor, registra, confere e escreve a mensagem', async () => {
    const start = await planAccount(
      { kind: 'purchase', name: 'claudio', payment: { kind: 'unknown' } },
      d,
    );
    const q1 = ask(start);
    expect(q1.question).toContain('Claudio deve R$ 150,00');
    expect(q1.question).toContain('fez algum pagamento?');
    const q2 = ask(await q1.reply('pagou setenta e cinco em dinheiro'));
    expect(q2.question).toBe('Registro o recebimento de R$ 75,00 em dinheiro na conta de Claudio?');
    expect(kyte.payments).toEqual([]); // nada gravado antes do sim
    const end = await q2.reply('sim');
    expect(kyte.payments).toEqual([7500]);
    expect(spoken(end)).toContain('Claudio agora deve R$ 75,00');
    expect(sent).toHaveLength(1);
    expect(sent[0]?.text).toMatch(
      /^Olá, Claudio, (bom dia|boa tarde|boa noite), tudo bem\? Após a sua compra de hoje, sua situação atual é de R\$ 75,00\. Muito obrigado pela preferência e tenha um ótimo dia!$/,
    );
  });

  it('com "não" na confirmação, não grava nem manda nada', async () => {
    const q = ask(
      await planAccount(
        { kind: 'purchase', name: 'claudio', payment: { kind: 'paid', cents: 7500, method: null } },
        d,
      ),
    );
    expect(spoken(await q.reply('não'))).toBe('Tudo bem, não registrei nada.');
    expect(kyte.payments).toEqual([]);
    expect(sent).toHaveLength(0);
  });

  it('sem pagamento: só escreve a mensagem com o saldo da CONTA', async () => {
    const out = await planAccount(
      { kind: 'purchase', name: 'claudio', payment: { kind: 'none' } },
      d,
    );
    expect(spoken(out)).toContain('deve R$ 150,00');
    expect(kyte.payments).toEqual([]);
    expect(sent[0]?.text).toContain('R$ 150,00');
  });

  it('saldo diferente do esperado: avisa e não manda mensagem', async () => {
    const q = ask(
      await planAccount(
        { kind: 'payment', name: 'claudio', payment: { kind: 'paid', cents: 7500, method: 'pix' } },
        d,
      ),
    );
    kyte.balance -= 10; // outra coisa mudou a conta no meio
    expect(spoken(await q.reply('sim'))).toContain('Confira no Kyte');
    expect(sent).toHaveLength(0);
  });

  it('sem Kyte conectado, não faz nada', async () => {
    kyte.live = false;
    expect(spoken(await planAccount({ kind: 'balance', name: 'claudio' }, d))).toContain(
      'não está conectado',
    );
  });
});
