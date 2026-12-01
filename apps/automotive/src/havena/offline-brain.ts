import { looksLikePlace, parseOfflineIntent } from '@goclient/core';
import { type Done, type HavenaDeps, runTool, type ToolOutcome } from './tools';

/**
 * O Lucas sem internet: entende o pedido com o classificador de intenções do aparelho
 * (`parseOfflineIntent` em `@goclient/core`) e age com as mesmas ferramentas da nuvem
 * (`tools.ts`). O que muda algo continua pedindo confirmação.
 *
 * Sem internet não dá para procurar endereços novos no mapa; clientes do Kyte funcionam
 * porque a lista fica salva no aparelho.
 */
export type OfflineAnswer =
  | { say: string; after?: () => void }
  | { confirm: { summary: string; run: () => Promise<Done> } };

const cap = (s: string) => s.replace(/(^|\s)(\p{L})/gu, (_, a, b: string) => a + b.toUpperCase());

type Found =
  | { kind: 'one'; name: string; address?: string; phone?: string }
  | { kind: 'many'; names: string[] }
  | { kind: 'near'; names: string[] }
  | { kind: 'none' };

async function findClient(name: string, d: HavenaDeps): Promise<Found> {
  const out = await runTool('cliente_buscar', { nome: name }, d).catch(() => null);
  const r = out && 'result' in out ? (out.result as Record<string, unknown> | string) : null;
  if (!r || typeof r === 'string') return { kind: 'none' };
  if (Array.isArray(r.varios)) return { kind: 'many', names: r.varios as string[] };
  if (Array.isArray(r.parecidos)) return { kind: 'near', names: r.parecidos as string[] };
  if (typeof r.name === 'string')
    return {
      kind: 'one',
      name: r.name,
      address: typeof r.address === 'string' && r.address ? r.address : undefined,
      phone: typeof r.phone === 'string' && r.phone ? r.phone : undefined,
    };
  return { kind: 'none' };
}

const orList = (names: string[]) => {
  const n = names.slice(0, 3);
  return n.length > 1 ? `${n.slice(0, -1).join(', ')} ou ${n.at(-1)}` : (n[0] ?? '');
};

const asAnswer = (o: ToolOutcome, fallback: string): OfflineAnswer =>
  'confirm' in o ? o : { say: 'result' in o && typeof o.result === 'string' ? o.result : fallback };

/** Melhor lugar do mapa para o destino falado (o mais perto do carro), ou null. */
async function findPlace(target: string, d: HavenaDeps): Promise<string | null> {
  const out = await runTool('lugar_buscar', { busca: target }, d).catch(() => null);
  const r = out && 'result' in out ? out.result : null;
  if (!Array.isArray(r) || !r.length) return null;
  const hits = r as { endereco: string; km_do_carro: number | null }[];
  const near = [...hits].sort((a, b) => (a.km_do_carro ?? 1e9) - (b.km_do_carro ?? 1e9))[0];
  return near?.endereco ?? null;
}

/** Rota até um lugar do mapa (endereço completo); pergunta antes, como para os clientes. */
async function routeToPlace(label: string, now: boolean, d: HavenaDeps): Promise<OfflineAnswer> {
  // "Avenida Paulista, São Paulo, SP": o nome é o primeiro trecho.
  const name = label.split(',')[0]?.trim() || label;
  const o = await runTool('rota_colocar', { nome: name, endereco: label, agora: now }, d);
  return asAnswer(o, 'Pronto.');
}

/**
 * Leva até um cliente ou a qualquer lugar. Com internet, o que não é cliente é procurado no
 * mapa (rua, bairro, loja, ponto conhecido); destino com cara de lugar ("avenida…",
 * "shopping…", "posto…") é procurado no mapa primeiro. Sem internet, só clientes.
 */
async function routeTo(
  target: string,
  now: boolean,
  d: HavenaDeps,
  online = false,
): Promise<OfflineAnswer> {
  if (online && looksLikePlace(target)) {
    const place = await findPlace(target, d);
    if (place) return routeToPlace(place, now, d);
  }
  const f = await findClient(target, d);
  if (f.kind === 'many') return { say: `Achei ${orList(f.names)}. Qual deles? Diga o nome todo.` };
  if (f.kind === 'none') {
    const place = online && !looksLikePlace(target) ? await findPlace(target, d) : null;
    if (place) return routeToPlace(place, now, d);
    return {
      say: online
        ? `Não achei ${cap(target)} nos clientes nem no mapa. Tente com o nome da rua e o bairro.`
        : `Estou sem internet e não achei ${cap(target)} nos clientes. Endereços novos só com internet.`,
    };
  }
  const go = async (name: string, address?: string, phone?: string) => {
    if (!address) return { say: `${name} não tem endereço no Kyte.` } as OfflineAnswer;
    const o = await runTool(
      'rota_colocar',
      { nome: name, endereco: address, telefone: phone, agora: now },
      d,
    );
    return asAnswer(o, 'Pronto.');
  };
  if (f.kind === 'one') return go(f.name, f.address, f.phone);
  // Nome mal ouvido: pergunta se é o mais parecido e, com o "sim", já faz.
  const guess = f.names[0] as string;
  return {
    confirm: {
      summary: `Você quis dizer ${guess}? ${now ? 'Traço a rota até lá agora?' : 'Coloco na rota do dia?'}`,
      run: async () => {
        const g = await findClient(guess, d);
        if (g.kind !== 'one' || !g.address) return `Não achei o endereço de ${guess}.`;
        if (now) d.stops.goNow({ name: g.name, address: g.address, phone: g.phone ?? '' });
        else d.stops.add({ name: g.name, address: g.address, phone: g.phone ?? '' });
        return now ? `Pronto, traçando a rota até ${g.name}.` : `${g.name} está na rota do dia.`;
      },
    },
  };
}

/**
 * Com internet: "me leva até X" / "coloca X na rota" resolvidos na hora, sem esperar a IA da
 * nuvem (cliente do Kyte ou qualquer lugar do mapa). `null` = não é pedido de destino.
 */
export async function answerDestination(
  text: string,
  d: HavenaDeps,
): Promise<OfflineAnswer | null> {
  const intent = parseOfflineIntent(text);
  if (!intent || (intent.kind !== 'go_to' && intent.kind !== 'add_stop')) return null;
  return routeTo(intent.target, intent.kind === 'go_to', d, true);
}

const HELP =
  'Sem internet eu entendo pedidos como: me leva até um cliente, coloca um cliente na rota, mostra a rota do dia, avisa o próximo cliente, quanto vendi hoje, abre o mapa e que horas são.';

/** Responde a um pedido sem internet; `null` = não entendeu. */
export async function answerOffline(text: string, d: HavenaDeps): Promise<OfflineAnswer | null> {
  const intent = parseOfflineIntent(text);
  if (!intent) return null;
  switch (intent.kind) {
    case 'go_to':
      return routeTo(intent.target, true, d);
    case 'add_stop':
      return routeTo(intent.target, false, d);
    case 'route_day':
      d.stops.showDay();
      return { say: 'Mostrando a rota do dia.' };
    case 'open':
      await runTool('abrir_tela', { tela: intent.screen }, d);
      return { say: 'Abrindo.' };
    case 'sales': {
      const o = await runTool('vendas_resumo', {}, d).catch(() => null);
      const r = o && 'result' in o ? o.result : null;
      if (typeof r === 'string') return { say: r };
      return { say: 'Sem internet não consigo ver as vendas do Kyte agora.' };
    }
    case 'new_client': {
      const o = await runTool(
        'kyte_novo_cliente',
        { nome: cap(intent.name), telefone: intent.phone ?? '' },
        d,
      );
      return asAnswer(o, 'Pronto.');
    }
    case 'new_product': {
      if (!intent.price) return { say: `Qual o preço de ${cap(intent.name)}?` };
      const o = await runTool(
        'kyte_novo_produto',
        { nome: cap(intent.name), preco: intent.price },
        d,
      );
      return asAnswer(o, 'Pronto.');
    }
    case 'message': {
      const f = await findClient(intent.name, d);
      if (f.kind === 'many') return { say: `Achei ${orList(f.names)}. Qual deles?` };
      if (f.kind !== 'one' || !f.phone)
        return { say: `Não achei o telefone de ${cap(intent.name)} nos clientes.` };
      const o = await runTool(
        'whatsapp',
        {
          nome: f.name,
          telefone: f.phone,
          mensagem: intent.text ? `${cap(intent.text.slice(0, 1))}${intent.text.slice(1)}` : 'Oi!',
        },
        d,
      );
      return asAnswer(o, 'Pronto.');
    }
    case 'thanks':
      return { say: 'De nada!' };
    case 'help':
      return { say: HELP };
    case 'bye':
      return { say: 'Até mais!', after: () => d.proto.setOverlay(null) };
  }
}

export const OFFLINE_HELP = HELP;
