/**
 * Medidas do menu do rodapé da multimídia (`shell/dock.tsx`), num arquivo só para as páginas
 * saberem onde ele fica sem importar o componente.
 *
 * Desde 02/12/2026 (rodada 5) o menu tem duas posições: no meio do rodapé (Mapa e Ajustes) e
 * pequeno no canto de baixo à esquerda (Kyte e WhatsApp), para o rodapé dessas páginas voltar
 * a ser delas ("Nenhum item", totais, Últimos 30 dias, barra de escrever).
 */
export const DOCK_ICON = 80;
export const DOCK_PAD = 12;
export const DOCK_GAP = 22;
export const DOCK_SLOT = DOCK_ICON + DOCK_GAP;
/** Afastamento do bloco até a borda de baixo da tela. */
export const DOCK_BOTTOM = 14;
export const DOCK_PANEL_W = 4 * DOCK_SLOT + DOCK_ICON + DOCK_PAD * 2;
export const DOCK_PANEL_H = DOCK_ICON + DOCK_PAD * 2;

/** Seções em que o menu vai para o canto (multimídia). */
export const CORNER_SECTIONS = new Set(['kyte', 'whatsapp']);
/** Escala do menu no canto: 1,2 = maior que o do meio (rodada 8; ícones de 96, fáceis de tocar dirigindo). */
export const CORNER_SCALE = 1.2;
/** Afastamento do menu no canto até a borda esquerda. */
export const CORNER_LEFT = 18;
export const CORNER_W = Math.round(DOCK_PANEL_W * CORNER_SCALE);
export const CORNER_H = Math.round(DOCK_PANEL_H * CORNER_SCALE);
/** Altura que o fim das listas deixa livre quando o menu está no canto. */
export const CORNER_SPACE = DOCK_BOTTOM + CORNER_H + 14;
/** Onde começam os rodapés das páginas, à direita do menu no canto. */
export const CORNER_FOOTER_LEFT = CORNER_LEFT + CORNER_W + 16;
