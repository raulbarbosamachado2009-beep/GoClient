import type { SimChat, SimMessage } from './data';

/**
 * Mudanças nas mensagens do WhatsApp simulado (Preview): reagir, apagar, editar, encaminhar
 * e citar. No app instalado as mesmas ações vão ao WhatsApp Web (`live/store.ts`) e a
 * conversa volta lida de lá.
 */
export const DELETED_OUT = 'Você apagou esta mensagem';
export const DELETED_IN = 'Esta mensagem foi apagada';

/** Aplica `fn` à mensagem `msgId` da conversa `chatId` (null tira a mensagem). */
export function updateMessage(
  chats: SimChat[],
  chatId: string,
  msgId: string,
  fn: (m: SimMessage) => SimMessage | null,
): SimChat[] {
  return chats.map((c) => {
    if (c.id !== chatId) return c;
    const messages: SimMessage[] = [];
    for (const m of c.messages) {
      if (m.id !== msgId) {
        messages.push(m);
        continue;
      }
      const next = fn(m);
      if (next) messages.push(next);
    }
    return { ...c, messages };
  });
}

/** Reagir: o mesmo emoji de novo tira a reação; outro emoji troca a minha. */
export function toggleReaction(m: SimMessage, emoji: string, mine?: string): SimMessage {
  const cur = m.reactions ?? [];
  if (cur.includes(emoji) && (!mine || mine === emoji)) {
    const rest = cur.filter((e, i) => e !== emoji || i !== cur.indexOf(emoji));
    return { ...m, reactions: rest.length ? rest : undefined };
  }
  const base = mine ? cur.filter((e, i) => e !== mine || i !== cur.indexOf(mine)) : cur;
  return { ...m, reactions: [...base, emoji] };
}

/** Apagada para todos: fica só o aviso no lugar. */
export function deletedForAll(m: SimMessage): SimMessage {
  return {
    id: m.id,
    out: m.out,
    time: m.time,
    day: m.day,
    from: m.from,
    text: m.out ? DELETED_OUT : DELETED_IN,
    deleted: true,
  };
}

export const edited = (m: SimMessage, text: string): SimMessage => ({ ...m, text, edited: true });

/** Cópia para encaminhar (sai como minha, marcada "Encaminhada"). */
export function forwardCopy(m: SimMessage, id: string, time: string): SimMessage {
  return {
    id,
    out: true,
    text: m.text,
    time,
    day: 'Hoje',
    kind: m.kind,
    meta: m.meta,
    image: m.image,
    forwarded: true,
  };
}

/** Citação para uma resposta ("Você" nas próprias). */
export function quoteFor(m: SimMessage, contactName: string, text: string) {
  return { from: m.out ? 'Você' : (m.from ?? contactName), text };
}

/**
 * Mensagens que chegam em cada conversa ao encaminhar: a cópia encaminhada e, se a pessoa
 * escreveu algo em "Adicionar mensagem", o texto logo depois (como no WhatsApp).
 */
export function forwardBatch(
  m: SimMessage,
  note: string,
  stamp: number,
  time: string,
): SimMessage[] {
  const out = [forwardCopy(m, `f${stamp}`, time)];
  const t = note.trim();
  if (t) out.push({ id: `f${stamp}n`, out: true, text: t, time, day: 'Hoje' });
  return out;
}
