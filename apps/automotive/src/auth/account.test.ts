import { describe, expect, it } from 'vitest';
import { accountHash, checkAccount, normalizeEmail } from './account';

describe('conta do GoClient', () => {
  it('recusa senha ou e-mail errados', () => {
    expect(checkAccount('alguem@exemplo.com', 'senha')).toBe(false);
    expect(checkAccount('', '')).toBe(false);
  });
  it('a impressão depende do e-mail (sem maiúsculas/espaços) e da senha', () => {
    const a = accountHash(' Teste@Exemplo.com ', 'x', '00', 10);
    expect(a).toBe(accountHash('teste@exemplo.com', 'x', '00', 10));
    expect(a).not.toBe(accountHash('teste@exemplo.com', 'y', '00', 10));
    expect(normalizeEmail(' A@B.C ')).toBe('a@b.c');
  });
});
