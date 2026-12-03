import { type ReactNode, useSyncExternalStore } from 'react';

/**
 * Ilha dinâmica da multimídia (pedido de 02/12/2026): a peça preta colada no cabeçalho, com
 * uma linha pequena em cima (contexto) e uma linha grande embaixo (o que está acontecendo),
 * com um ícone de quadradinhos animado. As páginas contam o que mostrar com
 * `setIslandActivity`; quem desenha é `shell/dynamic-island.tsx`.
 *
 * Ordem de prioridade: mensagem nova do WhatsApp (alguns segundos) > atividade da página
 * aberta (ex.: rota do Mapa) > repouso (data e "Falar com o Lucas").
 */

/**
 * Ícone da frente da ilha fechada (02/12/2026, rodada 2): o Lucas em repouso; os
 * quadradinhos animados (`loader`) só durante um processo (calculando rota, Lucas pensando,
 * enviando mensagem); o logo do WhatsApp nas mensagens.
 */
export type IslandIcon = 'lucas' | 'loader' | 'whatsapp' | 'turn';

export interface IslandActivity {
  /** Página dona da atividade: só aparece com essa página aberta. */
  section: string;
  /** Linha de cima, pequena e cinza (ex.: "Parada 2 de 5"). */
  sub: string;
  /** Detalhe da linha de cima, um pouco mais claro (ex.: "18 min"). */
  detail?: string;
  /** Linha de baixo, grande e branca (ex.: nome do cliente). */
  title: string;
  icon: IslandIcon;
  /** Conteúdo da ilha aberta (tocar na ilha abre; tocar fora fecha). */
  panel?: ReactNode;
  /** Ação do toque quando não há `panel`. */
  onPress?: () => void;
  /** Aparece em qualquer página (ex.: destino escolhido no Mapa), não só na dona. */
  global?: boolean;
  /** Botão na ilha pequena do celular (ex.: "Iniciar" a navegação). */
  action?: { label: string; onPress: () => void };
}

/** O que está aberto (maximizado) na ilha: a página, a mensagem do WhatsApp ou a ligação. */
export type IslandOpen = false | 'page' | 'whatsapp' | 'call';

/** Lucas aberto na ilha (toque na nuvem do menu, na ilha ou pela voz). */
export interface IslandLucas {
  key: number;
  wakeStart?: { rest: string; greeting: string };
}

let activity: IslandActivity | null = null;
let open: IslandOpen = false;
let lucas: IslandLucas | null = null;
let lucasKey = 0;
/** Processo em andamento contado por quem o faz (ex.: "Enviando mensagem"). */
export interface IslandTask {
  id: string;
  sub: string;
  title: string;
}
let task: IslandTask | null = null;
/** Trajeto em andamento no Mapa: no celular a ilha não abre inteira (só até o tamanho médio). */
let trip = false;
const listeners = new Set<() => void>();
const emit = () => {
  for (const l of listeners) l();
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function setIslandActivity(a: IslandActivity | null) {
  activity = a;
  if (!a?.panel && open === 'page') open = false;
  emit();
}

/** Só limpa se a atividade ainda for da página que está saindo. */
export function clearIslandActivity(section: string) {
  if (activity?.section !== section) return;
  setIslandActivity(null);
}

export function setIslandOpen(v: IslandOpen | boolean) {
  const next: IslandOpen = v === true ? 'page' : v;
  if (open === next) return;
  open = next;
  emit();
}

export function openLucas(wakeStart?: IslandLucas['wakeStart']) {
  lucasKey += 1;
  lucas = { key: lucasKey, wakeStart };
  emit();
}

/** O Lucas já está aberto na ilha (a ativação por voz não abre outro por cima). */
export const isLucasOpen = () => lucas !== null;

export function closeLucas() {
  if (!lucas) return;
  lucas = null;
  emit();
}

/** Mostra um processo na ilha (com os quadradinhos) até `endIslandTask` com o mesmo id. */
export function startIslandTask(t: IslandTask) {
  task = t;
  emit();
}

export function endIslandTask(id: string) {
  if (task?.id !== id) return;
  task = null;
  emit();
}

export function setIslandTrip(v: boolean) {
  if (trip === v) return;
  trip = v;
  emit();
}

const getTrip = () => trip;
export const useIslandTrip = () => useSyncExternalStore(subscribe, getTrip, getTrip);
const getActivity = () => activity;
const getOpen = () => open;
const getLucas = () => lucas;
const getTask = () => task;
export const useIslandLucas = () => useSyncExternalStore(subscribe, getLucas, getLucas);
export const useIslandTask = () => useSyncExternalStore(subscribe, getTask, getTask);
export const useIslandActivity = () => useSyncExternalStore(subscribe, getActivity, getActivity);
export const useIslandOpen = () => useSyncExternalStore(subscribe, getOpen, getOpen);

/** Primeira letra maiúscula ("terça-feira" → "Terça-feira"). */
function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const WEEKDAYS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const MONTHS = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];

/** "Terça, 2 de dezembro" (linha de cima da ilha em repouso). */
export function islandDate(d: Date): string {
  return `${cap(WEEKDAYS[d.getDay()] as string)}, ${d.getDate()} de ${MONTHS[d.getMonth()]}`;
}

/** Corta a mensagem para caber numa linha da ilha, sem partir palavra no meio. */
export function islandLine(text: string, max = 46): string {
  const t = text.replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  const space = cut.lastIndexOf(' ');
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,.;:!?-]+$/, '')}…`;
}
