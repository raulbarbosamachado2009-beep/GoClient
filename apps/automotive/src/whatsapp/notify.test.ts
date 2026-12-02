import { describe, expect, it } from 'vitest';
import { noticesFromList } from './notify';

const row = (name: string, unread: number, out = false) => ({
  name,
  unread,
  out,
  preview: `oi de ${name}`,
  photo: '',
});

describe('noticesFromList', () => {
  it('não avisa na primeira lista', () => {
    expect(noticesFromList(null, [row('Ana', 2)])).toEqual([]);
  });
  it('avisa só quem ganhou mensagem não lida', () => {
    const n = noticesFromList([row('Ana', 1), row('Bia', 0)], [row('Ana', 1), row('Bia', 1)]);
    expect(n).toEqual([{ name: 'Bia', text: 'oi de Bia', photo: undefined, chatId: 'Bia' }]);
  });
  it('conversa nova com não lidas avisa; mensagem minha não', () => {
    expect(noticesFromList([], [row('Caio', 1), row('Dani', 1, true)]).map((x) => x.name)).toEqual([
      'Caio',
    ]);
  });
});
