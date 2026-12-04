import { createContext, useContext } from 'react';
import { CORNER_FOOTER_LEFT, CORNER_H, CORNER_SPACE, DOCK_BOTTOM } from '../shell/dock-geometry';

/**
 * Formato da interface:
 * - `car`: multimídia (e celular deitado) — tela de referência 1600×900, barra lateral;
 * - `phone`: celular em pé — largura de referência 720, barra de abas embaixo.
 *
 * Os componentes continuam medidos nas mesmas unidades; no celular a tela de 720 de
 * largura é reduzida para a largura real do aparelho (≈0,55×), o que deixa o texto do
 * tamanho usual de apps de celular.
 */
export type FormFactor = 'car' | 'phone';

/** Largura de referência do celular em pé. */
export const PHONE_WIDTH = 720;
/** Altura da barra de abas do celular (sem a área de gestos do sistema). */
export const TAB_BAR_HEIGHT = 132;
/**
 * Espaço livre no fim das listas das telas que vão até o rodapé (atrás da barra flutuante),
 * para o último item ainda poder ser rolado até ficar visível.
 */
export const PHONE_SCROLL_END = TAB_BAR_HEIGHT + 96 + 72;

/**
 * Áreas do sistema que o app desenha por baixo (unidades da tela de referência):
 * `top` = câmera/entalhe; `bottom` = área de gestos do Android (0 quando o celular usa a barra
 * de 3 botões — aí o app termina acima dela). As telas afastam só os controles dessas
 * áreas; fundos, mapa e capas vão até a borda.
 */
export type SystemInsets = { top: number; bottom: number };
const SystemInsetsContext = createContext<SystemInsets>({ top: 0, bottom: 0 });
export const SystemInsetsProvider = SystemInsetsContext.Provider;
export const useSystemInsets = () => useContext(SystemInsetsContext);
/** Distância da barra de abas flutuante até a borda de baixo, sem área de gestos. */
export const TAB_BAR_BOTTOM = 16;
/** Quanto a barra de abas sobe para não ficar em cima da área de gestos do Android. */
export const useTabBarLift = () => Math.max(0, useSystemInsets().bottom - TAB_BAR_BOTTOM);
/** Espaço da barra de abas flutuante a partir da borda de baixo (inclui a área de gestos). */
/**
 * Espaço que o fim das listas deixa para a barra de baixo: a barra de abas no celular e, na
 * multimídia, o menu do rodapé (as páginas passam por trás dele desde 02/12/2026).
 */
export const useTabBarSpace = () => {
  const lift = useTabBarLift();
  const corner = useContext(DockCornerContext);
  if (usePhone()) return TAB_BAR_HEIGHT + lift;
  return corner ? CORNER_SPACE : DOCK_SPACE;
};

/**
 * Multimídia (02/12/2026, rodada 5): no Kyte e no WhatsApp o menu fica pequeno no canto de baixo
 * à esquerda. As telas dessas seções ficam dentro de `DockCornerProvider value`; os rodapés
 * delas usam `useCornerFooter()` para ocupar o rodapé à direita do menu.
 */
const DockCornerContext = createContext(false);
export const DockCornerProvider = DockCornerContext.Provider;
export function useDockCorner() {
  const phone = usePhone();
  const corner = useContext(DockCornerContext);
  return !phone && corner;
}
/** Rodapé de página ao lado do menu no canto: margem esquerda e de baixo (null fora dele). */
export function useCornerFooter(): { left: number; bottom: number; height: number } | null {
  return useDockCorner()
    ? { left: CORNER_FOOTER_LEFT, bottom: DOCK_BOTTOM, height: CORNER_H }
    : null;
}
/** Multimídia: altura do menu do rodapé (`layout.dockHeight` em theme.tsx). */
const DOCK_SPACE = 132;

const FormFactorContext = createContext<FormFactor>('car');
export const FormFactorProvider = FormFactorContext.Provider;
export const useFormFactor = () => useContext(FormFactorContext);
export const usePhone = () => useContext(FormFactorContext) === 'phone';

/**
 * Quanto os fundos das telas avançam por baixo da barra lateral. Desde 02/12/2026 o menu da
 * multimídia fica no rodapé, então não há mais barra lateral: 0 nos dois formatos.
 */
export function useBleed() {
  return 0;
}

/**
 * Anula um `flex: 1` herdado ao empilhar em coluna no celular. Não usar `flex: 0`: na web ele
 * mantém a base 0% e o bloco some (altura zero).
 */
export const NO_FLEX = { flexGrow: 0, flexShrink: 0, flexBasis: 'auto' } as const;
