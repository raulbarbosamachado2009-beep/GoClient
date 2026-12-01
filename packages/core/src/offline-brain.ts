import { normalizeSpeech } from './assistant';

/**
 * Cérebro offline do Lucas: um classificador de intenções pequeno (Naive Bayes sobre palavras e
 * pedaços de 3 letras) treinado, ao carregar o app, com as frases de exemplo abaixo. Ele roda
 * no próprio aparelho, sem internet e sem arquivo de modelo (o "modelo" são estas frases),
 * e tolera palavras mal ouvidas pelo reconhecimento de voz ("coloca" ≈ "cooca", "rota" ≈
 * "hora"), porque compara pedaços das palavras e não só a palavra inteira.
 *
 * Depois de achar a intenção, tira dela o que importa (cliente, tela, preço…) com regras.
 * Hora/data e avisos de chegada já são entendidos antes, em `answerClock` e
 * `parseNotifyRequest`.
 */
export type OfflineIntent =
  | { kind: 'go_to'; target: string }
  | { kind: 'add_stop'; target: string }
  | { kind: 'route_day' }
  | { kind: 'open'; screen: 'mapa' | 'kyte' | 'whatsapp' | 'ajustes' }
  | { kind: 'sales' }
  | { kind: 'new_client'; name: string; phone?: string }
  | { kind: 'new_product'; name: string; price?: string }
  | { kind: 'message'; name: string; text?: string }
  | { kind: 'thanks' }
  | { kind: 'help' }
  | { kind: 'bye' };

type Label = OfflineIntent['kind'] | 'none';

/** Frases de treino. "X" marca onde vai o nome (é trocado por nomes de exemplo). */
const EXAMPLES: Record<Label, string[]> = {
  go_to: [
    'me leva ate o X',
    'me leva no X',
    'me leva pro X',
    'leva eu ate a X',
    'vamos para o X',
    'vamos pro X',
    'bora pro X',
    'bora para a X',
    'quero ir no X',
    'quero ir ate o X',
    'traca a rota ate o X',
    'faz a rota para o X',
    'navega ate o X',
    'rota para o X',
    'ir ate o X agora',
    'me guia ate o X',
    'como chego no X',
    'partiu X',
  ],
  add_stop: [
    'coloca o X na rota',
    'coloca X na rota do dia',
    'adiciona o X na rota',
    'adiciona X na rota do dia',
    'poe o X na rota',
    'bota o X na rota',
    'inclui o X na rota',
    'acrescenta a X na rota de hoje',
    'mete o X na rota',
    'passa no X hoje tambem',
    'agenda o X na rota',
  ],
  route_day: [
    'mostra a rota do dia',
    'qual e a rota de hoje',
    'quais sao as paradas',
    'abre a rota do dia',
    'quem falta visitar hoje',
    'mostra as paradas de hoje',
    'qual a proxima parada',
    'rota do dia',
  ],
  open: [
    'abre o mapa',
    'abrir o kyte',
    'vai para o whatsapp',
    'abre o zap',
    'mostra o mapa',
    'abre os ajustes',
    'abre as configuracoes',
    'vai pro kyte',
    'abre o whats',
    'entra no kyte',
    'volta pro mapa',
  ],
  sales: [
    'quanto eu vendi hoje',
    'quanto vendemos hoje',
    'como estao as vendas',
    'quanto foi vendido ontem',
    'resumo das vendas',
    'quanto vendi essa semana',
    'quanto faturei no mes',
    'qual o total de vendas',
    'como foram as vendas hoje',
  ],
  new_client: [
    'cadastra o cliente X',
    'cadastrar cliente X',
    'novo cliente X',
    'cria o cliente X',
    'adiciona o cliente X no kyte',
    'cadastra a barbearia X telefone 11 99999 0000',
    'salva o cliente X',
  ],
  new_product: [
    'cadastra o produto X por 25 reais',
    'novo produto X preco 30',
    'cria o produto X',
    'adiciona o produto X no kyte por 12 reais',
    'cadastrar produto X valor 40',
  ],
  message: [
    'manda mensagem pro X',
    'manda um zap pro X dizendo que vou atrasar',
    'manda whatsapp para o X',
    'escreve pro X',
    'fala pro X que amanha eu passo',
    'manda uma mensagem para a X falando oi',
    'chama o X no zap',
  ],
  thanks: ['obrigado', 'valeu', 'muito obrigado', 'brigado', 'valeu lucas', 'obrigada'],
  help: [
    'o que voce sabe fazer',
    'o que voce faz',
    'me ajuda',
    'como voce funciona',
    'quais comandos voce entende',
    'o que eu posso pedir',
  ],
  bye: ['tchau', 'ate mais', 'pode fechar', 'fecha', 'tchau lucas', 'era so isso', 'falou'],
  none: [
    'o tempo hoje vai chover',
    'qual o sentido da vida',
    'quem ganhou o jogo ontem',
    'conta uma historia',
    'quanto e dois mais dois',
    'que transito',
    'hum',
    'nada nao',
    'deixa pra la',
    'qual a capital da franca',
    'liga o ar condicionado',
    'toca uma musica',
  ],
};

const SAMPLE_NAMES = ['adao', 'barbearia do ze', 'marcos', 'jardim selma', 'centro', 'rua sete'];

/** Palavras que não ajudam a separar as intenções. */
const STOP = new Set([
  'o',
  'a',
  'os',
  'as',
  'um',
  'uma',
  'de',
  'do',
  'da',
  'e',
  'eu',
  'me',
  'lucas',
]);

function features(text: string): string[] {
  const out: string[] = [];
  for (const w of normalizeSpeech(text).split(' ')) {
    if (!w || STOP.has(w)) continue;
    out.push(`w:${w}`);
    const p = ` ${w} `;
    for (let i = 0; i + 3 <= p.length; i++) out.push(`c:${p.slice(i, i + 3)}`);
  }
  return out;
}

interface Model {
  labels: Label[];
  prior: Map<Label, number>;
  counts: Map<Label, Map<string, number>>;
  totals: Map<Label, number>;
  vocab: number;
}

function train(): Model {
  const labels = Object.keys(EXAMPLES) as Label[];
  const counts = new Map<Label, Map<string, number>>();
  const totals = new Map<Label, number>();
  const prior = new Map<Label, number>();
  const vocab = new Set<string>();
  let docs = 0;
  for (const l of labels) {
    const m = new Map<string, number>();
    let total = 0;
    let n = 0;
    for (const ex of EXAMPLES[l]) {
      const variants = ex.includes('X') ? SAMPLE_NAMES.map((s) => ex.replace('X', s)) : [ex];
      for (const v of variants) {
        n++;
        for (const f of features(v)) {
          // Os nomes de exemplo não podem pesar: só o resto da frase ensina a intenção.
          m.set(f, (m.get(f) ?? 0) + 1 / variants.length);
          total += 1 / variants.length;
          vocab.add(f);
        }
      }
    }
    counts.set(l, m);
    totals.set(l, total);
    prior.set(l, n);
    docs += n;
  }
  for (const l of labels) prior.set(l, Math.log((prior.get(l) ?? 1) / docs));
  return { labels, prior, counts, totals, vocab: vocab.size };
}

let model: Model | null = null;

/** Probabilidade de cada intenção para a frase (soma 1). */
export function classifyIntent(text: string): { label: Label; p: number }[] {
  model ??= train();
  const m = model;
  const fs = features(text).filter((f) => m.labels.some((l) => m.counts.get(l)?.has(f)));
  if (!fs.length) return [{ label: 'none', p: 1 }];
  const scores = m.labels.map((l) => {
    const c = m.counts.get(l) ?? new Map();
    const total = m.totals.get(l) ?? 0;
    let s = m.prior.get(l) ?? 0;
    for (const f of fs) s += Math.log(((c.get(f) ?? 0) + 0.1) / (total + 0.1 * m.vocab));
    return { label: l, s };
  });
  const max = Math.max(...scores.map((x) => x.s));
  const exp = scores.map((x) => ({ label: x.label, e: Math.exp(x.s - max) }));
  const sum = exp.reduce((a, x) => a + x.e, 0);
  return exp.map((x) => ({ label: x.label, p: x.e / sum })).sort((a, b) => b.p - a.p);
}

const SCREEN: [RegExp, 'mapa' | 'kyte' | 'whatsapp' | 'ajustes'][] = [
  [/\b(mapa|navega\w*)\b/, 'mapa'],
  [/\b(kyte|kite|caite|vendas?)\b/, 'kyte'],
  [/\b(whats\w*|zap|uats\w*)\b/, 'whatsapp'],
  [/\b(ajustes?|configurac\w*|config)\b/, 'ajustes'],
];

const clean = (s: string) =>
  s
    .replace(/^(?:o|a|os|as|ao|pro|pra|para o|para a|para|no|na|ate o|ate a|ate)\s+/, '')
    .replace(/\s+(?:agora|ja|por favor|pf|hoje|tambem)$/g, '')
    .trim();

/** Tira o pedido em volta e deixa só o destino/cliente. */
function targetOf(t: string, kind: 'go_to' | 'add_stop'): string {
  if (kind === 'add_stop') {
    const m =
      /^(?:\w+ )?(?:coloca|colocar|adiciona|adicionar|poe|por|bota|botar|inclui|incluir|acrescenta|mete|agenda|passa no|passa na)\s+(.+?)(?:\s+(?:na|para a|pra) rota.*)?$/.exec(
        t,
      );
    return clean(m?.[1] ?? t.replace(/\s+na rota.*$/, ''));
  }
  const m =
    /^(?:\w+ )?(?:me leva|leva eu|leva|vamos|vambora|bora|partiu|quero ir|me guia|navega|traca a rota|faz a rota|faca a rota|rota|como chego|ir)\s*(?:ate|para|pra|pro|no|na|em|ao)?\s+(.+)$/.exec(
      t,
    );
  return clean(m?.[1] ?? t);
}

function nameAfter(t: string, nouns: RegExp): string {
  const m = new RegExp(`\\b(?:${nouns.source})\\s+(.+)$`).exec(t);
  return (m?.[1] ?? '').trim();
}

/** Dígitos de telefone ditos na frase (ex.: "11 98765 4321"). */
function phoneIn(t: string): string | undefined {
  const m = /(?:telefone|fone|celular|numero|whats\w*|zap)\s+([\d ]{8,})/.exec(t);
  const d = m?.[1]?.replace(/\D/g, '');
  return d && d.length >= 8 ? d : undefined;
}

function priceIn(t: string): string | undefined {
  const m = /(?:por|preco|valor|custa|a)\s+(?:r\s+)?(\d+)(?:\s+(?:e|virgula)\s+(\d{1,2}))?/.exec(t);
  if (!m?.[1]) return undefined;
  return `${m[1]},${(m[2] ?? '00').padEnd(2, '0')}`;
}

/**
 * O destino falado parece um lugar (rua, avenida, bairro, loja, ponto conhecido…) e não um
 * cliente? Aí o Lucas procura no mapa antes de procurar nos clientes. Recebe o destino já
 * normalizado (sem acento, minúsculo), como `parseOfflineIntent` devolve.
 */
export function looksLikePlace(target: string): boolean {
  return (
    /\b(rua|avenida|av|alameda|travessa|estrada|rodovia|praca|largo|bairro|vila|jardim|centro|cidade|shopping|mercado|supermercado|posto|farmacia|padaria|restaurante|hospital|aeroporto|rodoviaria|estacao|metro|parque|escola|faculdade|igreja|banco|hotel|loja|academia|cep)\b/.test(
      target,
    ) || /\d{2,}/.test(target)
  );
}

/** Entende um pedido sem internet. `null` = não entendeu com segurança. */
export function parseOfflineIntent(text: string): OfflineIntent | null {
  const t = normalizeSpeech(text).replace(/^(?:lucas|ei lucas|oi lucas)\s+/, '');
  if (!t) return null;
  const [best, second] = classifyIntent(t);
  if (!best || best.label === 'none') return null;
  // Pouca certeza: melhor dizer que não entendeu do que fazer a coisa errada.
  if (best.p < 0.5 || (second && best.p - second.p < 0.15)) return null;
  switch (best.label) {
    case 'go_to':
    case 'add_stop': {
      const target = targetOf(t, best.label);
      if (!target || /^(rota|rota do dia)$/.test(target)) return { kind: 'route_day' };
      return { kind: best.label, target };
    }
    case 'open': {
      const hit = SCREEN.find(([re]) => re.test(t));
      return hit ? { kind: 'open', screen: hit[1] } : null;
    }
    case 'new_client': {
      const rest = nameAfter(t, /cliente|barbearia|salao/).replace(
        /\s+(?:no kyte|telefone|fone|celular|numero).*$/,
        '',
      );
      if (!rest) return null;
      const name = /\bbarbearia\b/.test(t) && !/\bcliente\b/.test(t) ? `barbearia ${rest}` : rest;
      return { kind: 'new_client', name, phone: phoneIn(t) };
    }
    case 'new_product': {
      const name = nameAfter(t, /produto/)
        .replace(/\s+(?:no kyte|por|preco|valor|custa|a)\s+(?:r\s+)?\d.*$/, '')
        .replace(/\s+no kyte$/, '');
      if (!name) return null;
      return { kind: 'new_product', name, price: priceIn(t) };
    }
    case 'message': {
      const m =
        /\b(?:pro|pra|para o|para a|para|ao|o|a)\s+(.+?)(?:\s+(?:no zap|no whats\w*))?(?:\s+(?:dizendo|falando|avisando|que)(?:\s+que)?\s+(.+))?$/.exec(
          t.replace(/^.*?\b(?:mensagem|zap|whats\w*|escreve|fala|chama)\b\s*/, ''),
        );
      const name = m?.[1]?.trim();
      if (!name) return null;
      return { kind: 'message', name, text: m?.[2]?.trim() || undefined };
    }
    default:
      return { kind: best.label };
  }
}
