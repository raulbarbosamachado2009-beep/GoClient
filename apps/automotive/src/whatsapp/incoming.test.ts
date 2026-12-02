import { describe, expect, it } from 'vitest';
import { type IncomingRow, incomingFrom } from './incoming';

const row = (name: string, preview: string, unread = 0, extra: Partial<IncomingRow> = {}) => ({
  name,
  preview,
  unread,
  photo: '',
  out: false,
  group: false,
  ...extra,
});

describe('incomingFrom', () => {
  it('não avisa na primeira leitura', () => {
    expect(incomingFrom([], [row('Adão', 'Oi', 2)])).toEqual([]);
  });

  it('avisa quando chega mensagem numa conversa', () => {
    const prev = [row('Adão', 'Até amanhã'), row('Marina', 'Ok')];
    const next = [row('Adão', 'Pode trazer 2 caixas?', 1, { photo: 'https://x/p.jpg' }), prev[1]];
    expect(incomingFrom(prev, next as IncomingRow[])).toEqual([
      { chatId: 'Adão', name: 'Adão', text: 'Pode trazer 2 caixas?', photo: 'https://x/p.jpg' },
    ]);
  });

  it('avisa a segunda mensagem seguida da mesma pessoa', () => {
    const prev = [row('Adão', 'Oi', 1)];
    const next = [row('Adão', 'Tudo bem?', 2)];
    expect(incomingFrom(prev, next)).toHaveLength(1);
  });

  it('não avisa a mensagem enviada por nós nem conversa lida', () => {
    const prev = [row('Adão', 'Oi', 1), row('Marina', 'Ok')];
    const next = [row('Adão', 'Oi', 0), row('Marina', 'Chego já', 0, { out: true })];
    expect(incomingFrom(prev, next)).toEqual([]);
  });

  it('não repete o aviso se só a ordem ou a foto mudou', () => {
    const prev = [row('Adão', 'Oi', 1), row('Marina', 'Ok')];
    const next = [row('Marina', 'Ok'), row('Adão', 'Oi', 1, { photo: 'https://x/p.jpg' })];
    expect(incomingFrom(prev, next)).toEqual([]);
  });

  it('avisa conversa nova que aparece com não lidas', () => {
    const prev = [row('Adão', 'Oi')];
    const next = [row('Equipe', 'Carla: bom dia', 3, { group: true }), prev[0]];
    expect(incomingFrom(prev, next as IncomingRow[])).toEqual([
      { chatId: 'Equipe', name: 'Equipe', text: 'Carla: bom dia', group: true },
    ]);
  });
});
