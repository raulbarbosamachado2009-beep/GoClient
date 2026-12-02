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

/** Cor e animação do ícone. Cores do sistema da Apple, uma por assunto. */
export type IslandTone = 'map' | 'route' | 'nav' | 'whatsapp' | 'lucas';

export interface IslandActivity {
  /** Página dona da atividade: só aparece com essa página aberta. */
  section: string;
  /** Linha de cima, pequena e cinza (ex.: "Parada 2 de 5"). */
  sub: string;
  /** Detalhe da linha de cima, um pouco mais claro (ex.: "18 min"). */
  detail?: string;
  /** Linha de baixo, grande e branca (ex.: nome do cliente). */
  title: string;
  tone: IslandTone;
  /** Conteúdo da ilha aberta (tocar na ilha abre; tocar fora fecha). */
  panel?: ReactNode;
  /** Altura do conteúdo aberto (o painel avisa; listas pedem a altura toda). */
  panelHeight?: number;
  /** Ação do toque quando não há `panel`. */
  onPress?: () => void;
}

let activity: IslandActivity | null = null;
let open = false;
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
  if (!a?.panel && open) open = false;
  emit();
}

/** Só limpa se a atividade ainda for da página que está saindo. */
export function clearIslandActivity(section: string) {
  if (activity?.section !== section) return;
  setIslandActivity(null);
}

export function setIslandOpen(v: boolean) {
  if (open === v) return;
  open = v;
  emit();
}

const getActivity = () => activity;
const getOpen = () => open;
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
