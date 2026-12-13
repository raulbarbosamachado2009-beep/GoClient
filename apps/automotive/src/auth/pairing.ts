import { xchacha20poly1305 } from '@noble/ciphers/chacha';
import { bytesToHex, hexToBytes, randomBytes } from '@noble/hashes/utils';

/**
 * Entrar na multimídia pelo celular (pedido de 03/12/2026): a multimídia mostra um código QR;
 * o celular, já logado, lê o código em Ajustes e a multimídia entra sozinha na mesma conta.
 *
 * Como os dois aparelhos se falam sem servidor próprio (a `apps/api` ainda não tem deploy): pelo
 * ntfy.sh (https://ntfy.sh, serviço público e gratuito de mensagens por HTTPS). O código QR
 * leva um canal aleatório e uma chave; o celular manda um código de uso único do Supabase (nunca a
 * senha nem a sessão dele), cifrado (XChaCha20-Poly1305) com
 * essa chave. O ntfy só vê texto cifrado, e quem não leu o QR na tela do carro não tem a chave
 * nem consegue mandar algo que a multimídia aceite. A mensagem vale 15 minutos.
 */
const RELAY = 'https://ntfy.sh';
const PREFIX = 'goclient://parear';
/** Folga para relógios diferentes entre celular e multimídia. */
export const PAIR_TTL_MS = 15 * 60_000;

export interface Pairing {
  channel: string;
  key: string;
  /** Conteúdo do código QR. */
  url: string;
  createdAt: number;
}

export function createPairing(now = Date.now()): Pairing {
  const channel = bytesToHex(randomBytes(16));
  const key = bytesToHex(randomBytes(32));
  return { channel, key, url: `${PREFIX}?c=${channel}&k=${key}`, createdAt: now };
}

/** Lê o conteúdo de um código QR da multimídia; null se não for um código do GoClient. */
export function parsePairing(text: string): { channel: string; key: string } | null {
  const m = /^goclient:\/\/parear\?c=([0-9a-f]{32})&k=([0-9a-f]{64})$/.exec(text.trim());
  return m?.[1] && m[2] ? { channel: m[1], key: m[2] } : null;
}

const topic = (channel: string) => `goclient-${channel}`;

function toB64(b: Uint8Array): string {
  let s = '';
  for (const x of b) s += String.fromCharCode(x);
  return btoa(s);
}
function fromB64(s: string): Uint8Array {
  const raw = atob(s);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

export function sealAccount(key: string, tokenHash: string, now = Date.now()): string {
  const nonce = randomBytes(24);
  const body = new TextEncoder().encode(JSON.stringify({ token: tokenHash, at: now }));
  const box = xchacha20poly1305(hexToBytes(key), nonce).encrypt(body);
  const all = new Uint8Array(nonce.length + box.length);
  all.set(nonce);
  all.set(box, nonce.length);
  return toB64(all);
}

/** Abre a mensagem do celular; null se não for desta multimídia ou se estiver vencida. */
export function openAccount(key: string, sealed: string, now = Date.now()): string | null {
  try {
    const all = fromB64(sealed.trim());
    const plain = xchacha20poly1305(hexToBytes(key), all.slice(0, 24)).decrypt(all.slice(24));
    const msg = JSON.parse(new TextDecoder().decode(plain)) as { token?: unknown; at?: unknown };
    if (typeof msg.token !== 'string' || typeof msg.at !== 'number') return null;
    if (Math.abs(now - msg.at) > PAIR_TTL_MS) return null;
    return msg.token;
  } catch {
    return null;
  }
}

/** Celular: manda o código de uso único para a multimídia que mostrou o QR. */
export async function sendPairing(
  qr: string,
  tokenHash: string,
): Promise<'ok' | 'invalid' | 'offline'> {
  const p = parsePairing(qr);
  if (!p) return 'invalid';
  try {
    const r = await fetch(`${RELAY}/${topic(p.channel)}`, {
      method: 'POST',
      body: sealAccount(p.key, tokenHash),
    });
    return r.ok ? 'ok' : 'offline';
  } catch {
    return 'offline';
  }
}

/**
 * Multimídia: espera o celular (pergunta ao ntfy a cada 2,5 s). Chama `onAccount` com o
 * código quando chegar uma mensagem válida; devolve a função para parar.
 */
export function waitForPairing(p: Pairing, onAccount: (tokenHash: string) => void): () => void {
  let stopped = false;
  const tick = async () => {
    if (stopped) return;
    try {
      const r = await fetch(`${RELAY}/${topic(p.channel)}/json?poll=1&since=all`);
      const lines = (await r.text()).split('\n').filter(Boolean);
      for (const line of lines) {
        const ev = JSON.parse(line) as { event?: string; message?: string };
        if (ev.event !== 'message' || !ev.message) continue;
        const code = openAccount(p.key, ev.message);
        if (code && !stopped) {
          stopped = true;
          onAccount(code);
          return;
        }
      }
    } catch {}
    if (!stopped) setTimeout(tick, 2500);
  };
  tick();
  return () => {
    stopped = true;
  };
}
