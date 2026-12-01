import { describe, expect, it } from 'vitest';
import type { SimChat, SimMessage } from './data';
import {
  DELETED_OUT,
  deletedForAll,
  forwardBatch,
  forwardCopy,
  quoteFor,
  toggleReaction,
  updateMessage,
} from './msg-ops';

const msg = (id: string, out = false): SimMessage => ({
  id,
  out,
  text: `texto ${id}`,
  time: '10:00',
  day: 'Hoje',
});
const chats: SimChat[] = [
  { id: 'a', contact: 'a', unread: 0, messages: [msg('1'), msg('2', true)] },
  { id: 'b', contact: 'b', unread: 0, messages: [msg('3')] },
];

describe('ações nas mensagens do WhatsApp simulado', () => {
  it('apaga só a mensagem escolhida', () => {
    const next = updateMessage(chats, 'a', '1', () => null);
    expect(next[0]?.messages.map((m) => m.id)).toEqual(['2']);
    expect(next[1]).toBe(chats[1]);
  });

  it('apagar para todos deixa o aviso', () => {
    const m = deletedForAll({ ...msg('2', true), quote: { from: 'x', text: 'y' } });
    expect(m.text).toBe(DELETED_OUT);
    expect(m.deleted).toBe(true);
    expect(m.quote).toBeUndefined();
  });

  it('reagir de novo com o mesmo emoji tira a reação; outro troca', () => {
    const a = toggleReaction(msg('1'), '👍');
    expect(a.reactions).toEqual(['👍']);
    expect(toggleReaction(a, '👍', '👍').reactions).toBeUndefined();
    expect(toggleReaction(a, '❤️', '👍').reactions).toEqual(['❤️']);
  });

  it('encaminhada sai como minha, sem citação', () => {
    const f = forwardCopy({ ...msg('1'), quote: { from: 'x', text: 'y' } }, 'f1', '11:00');
    expect(f).toMatchObject({ id: 'f1', out: true, forwarded: true, day: 'Hoje' });
    expect(f.quote).toBeUndefined();
  });

  it('citação diz "Você" nas próprias', () => {
    expect(quoteFor(msg('2', true), 'Ana', 't').from).toBe('Você');
    expect(quoteFor(msg('1'), 'Ana', 't').from).toBe('Ana');
  });

  it('encaminhar com mensagem extra manda a cópia e depois o texto', () => {
    const [copy, note, ...rest] = forwardBatch(msg('1'), '  Olha isso ', 7, '10:00');
    expect(copy?.forwarded).toBe(true);
    expect(note?.text).toBe('Olha isso');
    expect(rest).toHaveLength(0);
    expect(forwardBatch(msg('1'), '   ', 8, '10:00')).toHaveLength(1);
  });
});
