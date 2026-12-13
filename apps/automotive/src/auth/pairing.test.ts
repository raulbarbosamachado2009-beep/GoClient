import { describe, expect, it } from 'vitest';
import { createPairing, openAccount, PAIR_TTL_MS, parsePairing, sealAccount } from './pairing';

describe('entrar na multimídia pelo celular', () => {
  it('o código QR leva canal e chave', () => {
    const p = createPairing();
    expect(parsePairing(p.url)).toEqual({ channel: p.channel, key: p.key });
    expect(parsePairing('https://exemplo.com')).toBeNull();
  });
  it('só a chave do código abre a conta, e só por 15 minutos', () => {
    const p = createPairing();
    const other = createPairing();
    const sealed = sealAccount(p.key, 'codigo-unico-123', 1000);
    expect(openAccount(p.key, sealed, 2000)).toBe('codigo-unico-123');
    expect(openAccount(other.key, sealed, 2000)).toBeNull();
    expect(openAccount(p.key, sealed, 1000 + PAIR_TTL_MS + 1)).toBeNull();
    expect(openAccount(p.key, 'lixo', 2000)).toBeNull();
  });
});
