import { useSyncExternalStore } from 'react';
import { currentApp } from '../shell/badges';

/**
 * Aviso de mensagem nova do WhatsApp (pedido de 02/12/2026): um cartão arredondado desce do
 * topo da tela com a foto, o nome e a mensagem, fica uns 3 segundos e sobe de volta. Quem
 * desenha é `shell/wa-banner.tsx`; aqui fica só o aviso da vez.
 *
 * Com o WhatsApp aberto não há aviso (a pessoa já está vendo a conversa).
 */
export interface WaNotice {
  key: number;
  name: string;
  text: string;
  /** Foto do perfil (WhatsApp de verdade). */
  photo?: string;
  /** Conversa para abrir ao tocar no aviso. */
  chatId?: string;
}

let current: WaNotice | null = null;
let seq = 0;
const listeners = new Set<() => void>();
const emit = () => {
  for (const l of listeners) l();
};

export function notifyWhatsApp(n: Omit<WaNotice, 'key'>) {
  if (currentApp() === 'whatsapp') return;
  seq += 1;
  current = { ...n, key: seq };
  emit();
}

/** O cartão terminou de sair (ou foi tocado). */
export function clearWaNotice(key: number) {
  if (current?.key !== key) return;
  current = null;
  emit();
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
const snapshot = () => current;
export const useWaNotice = () => useSyncExternalStore(subscribe, snapshot, snapshot);

/**
 * WhatsApp de verdade: compara a lista nova com a anterior e avisa as conversas que ganharam
 * mensagens não lidas. A primeira lista (abrindo o WhatsApp Web) não avisa nada.
 */
export function noticesFromList(
  before: { name: string; unread: number }[] | null,
  after: { name: string; unread: number; out: boolean; preview: string; photo: string }[],
): Omit<WaNotice, 'key'>[] {
  if (!before) return [];
  const was = new Map(before.map((r) => [r.name, r.unread]));
  return after
    .filter((r) => !r.out && r.unread > (was.get(r.name) ?? 0))
    .map((r) => ({ name: r.name, text: r.preview, photo: r.photo || undefined, chatId: r.name }));
}
