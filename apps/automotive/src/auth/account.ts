import { pbkdf2 } from '@noble/hashes/pbkdf2';
import { sha256 } from '@noble/hashes/sha256';
import { bytesToHex, hexToBytes } from '@noble/hashes/utils';

/**
 * Conta única do GoClient (pedido de 03/12/2026: uma conta só para o sistema todo).
 *
 * Ainda não há servidor de contas no ar (a `apps/api` não tem deploy), então a conferência é
 * feita no aparelho. O repositório e o APK são públicos: e-mail e senha **não** ficam no código,
 * só uma impressão PBKDF2-SHA256 (60 mil rodadas, sal próprio) de "e-mail + senha" juntos —
 * para descobrir qualquer um dos dois seria preciso adivinhar os dois ao mesmo tempo.
 * Trocar a conta: gerar um par novo (sal, impressão) e substituir abaixo.
 */
const ACCOUNT = {
  salt: '8acaa2f436dc7c12708158ba3d432aba',
  hash: '704900561fd38921172401d0c376873226fdfd4684bc5e4b2319fcc48a52fb8b',
  rounds: 60_000,
};

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function accountHash(email: string, password: string, salt: string, rounds: number): string {
  const input = new TextEncoder().encode(`${normalizeEmail(email)}\n${password}`);
  return bytesToHex(pbkdf2(sha256, input, hexToBytes(salt), { c: rounds, dkLen: 32 }));
}

/** E-mail e senha batem com a conta do GoClient? (Comparação em tempo constante.) */
export function checkAccount(email: string, password: string): boolean {
  const got = accountHash(email, password, ACCOUNT.salt, ACCOUNT.rounds);
  let diff = got.length ^ ACCOUNT.hash.length;
  for (let i = 0; i < got.length; i++)
    diff |= got.charCodeAt(i) ^ ACCOUNT.hash.charCodeAt(i % ACCOUNT.hash.length);
  return diff === 0;
}
