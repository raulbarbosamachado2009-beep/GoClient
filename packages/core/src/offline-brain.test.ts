import { describe, expect, it } from 'vitest';
import { looksLikePlace, parseOfflineIntent } from './offline-brain';

describe('parseOfflineIntent', () => {
  it.each([
    ['me leva até a Barbearia do Adilson', { kind: 'go_to', target: 'barbearia do adilson' }],
    ['Lucas, vamos pro Marcos agora', { kind: 'go_to', target: 'marcos' }],
    ['bora pra barbearia central', { kind: 'go_to', target: 'barbearia central' }],
    ['coloca o Adão na rota', { kind: 'add_stop', target: 'adao' }],
    ['adiciona a Barbearia do Zé na rota do dia', { kind: 'add_stop', target: 'barbearia do ze' }],
    ['mostra a rota do dia', { kind: 'route_day' }],
    ['quais são as paradas de hoje', { kind: 'route_day' }],
    ['abre o zap', { kind: 'open', screen: 'whatsapp' }],
    ['vai pro mapa', { kind: 'open', screen: 'mapa' }],
    ['abre as configurações', { kind: 'open', screen: 'ajustes' }],
    ['quanto eu vendi hoje?', { kind: 'sales' }],
    ['valeu', { kind: 'thanks' }],
    ['o que você sabe fazer', { kind: 'help' }],
    ['tchau Lucas', { kind: 'bye' }],
  ])('%s', (said, want) => {
    expect(parseOfflineIntent(said)).toEqual(want);
  });

  it('cadastros com dados', () => {
    expect(parseOfflineIntent('cadastra o cliente João Silva telefone 11 98765 4321')).toEqual({
      kind: 'new_client',
      name: 'joao silva',
      phone: '11987654321',
    });
    expect(parseOfflineIntent('cadastra o produto pomada modeladora por 25 reais')).toEqual({
      kind: 'new_product',
      name: 'pomada modeladora',
      price: '25,00',
    });
  });

  it('mensagem com texto', () => {
    expect(parseOfflineIntent('manda mensagem pro Marcos dizendo que vou atrasar')).toEqual({
      kind: 'message',
      name: 'marcos',
      text: 'vou atrasar',
    });
  });

  it('tolera palavras mal ouvidas', () => {
    expect(parseOfflineIntent('me levo até o Marcos')?.kind).toBe('go_to');
    expect(parseOfflineIntent('colocar o Adão na rota')?.kind).toBe('add_stop');
  });

  it('não inventa intenção para o que não entende', () => {
    expect(parseOfflineIntent('qual a capital da França')).toBeNull();
    expect(parseOfflineIntent('quem ganhou o jogo')).toBeNull();
    expect(parseOfflineIntent('')).toBeNull();
  });

  it('reconhece destinos que são lugares, não clientes', () => {
    expect(looksLikePlace('avenida paulista 1000')).toBe(true);
    expect(looksLikePlace('shopping iguatemi')).toBe(true);
    expect(looksLikePlace('posto de gasolina mais perto')).toBe(true);
    expect(looksLikePlace('rua das flores')).toBe(true);
    expect(looksLikePlace('barbearia do adilson')).toBe(false);
    expect(looksLikePlace('marcos')).toBe(false);
  });
});
