import { describe, expect, it } from 'vitest';
import { splitSpeech } from './speech-chunks';

describe('splitSpeech', () => {
  it('uma frase curta fica inteira', () => {
    expect(splitSpeech('Enviado!')).toEqual(['Enviado!']);
  });

  it('divide em frases e junta as curtas com a seguinte', () => {
    const t = 'Pronto. Avisei o Adão que chegamos em 6 minutos. Ele respondeu que está esperando.';
    expect(splitSpeech(t)).toEqual([
      'Pronto. Avisei o Adão que chegamos em 6 minutos.',
      'Ele respondeu que está esperando.',
    ]);
  });

  it('não quebra valores nem horários', () => {
    const t = 'A venda foi de R$ 1.234,50 hoje. O mês fechou em R$ 2.007,00 no total.';
    const parts = splitSpeech(t);
    expect(parts).toHaveLength(2);
    expect(parts[0]).toContain('1.234,50');
  });

  it('frase longa quebra numa vírgula', () => {
    const t = `${'Vou levar você pela Avenida Paulista'.padEnd(80, 'a')}, depois ${'sigo reto pela Consolação'.padEnd(80, 'b')}.`;
    expect(splitSpeech(t).length).toBe(2);
  });

  it('texto vazio não gera pedaços', () => {
    expect(splitSpeech('  ')).toEqual([]);
  });

  it('o texto todo é preservado', () => {
    const t = 'Bom dia! Hoje vocês passam aqui? Preciso de mais 2 caixas, por favor.';
    expect(splitSpeech(t).join(' ')).toBe(t);
  });
});
