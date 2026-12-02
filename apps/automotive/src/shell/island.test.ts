import { describe, expect, it } from 'vitest';
import { islandDate, islandLine } from './island';

describe('ilha dinâmica', () => {
  it('escreve a data da linha de cima', () => {
    expect(islandDate(new Date(2026, 11, 2))).toBe('Quarta, 2 de dezembro');
    expect(islandDate(new Date(2026, 0, 4))).toBe('Domingo, 4 de janeiro');
  });

  it('deixa a mensagem curta inteira', () => {
    expect(islandLine('  Chegou o pedido,   obrigada! ')).toBe('Chegou o pedido, obrigada!');
  });

  it('corta a mensagem longa sem partir palavra', () => {
    const out = islandLine('Bom dia! Hoje vocês passam aqui? Preciso de mais 2 caixas.', 30);
    expect(out).toBe('Bom dia! Hoje vocês passam…');
    expect(out.length).toBeLessThanOrEqual(30);
  });
});
