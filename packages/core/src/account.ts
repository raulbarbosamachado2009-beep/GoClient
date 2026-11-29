/**
 * Comunicação financeira do Lucas (pedido do usuário em 29/11/2026): quando a pessoa conta
 * que um cliente comprou, o Lucas consulta a CONTA do cliente no Kyte, pergunta se houve
 * pagamento, registra o recebimento (com confirmação do valor), confere o saldo de novo e
 * escreve a mensagem do WhatsApp com o saldo atualizado.
 *
 * Regras puras, testadas aqui: entender o pedido e o valor falado, o saldo esperado depois do
 * recebimento, a conferência e o texto da mensagem. Nada aqui registra venda: a venda é feita
 * pela pessoa no Kyte, e o Lucas só registra **recebimentos** na CONTA.
 *
 * Saldo como no Kyte: negativo = o cliente deve; positivo = crédito com a loja. Valores em
 * centavos para não errar conta com vírgula.
 */
import { normalizeSpeech } from './assistant';

export type PaymentMethod = 'dinheiro' | 'pix' | 'cartao';

/** O que a pessoa disse sobre pagamento: não disse, não pagou, ou pagou (com ou sem valor). */
export type PaymentInfo =
  | { kind: 'unknown' }
  | { kind: 'none' }
  | { kind: 'paid'; cents: number | null; method: PaymentMethod | null };

export type AccountRequest =
  /** "O Claudio comprou", "o Claudio fez uma compra e pagou 75 em dinheiro". */
  | { kind: 'purchase'; name: string; payment: PaymentInfo }
  /** "O Claudio pagou 75", "recebi 75 do Claudio", "registra um pagamento de 75 do Claudio". */
  | { kind: 'payment'; name: string; payment: PaymentInfo }
  /** "Qual o saldo do Claudio?", "quanto o Claudio deve?". */
  | { kind: 'balance'; name: string };

const UNITS: Record<string, number> = {
  zero: 0,
  um: 1,
  uma: 1,
  dois: 2,
  duas: 2,
  tres: 3,
  quatro: 4,
  cinco: 5,
  seis: 6,
  sete: 7,
  oito: 8,
  nove: 9,
  dez: 10,
  onze: 11,
  doze: 12,
  treze: 13,
  quatorze: 14,
  catorze: 14,
  quinze: 15,
  dezesseis: 16,
  dezessete: 17,
  dezoito: 18,
  dezenove: 19,
  vinte: 20,
  trinta: 30,
  quarenta: 40,
  cinquenta: 50,
  sessenta: 60,
  setenta: 70,
  oitenta: 80,
  noventa: 90,
  cem: 100,
  cento: 100,
  duzentos: 200,
  duzentas: 200,
  trezentos: 300,
  trezentas: 300,
  quatrocentos: 400,
  quinhentos: 500,
  seiscentos: 600,
  setecentos: 700,
  oitocentos: 800,
  novecentos: 900,
};

/** "setenta e cinco" → 75; "mil e duzentos" → 1200; "dois mil" → 2000. */
function wordsToNumber(words: string[]): number | null {
  let total = 0;
  let group = 0;
  let any = false;
  for (const w of words) {
    if (w === 'e') continue;
    if (w === 'mil') {
      total += (group || 1) * 1000;
      group = 0;
      any = true;
      continue;
    }
    const n = UNITS[w];
    if (n === undefined) return null;
    group += n;
    any = true;
  }
  return any ? total + group : null;
}

const NUMBER_WORD = `(?:${[...Object.keys(UNITS), 'mil'].join('|')})`;
const WORDS_RE = new RegExp(`\\b${NUMBER_WORD}(?: (?:e )?${NUMBER_WORD})*\\b`);

/**
 * Primeiro valor em dinheiro do texto, em centavos: "75", "R$ 75,50", "75 reais e 50
 * centavos", "setenta e cinco reais", "cem conto", "1.200". `null` se não houver valor.
 */
export function moneyIn(text: string): number | null {
  const raw = text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  // Números escritos: "1.200,50", "75,5", "75.50", "75".
  const num = /(\d{1,3}(?:\.\d{3})+|\d+)(?:[,.](\d{1,2}))?(?!\d)/.exec(raw);
  if (num?.[1]) {
    const reais = Number(num[1].replace(/\./g, ''));
    let cents = num[2] ? Number(num[2].padEnd(2, '0')) : 0;
    // "75 reais e 50 centavos".
    const after = raw.slice((num.index ?? 0) + num[0].length);
    const c = /^\s*(?:reais|real|conto|pila)?\s*e\s*(\d{1,2})\s*centavos?/.exec(after);
    if (!num[2] && c?.[1]) cents = Number(c[1]);
    return reais * 100 + cents;
  }
  const t = normalizeSpeech(text);
  const m = WORDS_RE.exec(t);
  if (!m) return null;
  // "um" sozinho em "fez um pagamento" não é valor: só vale com "real/reais" logo depois.
  const words = m[0].split(' ');
  const after = t.slice((m.index ?? 0) + m[0].length);
  if (
    words.length === 1 &&
    (words[0] === 'um' || words[0] === 'uma') &&
    !/^ (?:real|reais|conto)/.test(after)
  )
    return null;
  const reais = wordsToNumber(words);
  if (reais === null) return null;
  const c = new RegExp(
    `^ (?:reais|real|conto|pila)? ?e (${NUMBER_WORD}(?: e ${NUMBER_WORD})?) centavos?`,
  ).exec(after);
  const cents = c?.[1] ? (wordsToNumber(c[1].split(' ')) ?? 0) : 0;
  return reais * 100 + cents;
}

/** Forma de pagamento dita: "em dinheiro", "no pix", "no cartão/débito/crédito". */
export function methodIn(text: string): PaymentMethod | null {
  const t = normalizeSpeech(text);
  if (/\bdinheiro|especie|cash\b/.test(t)) return 'dinheiro';
  if (/\bpix\b|\bpics\b|\bpicks\b/.test(t)) return 'pix';
  if (/\bcartao|debito|credito\b/.test(t)) return 'cartao';
  return null;
}

const NO_PAYMENT =
  /\b(?:nao pagou|nao deu nada|nao fez (?:nenhum )?pagamento|sem pagamento|nenhum pagamento|nao pagou nada|ficou (?:tudo )?(?:fiado|na conta|pendurado)|marcou na conta|deixou na conta|pendurou|vai pagar depois|paga depois)\b/;
const PAID =
  /\b(?:pagou|deu|acertou|abateu|me pagou|entregou|passou|fez (?:um )?pagamento|pagamento de)\b/;

/** O que a frase diz sobre pagamento. */
export function paymentIn(text: string): PaymentInfo {
  const t = normalizeSpeech(text);
  if (NO_PAYMENT.test(t)) return { kind: 'none' };
  const paidAt = PAID.exec(t);
  if (!paidAt) return { kind: 'unknown' };
  // O valor pago vem depois do "pagou" (antes pode estar o valor da compra).
  const rest = t.slice(paidAt.index);
  return { kind: 'paid', cents: moneyIn(rest), method: methodIn(rest) };
}

/** Resposta à pergunta "Ele fez algum pagamento?": sim (com ou sem valor), não ou não entendi. */
export function paymentAnswer(text: string): PaymentInfo | null {
  const t = normalizeSpeech(text);
  if (/^(?:nao|nada|nenhum|ainda nao|nao fez)\b/.test(t) || NO_PAYMENT.test(t))
    return { kind: 'none' };
  const cents = moneyIn(text);
  const method = methodIn(text);
  if (cents !== null) return { kind: 'paid', cents, method };
  if (/^(?:sim|fez|pagou|teve|deu|isso|pago)\b/.test(t) || PAID.test(t))
    return { kind: 'paid', cents: null, method };
  return null;
}

const strip = (t: string) =>
  normalizeSpeech(t)
    .replace(/^(?:lucas|ei lucas|oi lucas|ola lucas) /, '')
    .replace(/^(?:olha|entao|so pra avisar|so para avisar|ow|o lucas) /, '');

/** Tira o artigo e o que vem depois do nome ("o claudio de novo" → "claudio"). */
function cleanName(raw: string): string {
  return raw
    .replace(/^(?:o |a |os |as |do |da |de |pro |pra |para |ao )/, '')
    .replace(/ (?:agora|hoje|aqui|ai|de novo|agorinha|ha pouco|agora pouco)$/, '')
    .trim();
}

/**
 * Entende os pedidos da comunicação financeira. Devolve `null` quando não é um deles.
 * Exemplos: "o Claudio comprou", "o Claudio fez uma compra de 50 e pagou 75 em dinheiro",
 * "o Claudio pagou 75 no pix", "recebi 75 do Claudio", "qual o saldo do Claudio?".
 */
export function parseAccountRequest(text: string): AccountRequest | null {
  const t = strip(text);
  // Consulta: "qual o saldo do claudio", "quanto o claudio deve", "como esta a conta do claudio".
  const bal =
    /^(?:qual (?:e )?(?:o )?saldo|quanto (?:esta|ta) (?:o )?saldo|como (?:esta|ta) a conta|ve a conta|consulta a conta|consulta o saldo|olha a conta|olha o saldo) (?:do |da |de )(.+)$/.exec(
      t,
    ) ?? /^quanto (?:o |a )?(.+?) (?:deve|esta devendo|ta devendo)$/.exec(t);
  if (bal?.[1]) {
    const name = cleanName(bal[1]);
    return name ? { kind: 'balance', name } : null;
  }
  // Compra: "<nome> comprou ...", "<nome> fez uma compra ...", "<nome> acabou de comprar".
  const buy =
    /^(.+?) (?:comprou|fez (?:uma )?(?:nova )?compra|acabou de comprar|levou|pegou mercadoria|fez um pedido)\b(.*)$/.exec(
      t,
    );
  if (buy?.[1] && !/\b(?:eu|voce|nos|a gente)$/.test(buy[1])) {
    const name = cleanName(buy[1]);
    if (name && name.split(' ').length <= 6)
      return { kind: 'purchase', name, payment: paymentIn(buy[2] ?? '') };
  }
  // Recebimento: "recebi 75 do claudio", "registra (um) pagamento de 75 do claudio".
  const got =
    /^(?:recebi|recebemos|registra (?:um |o )?(?:pagamento|recebimento)|lanca (?:um |o )?(?:pagamento|recebimento)|da baixa) (.*?) (?:do |da |de )(.+)$/.exec(
      t,
    );
  if (got?.[2]) {
    const name = cleanName(
      got[2].replace(/ (?:em|no|na) (?:dinheiro|pix|cartao|debito|credito)$/, ''),
    );
    const what = `pagou ${got[1] ?? ''} ${got[2]}`;
    if (name) {
      const p = paymentIn(what);
      return {
        kind: 'payment',
        name,
        payment: p.kind === 'unknown' ? { kind: 'paid', cents: null, method: null } : p,
      };
    }
  }
  // "<nome> pagou 75 (em dinheiro)", "<nome> acertou 100".
  const paid = /^(.+?) (?:pagou|acertou|abateu|me pagou|deu) (.*)$/.exec(t);
  if (paid?.[1] && moneyIn(paid[2] ?? '') !== null) {
    const name = cleanName(paid[1]);
    if (name && name.split(' ').length <= 6 && !/^(?:eu|voce|nos|ele|ela)$/.test(name))
      return { kind: 'payment', name, payment: paymentIn(`pagou ${paid[2]}`) };
  }
  return null;
}

/** Saldo esperado depois do recebimento: o pagamento diminui a dívida (soma ao saldo). */
export const balanceAfterPayment = (beforeCents: number, paidCents: number) =>
  beforeCents + paidCents;

/** O saldo lido de novo na CONTA é o esperado? (tolerância de 1 centavo). */
export const balanceMatches = (expectedCents: number, readCents: number) =>
  Math.abs(expectedCents - readCents) <= 1;

/** "R$ 1.234,50" a partir de centavos (sem sinal). */
export function brlCents(cents: number): string {
  const v = Math.abs(cents) / 100;
  return `R$ ${v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`.replace(
    / /g,
    ' ',
  );
}

/**
 * Saldo do Kyte lido como texto ("-R$ 150,00", "R$ -150,00", "R$ 1.200,00", "150,00 (devedor)")
 * em centavos, com sinal. `null` se não houver número.
 */
export function parseBalanceText(text: string): number | null {
  const t = text.replace(/ /g, ' ');
  const m = /(-|−)?\s*(?:R\$)?\s*(-|−)?\s*(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?/.exec(t);
  if (!m?.[3]) return null;
  const cents = Number(m[3].replace(/\./g, '')) * 100 + Number((m[4] ?? '0').padEnd(2, '0'));
  const negative = !!(m[1] || m[2]) || /deve|devedor|debito|débito|em aberto/i.test(t);
  return negative ? -cents : cents;
}

/** Situação para falar: "deve R$ 75,00", "tem R$ 20,00 de crédito", "está com a conta zerada". */
export function balanceSpoken(cents: number): string {
  if (cents < 0) return `deve ${brlCents(cents)}`;
  if (cents > 0) return `tem ${brlCents(cents)} de crédito`;
  return 'está com a conta zerada';
}

/** O saldo como vai na mensagem: "R$ 75,00" (devedor), "R$ 20,00 de crédito" ou "R$ 0,00". */
export function balanceForMessage(cents: number): string {
  if (cents > 0) return `${brlCents(cents)} de crédito`;
  return brlCents(cents);
}

function hello(hour: number): string {
  return hour < 12 ? 'bom dia' : hour < 18 ? 'boa tarde' : 'boa noite';
}

/**
 * Mensagem do usuário (29/11/2026), com o cumprimento do horário:
 * "Olá, [Nome], boa tarde, tudo bem? Após a sua compra de hoje, sua situação atual é de
 * R$ [Saldo]. Muito obrigado pela preferência e tenha um ótimo dia!"
 */
export function composeBalanceMessage(opts: {
  name: string;
  balanceCents: number;
  now?: Date;
  /**
   * Sem compra hoje (botão "Atualizar cliente" da aba Conta): sai o "Após a sua compra de
   * hoje" e fica "Sua situação atual é de…". Padrão: com compra.
   */
  afterPurchase?: boolean;
}): string {
  const now = opts.now ?? new Date();
  const name = opts.name.trim().replace(/\s+/g, ' ');
  const situation =
    opts.afterPurchase === false
      ? 'Sua situação atual é de'
      : 'Após a sua compra de hoje, sua situação atual é de';
  return `Olá, ${name}, ${hello(now.getHours())}, tudo bem? ${situation} ${balanceForMessage(opts.balanceCents)}. Muito obrigado pela preferência e tenha um ótimo dia!`;
}

/** "em dinheiro", "no Pix", "no cartão" (para a pergunta de confirmação). */
export function methodSpoken(m: PaymentMethod | null): string {
  return m === 'dinheiro'
    ? ' em dinheiro'
    : m === 'pix'
      ? ' no Pix'
      : m === 'cartao'
        ? ' no cartão'
        : '';
}
