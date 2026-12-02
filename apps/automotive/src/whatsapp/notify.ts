import { useSyncExternalStore } from 'react';
import { createPref } from '../settings/prefs';
import { bumpBadge } from '../shell/badges';
import type { Incoming } from './incoming';
import { CONTACTS } from './sim/data';
import { deliver, simNow } from './sim/outbox';

/**
 * Aviso de mensagem nova do WhatsApp no alto da tela (pedido de 02/12/2026): foto de quem
 * mandou, nome e a mensagem. Quem chama `notifyIncoming` é a ponte do WhatsApp de verdade
 * (`live/store.ts`) ou, no Preview, `simulateIncoming` (Ajustes → Avisos de mensagem).
 * Quem desenha é `shell/message-banner.tsx`.
 */
export type Banner = Incoming & { key: number };

/** Liga/desliga o aviso (Ajustes → Avisos de mensagem). */
export const waBannerPref = createPref('whatsapp.banner', true);

let banner: Banner | null = null;
let key = 0;
const listeners = new Set<() => void>();
const emit = () => {
  for (const l of listeners) l();
};

/* Conversa aberta na tela do WhatsApp: mensagem dela não vira aviso (já está à vista). */
let viewing: string | null = null;
let onWhatsApp = false;
export function setViewingChat(id: string | null) {
  viewing = id;
}
export function setOnWhatsApp(on: boolean) {
  onWhatsApp = on;
}

export function notifyIncoming(m: Incoming) {
  if (!waBannerPref.get()) return;
  if (onWhatsApp && viewing === m.chatId) return;
  key += 1;
  banner = { ...m, key };
  emit();
}

export function dismissBanner(k: number) {
  if (banner?.key !== k) return;
  banner = null;
  emit();
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const snapshot = () => banner;
export const useBanner = () => useSyncExternalStore(subscribe, snapshot, snapshot);

/* ---------------- Preview: mensagem de exemplo ---------------- */

const SAMPLES: { id: string; text: string }[] = [
  { id: 'adao', text: 'Bom dia! Hoje vocês passam aqui? Preciso de mais 2 caixas.' },
  { id: 'marina', text: 'Pode trazer a nota da última compra, por favor?' },
  { id: 'carlos', text: 'Estou na loja até as 18h 👍' },
  { id: 'juliana', text: 'Chegou o pedido, obrigada!' },
  { id: 'ze', text: 'Consegue passar antes do almoço?' },
];
let sample = 0;
let pending: ReturnType<typeof setTimeout> | null = null;

/** Preview: a mensagem de exemplo chega em 3 s (dá tempo de ir para o Mapa ou outra tela). */
export const SIMULATE_DELAY_MS = 3000;
export function simulateIncomingSoon() {
  if (pending) clearTimeout(pending);
  pending = setTimeout(() => {
    pending = null;
    simulateIncoming();
  }, SIMULATE_DELAY_MS);
}

/**
 * Preview (dados fictícios): uma mensagem "chega" de um contato de exemplo. Ela entra na
 * conversa do WhatsApp simulado (com não lida e bolinha no menu) e aparece o aviso.
 */
export function simulateIncoming() {
  const s = SAMPLES[sample % SAMPLES.length] as (typeof SAMPLES)[number];
  sample += 1;
  const who = CONTACTS.find((c) => c.id === s.id);
  if (!who) return;
  deliver([
    {
      chatId: who.id,
      incoming: true,
      messages: [{ id: `in${Date.now()}`, out: false, text: s.text, time: simNow(), day: 'Hoje' }],
    },
  ]);
  bumpBadge('whatsapp');
  notifyIncoming({ chatId: who.id, name: who.name, text: s.text });
}
