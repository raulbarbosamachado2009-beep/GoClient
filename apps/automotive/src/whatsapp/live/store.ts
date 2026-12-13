import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';
import { incomingFrom } from '../incoming';
import { notifyIncoming } from '../notify';
import type { SimChat, SimContact, SimMessage } from '../sim/data';
import { DELETED_IN, DELETED_OUT } from '../sim/msg-ops';

/**
 * Estado do WhatsApp de verdade (lido da janela escondida do WhatsApp Web por
 * `live/script.ts`) já no formato das telas do GoClient (`SimChat`/`SimContact`), para o
 * mesmo desenho servir ao Preview (dados fictícios) e ao app instalado (conversas reais).
 *
 * Só existe no app instalado: no Preview (`web`) `useLive()` devolve null e as telas usam os
 * dados fictícios.
 */
export const LIVE_ENABLED = Platform.OS !== 'web';

interface RawRow {
  name: string;
  preview: string;
  time: string;
  unread: number;
  photo: string;
  out: boolean;
  group: boolean;
  kind: '' | 'audio' | 'photo' | 'doc';
}
interface RawMsg {
  id: string;
  out: boolean;
  text: string;
  time: string;
  day: string;
  from: string;
  kind: '' | 'audio' | 'photo' | 'doc';
  image: string;
  quote: { from: string; text: string } | null;
  reactions: string[];
  edited: boolean;
  status: '' | 'sending' | 'sent' | 'delivered' | 'read';
}
interface RawChat {
  title: string;
  sub: string;
  messages: RawMsg[];
}

/** Figurinhas lidas do painel do WhatsApp Web (imagens pequenas em data URL). */
export interface LiveStickerData {
  recent: { id: string; uri: string }[];
  favorites: { id: string; uri: string }[];
  packs: { id: string; title: string; items: { id: string; uri: string }[] }[];
}

export type LiveMessage =
  | { type: 'wa-state'; logged: boolean }
  | { type: 'wa-qr'; data: string }
  | { type: 'wa-list'; chats: RawRow[] }
  | { type: 'wa-chat'; chat: RawChat | null }
  | { type: 'wa-done'; seq: number; ok: boolean; err?: string }
  | { type: 'wa-level'; level: number }
  | { type: 'wa-stickers'; data: LiveStickerData };

export interface LiveState {
  /** null = ainda abrindo o WhatsApp Web. */
  logged: boolean | null;
  qr: string;
  chats: SimChat[];
  contacts: SimContact[];
  /** Conversa aberta no WhatsApp Web (nome). */
  open: string | null;
}

let rows: RawRow[] = [];
let chat: RawChat | null = null;
let state: LiveState = { logged: null, qr: '', chats: [], contacts: [], open: null };
const listeners = new Set<() => void>();
const emit = () => {
  for (const l of listeners) l();
};

const DAY_WORDS = /^(ontem|yesterday)$/i;
const toMsg = (m: RawMsg): SimMessage => ({
  id: m.id,
  out: m.out,
  text: m.text,
  time: m.time,
  day: m.day,
  from: m.from || undefined,
  kind: m.kind || undefined,
  image: m.image || undefined,
  quote: m.quote ?? undefined,
  reactions: m.reactions.length ? m.reactions : undefined,
  edited: m.edited || undefined,
  status: m.status || undefined,
  deleted: !m.kind && (m.text === DELETED_OUT || m.text === DELETED_IN) ? true : undefined,
});

/** Monta conversas e contatos a partir da lista e da conversa aberta. */
function rebuild() {
  const contacts: SimContact[] = [];
  const chats: SimChat[] = [];
  const open = chat?.title || null;
  const members = chat?.sub?.includes(',') ? chat.sub.split(',').map((s) => s.trim()) : undefined;
  for (const r of rows) {
    const isOpen = r.name === open;
    contacts.push({
      id: r.name,
      name: r.name,
      phone: '',
      photo: r.photo || undefined,
      members: r.group || (isOpen && members) ? (members ?? []) : undefined,
    });
    const clock = /^\d{1,2}:\d{2}$/.test(r.time);
    const preview: SimMessage = {
      id: `p:${r.name}`,
      out: r.out,
      text: r.preview,
      time: clock ? r.time : '',
      day: clock ? 'Hoje' : DAY_WORDS.test(r.time) ? 'Ontem' : r.time,
      kind: r.kind || undefined,
    };
    chats.push({
      id: r.name,
      contact: r.name,
      unread: r.unread,
      messages: isOpen && chat ? chat.messages.map(toMsg) : [preview],
    });
  }
  // Conversa aberta que não está na parte visível da lista (aberta pela busca).
  if (open && chat && !rows.some((r) => r.name === open)) {
    contacts.push({ id: open, name: open, phone: '', members });
    chats.unshift({ id: open, contact: open, unread: 0, messages: chat.messages.map(toMsg) });
  }
  state = { ...state, chats, contacts, open };
}

/* ---------------- Comandos para a janela ---------------- */

let inject: ((js: string) => void) | null = null;
let seq = 0;
const waiting = new Map<number, (ok: boolean) => void>();

/** A janela do WhatsApp Web se registra (ou sai, com null). */
export function setLiveInjector(fn: ((js: string) => void) | null) {
  inject = fn;
}

export type LiveCommand =
  | { cmd: 'open'; name: string }
  | { cmd: 'send'; text: string; replyTo?: string }
  | { cmd: 'react'; id: string; emoji: string }
  | { cmd: 'delete'; id: string; everyone: boolean }
  | { cmd: 'edit'; id: string; text: string }
  | { cmd: 'forward'; id: string; to: string[] }
  | { cmd: 'stickers' }
  | { cmd: 'sendSticker'; id: string }
  | { cmd: 'voiceStart' }
  | { cmd: 'voiceCancel' }
  | { cmd: 'voiceSend' }
  | { cmd: 'play'; id: string }
  | { cmd: 'chatAction'; kind: 'clear' | 'delete' | 'block' | 'unblock' };

/** Pede algo ao WhatsApp Web; responde se deu certo (some em 12 s sem resposta). */
export function liveCmd(c: LiveCommand): Promise<boolean> {
  if (!inject) return Promise.resolve(false);
  seq += 1;
  const id = seq;
  const run = inject;
  return new Promise((done) => {
    const t = setTimeout(() => {
      waiting.delete(id);
      done(false);
    }, 12_000);
    waiting.set(id, (ok) => {
      clearTimeout(t);
      done(ok);
    });
    run(`window.__gcCmd && window.__gcCmd(${JSON.stringify({ ...c, seq: id })}); true;`);
  });
}

/**
 * Encaminha uma mensagem no WhatsApp Web e, se houver "Adicionar mensagem", manda o texto em
 * cada conversa escolhida (o envio parte do toque da pessoa em Enviar). Depois volta para a
 * conversa em que ela estava.
 */
export async function liveForward(
  id: string,
  to: string[],
  note: string,
  back: string | null,
): Promise<boolean> {
  const ok = await liveCmd({ cmd: 'forward', id, to });
  const text = note.trim();
  if (!ok || !text) return ok;
  for (const name of to) {
    if (await liveCmd({ cmd: 'open', name })) await liveCmd({ cmd: 'send', text });
  }
  if (back) await liveCmd({ cmd: 'open', name: back });
  return ok;
}

/* ---------------- Figurinhas ---------------- */

let stickerData: LiveStickerData | null = null;
let stickerLoading = false;
const stickerListeners = new Set<() => void>();
const stickerSub = (l: () => void) => {
  stickerListeners.add(l);
  return () => stickerListeners.delete(l);
};
const stickerSnap = () => `${stickerLoading}:${stickerData ? 1 : 0}:${stickerVersion}`;
let stickerVersion = 0;

/** Pede ao WhatsApp Web as figurinhas (recentes, favoritas e pacotes). */
export async function loadLiveStickers(): Promise<boolean> {
  stickerLoading = true;
  for (const l of stickerListeners) l();
  const ok = await liveCmd({ cmd: 'stickers' });
  if (!ok) {
    stickerLoading = false;
    for (const l of stickerListeners) l();
  }
  return ok;
}

export function useLiveStickers() {
  useSyncExternalStore(stickerSub, stickerSnap, stickerSnap);
  return { data: stickerData, loading: stickerLoading };
}

/** Liga/desliga a leitura da conversa aberta (fora do WhatsApp só a lista, para os avisos). */
export function setLiveActive(on: boolean) {
  inject?.(`window.__gcLiveActive && window.__gcLiveActive(${on}); true;`);
}

/* ---------------- Volume do microfone (onda da gravação) ---------------- */

let level = 0;
const levelListeners = new Set<(v: number) => void>();
export function subscribeLevel(l: (v: number) => void): () => void {
  levelListeners.add(l);
  return () => levelListeners.delete(l);
}
export const currentLevel = () => level;

/** Mensagem vinda da janela. Devolve true quando era da ponte. */
export function handleLiveMessage(m: { type: string }): boolean {
  const x = m as LiveMessage;
  switch (x.type) {
    case 'wa-state':
      state = { ...state, logged: x.logged };
      emit();
      return true;
    case 'wa-qr':
      state = { ...state, qr: x.data };
      emit();
      return true;
    case 'wa-list':
      // Mensagem nova (de outra pessoa): aviso no alto da tela.
      for (const m of incomingFrom(rows, x.chats)) notifyIncoming(m);
      rows = x.chats;
      rebuild();
      emit();
      return true;
    case 'wa-chat':
      chat = x.chat;
      rebuild();
      emit();
      return true;
    case 'wa-done':
      waiting.get(x.seq)?.(x.ok);
      waiting.delete(x.seq);
      return true;
    case 'wa-stickers':
      stickerData = x.data;
      stickerVersion += 1;
      stickerLoading = false;
      for (const l of stickerListeners) l();
      return true;
    case 'wa-level':
      level = x.level;
      for (const l of levelListeners) l(level);
      return true;
    default:
      return false;
  }
}

/** A janela foi recriada (ou fechou): volta ao "abrindo". */
export function resetLive() {
  stickerData = null;
  stickerLoading = false;
  rows = [];
  chat = null;
  state = { logged: null, qr: '', chats: [], contacts: [], open: null };
  emit();
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const snapshot = () => state;

/** WhatsApp de verdade (app instalado) ou null (Preview, dados fictícios). */
export function useLive(): LiveState | null {
  const s = useSyncExternalStore(subscribe, snapshot, snapshot);
  return LIVE_ENABLED ? s : null;
}

/** Foto do perfil de um contato do WhatsApp de verdade, pelo nome. */
export const livePhoto = (name?: string) =>
  name ? state.contacts.find((c) => c.id === name)?.photo : undefined;

/* ---------------- WhatsApp Web original ---------------- */

/**
 * Mostra a página do WhatsApp Web como ela é (para o que as telas do GoClient ainda não
 * fazem, como mandar um arquivo, ou se a leitura falhar). Um botão leva de volta.
 */
let raw = false;
const rawListeners = new Set<() => void>();
export function setRawWhatsApp(on: boolean) {
  raw = on;
  for (const l of rawListeners) l();
}
const subscribeRaw = (l: () => void) => {
  rawListeners.add(l);
  return () => rawListeners.delete(l);
};
const rawSnapshot = () => raw;
export const useRawWhatsApp = () => useSyncExternalStore(subscribeRaw, rawSnapshot, rawSnapshot);
