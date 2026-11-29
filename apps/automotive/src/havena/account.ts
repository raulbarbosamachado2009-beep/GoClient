import {
  type AccountRequest,
  balanceAfterPayment,
  balanceMatches,
  balanceSpoken,
  brlCents,
  composeBalanceMessage,
  methodSpoken,
  moneyIn,
  normalizeSpeech,
  type PaymentInfo,
  type PaymentMethod,
  parseBalanceText,
  paymentAnswer,
  spokenName,
} from '@goclient/core';
import { composeWhatsApp } from '../integrations/contact';
import { kyteAgent, kyteAgentAvailable, kyteLogged } from '../kyte/agent';
import { type KyteCustomer, salesForCustomer } from '../kyte/model';
import {
  knownCustomers,
  knownSales,
  PREVIEW,
  rememberAccountPayment,
  restoreKyteCache,
  setCustomerBalance,
} from '../kyte/store';
import { whatsappLinked } from '../whatsapp/store';
import { yesNo } from './offline';
import type { Ask, HavenaDeps, Reply, ToolOutcome } from './tools';
import { say } from './voice';

/**
 * Comunicação financeira (pedido do usuário em 29/11/2026). "Lucas, o Claudio comprou":
 *
 * 1. Consulta o histórico de vendas e a CONTA do cliente no Kyte (a CONTA é a fonte oficial).
 * 2. Se a pessoa não disse se houve pagamento, pergunta. Com pagamento, confirma o valor e
 *    registra o recebimento na CONTA pelo caminho do próprio Kyte Web ("Adicionar").
 * 3. Lê a CONTA de novo e confere se o saldo é o esperado.
 * 4. Com o saldo conferido, abre o WhatsApp do cliente com a mensagem do usuário escrita; a
 *    pessoa toca em enviar (o app nunca envia sozinho).
 *
 * O Lucas **não registra vendas** aqui: a venda é feita pela pessoa no Kyte. No Preview a
 * CONTA é de exemplo e nada é gravado no Kyte.
 */

const live = () => !PREVIEW && kyteAgentAvailable() && kyteLogged();

const METHOD_LABEL: Record<PaymentMethod, string> = {
  dinheiro: 'Dinheiro',
  pix: 'Pix',
  cartao: 'Cartão',
};

const CANCEL = /^(?:cancela|cancelar|esquece|deixa|deixa pra la|para|parar)\b/;

/** Cliente pelo nome falado, na lista do Kyte já lida (ou pela busca do Kyte). */
async function findCustomer(name: string): Promise<KyteCustomer | string> {
  await restoreKyteCache();
  const q = normalizeSpeech(name);
  const all = knownCustomers() ?? [];
  const exact = all.filter((c) => normalizeSpeech(c.name) === q);
  const hits = exact.length
    ? exact
    : all.filter((c) => {
        const n = normalizeSpeech(c.name);
        return n.includes(q) || n.split(' ').includes(q.split(' ')[0] ?? q);
      });
  if (hits.length === 1 && hits[0]) return hits[0];
  if (hits.length > 1)
    return `Achei mais de um cliente: ${hits
      .slice(0, 3)
      .map((c) => c.name)
      .join(', ')}. Qual deles?`;
  if (live()) {
    const r = await kyteAgent.findClient(name);
    if (r.client)
      return {
        id: '',
        name: r.client.name,
        phone: r.client.phone,
        email: '',
        address: r.client.address,
        complement: '',
        district: '',
        city: '',
        balance: null,
      };
    if (r.matches?.length)
      return `Achei mais de um cliente: ${r.matches.slice(0, 3).join(', ')}. Qual deles?`;
  }
  return `Não achei ${name} nos clientes do Kyte. Diga o nome como está no Kyte.`;
}

/** Saldo da CONTA agora, em centavos (lido no Kyte; no Preview, o de exemplo). */
async function readBalance(c: KyteCustomer): Promise<number> {
  if (!live()) return Math.round((c.balance ?? 0) * 100);
  const r = await kyteAgent.readAccount(c.name);
  const cents = parseBalanceText(r.balanceText);
  if (cents === null) throw new Error('não consegui ler o saldo da Conta no Kyte');
  return cents;
}

/** "Hoje ele comprou R$ 50,00." a partir do histórico de vendas já lido. */
function todayPurchase(c: KyteCustomer): string {
  const [last] = salesForCustomer(knownSales() ?? [], { name: c.name, phone: c.phone }, 1);
  if (!last?.date || last.total == null) return '';
  const d = new Date(last.date);
  const now = new Date();
  if (d.toDateString() !== now.toDateString()) return '';
  return ` A última compra foi hoje, de ${brlCents(Math.round(last.total * 100))}.`;
}

const who = (c: KyteCustomer) => spokenName(c.name);

/** Pergunta de sim/não; `no` é a fala do "não". */
function yesNoAsk(question: string, yes: () => Promise<Reply>, no: string): { ask: Ask } {
  const ask: Ask = {
    question,
    yesNo: true,
    reply: async (text) => {
      const yn = yesNo(text);
      if (yn === null) return { ask: { ...ask, question: 'Não entendi. Diga sim ou não.' } };
      return yn ? yes() : no;
    },
  };
  return { ask };
}

/** Passo 4: mensagem do WhatsApp com o saldo conferido (a pessoa toca em enviar). */
function sendBalance(c: KyteCustomer, balance: number, intro: string, d: HavenaDeps): Reply {
  if (!c.phone)
    return `${intro} ${who(c)} não tem telefone no Kyte, então não dá para mandar a mensagem.`;
  const text = composeBalanceMessage({ name: who(c), balanceCents: balance });
  const how = composeWhatsApp({ to: who(c), phone: c.phone, text }, d.router, () =>
    say('Enviado!', { onStart: () => {}, onDone: () => {}, onStopped: () => {} }),
  );
  if (how === 'invalid') return `${intro} O telefone de ${who(c)} não parece válido no Kyte.`;
  return {
    say: whatsappLinked()
      ? `${intro} A mensagem para ${who(c)} está escrita no WhatsApp, é só tocar em enviar.`
      : `${intro} Abri o WhatsApp. Leia o QR code uma vez e a mensagem já fica pronta.`,
    after: () => d.proto.setOverlay(null),
  };
}

/** Passos 2 e 3: confirma o valor, registra na CONTA e confere o saldo. */
function confirmPayment(
  c: KyteCustomer,
  before: number,
  cents: number,
  method: PaymentMethod | null,
  intro: string,
  d: HavenaDeps,
): { ask: Ask } {
  return yesNoAsk(
    `${intro}Registro o recebimento de ${brlCents(cents)}${methodSpoken(method)} na conta de ${who(c)}?`.trim(),
    async () => {
      const expected = balanceAfterPayment(before, cents);
      let after = expected;
      if (live()) {
        await kyteAgent.addAccountPayment({
          name: c.name,
          cents,
          method: method ? METHOD_LABEL[method] : '',
        });
        // Confere na própria CONTA (fonte oficial), lendo de novo.
        after = await readBalance(c);
      }
      setCustomerBalance(c.name, after / 100);
      rememberAccountPayment({
        customer: c.name,
        cents,
        method: method ? METHOD_LABEL[method] : '',
        at: Date.now(),
      });
      if (!balanceMatches(expected, after))
        return `Registrei, mas a Conta no Kyte mostra ${brlCents(after)}${after < 0 ? ' devendo' : ''}, e eu esperava ${balanceSpoken(expected).replace(/^deve /, '')}. Confira no Kyte antes de avisar o cliente.`;
      const sim = live() ? '' : ' (no Preview, nada foi gravado no Kyte)';
      return sendBalance(
        c,
        after,
        `Recebimento registrado e conferido${sim}: ${who(c)} agora ${balanceSpoken(after)}.`,
        d,
      );
    },
    'Tudo bem, não registrei nada.',
  );
}

/** Pergunta o valor pago ("Quanto ele pagou?"). */
function askAmount(
  c: KyteCustomer,
  before: number,
  method: PaymentMethod | null,
  d: HavenaDeps,
): { ask: Ask } {
  const ask: Ask = {
    question: `Quanto ${who(c)} pagou?`,
    reply: async (text) => {
      if (CANCEL.test(normalizeSpeech(text))) return 'Tudo bem, não registrei nada.';
      const cents = moneyIn(text);
      if (!cents) return { ask: { ...ask, question: 'Não entendi o valor. Quanto ele pagou?' } };
      return confirmPayment(c, before, cents, method ?? methodFrom(text), '', d);
    },
  };
  return { ask };
}

const methodFrom = (text: string): PaymentMethod | null => {
  const p = paymentAnswer(text);
  return p?.kind === 'paid' ? p.method : null;
};

/** Segue conforme o pagamento: pergunta, confirma o valor ou vai direto à mensagem. */
function afterPayment(
  c: KyteCustomer,
  before: number,
  payment: PaymentInfo,
  intro: string,
  d: HavenaDeps,
): Reply {
  if (payment.kind === 'none')
    return sendBalance(
      c,
      before,
      `${intro} Sem pagamento, ${who(c)} ${balanceSpoken(before)}.`.trim(),
      d,
    );
  if (payment.kind === 'paid')
    return payment.cents
      ? confirmPayment(c, before, payment.cents, payment.method, intro ? `${intro} ` : '', d)
      : askAmount(c, before, payment.method, d);
  const ask: Ask = {
    question: `${intro} ${who(c)} fez algum pagamento?`.trim(),
    reply: async (text) => {
      if (CANCEL.test(normalizeSpeech(text))) return 'Tudo bem, parei por aqui.';
      const p = paymentAnswer(text);
      if (!p)
        return {
          ask: { ...ask, question: 'Não entendi. Ele pagou alguma coisa? Diga o valor ou não.' },
        };
      return afterPayment(c, before, p, '', d);
    },
  };
  return { ask };
}

/** Começa o fluxo (pela frase entendida no aparelho ou pela ferramenta do modelo). */
export async function planAccount(req: AccountRequest, d: HavenaDeps): Promise<ToolOutcome> {
  if (!PREVIEW && !live())
    return { result: 'O Kyte não está conectado neste aparelho. Entre no Kyte primeiro.' };
  const found = await findCustomer(req.name);
  if (typeof found === 'string') return { result: found };
  const before = await readBalance(found);
  const situation = `Na conta do Kyte, ${who(found)} ${balanceSpoken(before)}.`;
  if (req.kind === 'balance') return { result: situation };
  const intro = req.kind === 'purchase' ? `${situation}${todayPurchase(found)}` : situation;
  const next = afterPayment(found, before, req.payment, intro, d);
  if (typeof next === 'string') return { result: next };
  if ('ask' in next) return next;
  return { done: next };
}
