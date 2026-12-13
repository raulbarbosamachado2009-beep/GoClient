import { createContext, useContext } from 'react';

/**
 * Tipo de aparelho (rodada 8, 02/12/2026), para a ilha dinâmica do celular saber onde fica a
 * câmera:
 * - `island`: iPhone com a ilha dinâmica de verdade (14 Pro em diante); a ilha do app se
 *   encaixa no recorte do aparelho e cresce a partir dele;
 * - `notch`: iPhone com entalhe (X a 14);
 * - `plain`: Android e o resto; a ilha do app fica colada no topo da tela, como na multimídia.
 *
 * Medidas em pontos (dp) do aparelho; o app converte para a tela de referência.
 */
export type DeviceKind = 'island' | 'notch' | 'plain';
export type Device = {
  kind: DeviceKind;
  /** Recorte da ilha do iPhone: distância do topo, largura e altura (pt). */
  pillTop: number;
  pillW: number;
  pillH: number;
  /** Altura da área de status do sistema (pt), onde ficam hora e sinal. */
  statusH: number;
};

export const PILL_H = 37;

export function deviceFor(kind: DeviceKind, insetTopPt: number): Device {
  const big = insetTopPt >= 61;
  return {
    kind,
    pillTop: big ? 14 : 11,
    pillW: big ? 125 : 126,
    pillH: PILL_H,
    statusH: insetTopPt,
  };
}

/**
 * No aparelho: iOS com área de cima de 54 pt ou mais = ilha (59 pt no 14 Pro/15; 62 pt no
 * 16/17); 44 a 53 pt = entalhe. No navegador (Preview) vale `?aparelho=ilha|entalhe|comum`,
 * e sem o parâmetro o Preview usa a ilha flutuante (o Preview roda dentro de outro app, longe
 * da câmera: simular o recorte ali só deixava um vão vazio no meio da ilha).
 */
export function detectDevice(os: string, insetTopPt: number, param?: string | null): Device {
  if (os === 'web') {
    const kind: DeviceKind = param === 'ilha' ? 'island' : param === 'entalhe' ? 'notch' : 'plain';
    return deviceFor(kind, kind === 'island' ? 59 : kind === 'notch' ? 47 : 24);
  }
  if (os === 'ios') {
    if (insetTopPt >= 54) return deviceFor('island', insetTopPt);
    if (insetTopPt >= 44) return deviceFor('notch', insetTopPt);
  }
  return deviceFor('plain', insetTopPt);
}

/**
 * Android: a câmera de verdade do aparelho (módulo `display-cutout`). Câmera de furo no meio
 * do topo (a maioria dos Android, inclusive Xiaomi/Poco): a ilha do app fica no mesmo lugar, só
 * mais larga, com um vão exatamente do tamanho da câmera no meio e as informações dos lados
 * (o mesmo encaixe do iPhone com ilha). Entalhe largo: como o entalhe do iPhone. Câmera no
 * canto, ou sem câmera: ilha flutuante de sempre (não encosta na câmera).
 */
export type CutoutRect = { left: number; top: number; right: number; bottom: number };
export function deviceFromCutout(
  rects: CutoutRect[],
  widthDp: number,
  insetTopPt: number,
): Device | null {
  const mid = widthDp / 2;
  const top = rects.filter((r) => r.top < 80 && r.right > r.left && r.bottom > r.top);
  const centered = top.find((r) => Math.abs((r.left + r.right) / 2 - mid) < widthDp * 0.2);
  if (!centered) return top.length ? deviceFor('plain', insetTopPt) : null;
  const w = centered.right - centered.left;
  const h = centered.bottom - centered.top;
  if (w > 100 || h > 40) return deviceFor('notch', Math.max(insetTopPt, centered.bottom));
  const pillH = Math.min(Math.max(h + 10, 34), 48);
  const pillTop = Math.max(centered.top + h / 2 - pillH / 2, 4);
  return {
    kind: 'island',
    pillTop,
    pillW: Math.min(Math.max(w + 16, 36), 140),
    pillH,
    statusH: Math.max(insetTopPt, pillTop + pillH),
  };
}

const DeviceContext = createContext<Device>(deviceFor('plain', 24));
export const DeviceProvider = DeviceContext.Provider;
export const useDevice = () => useContext(DeviceContext);

/**
 * Até onde (pt, a partir do topo) a ilha do app chega no estágio médio. As páginas do celular
 * começam abaixo disso, para a ilha não cobrir cartões e cabeçalhos. Com ilha de verdade ela
 * cresce dentro da área de status (59 pt); nos outros aparelhos a área de cima ganha a
 * diferença.
 */
export const MEDIUM_ROW = 24;
/** Sem ilha de verdade: a ilha do app é uma cápsula que flutua perto do topo. */
export const FLOAT_TOP = 8;
export const FLOAT_H = 36;
export function mediumBottom(d: Device): number {
  if (d.kind === 'island') return d.pillTop + d.pillH + MEDIUM_ROW;
  return FLOAT_TOP + FLOAT_H + MEDIUM_ROW;
}

/**
 * Onde termina a ilha pequena (pt). Cabeçalhos que querem ficar logo abaixo dela usam isto em
 * vez do recuo do topo (que reserva espaço para o estágio médio, maior).
 */
export function miniBottom(d: Device): number {
  if (d.kind === 'island') return Math.max(d.statusH, d.pillTop + d.pillH);
  if (d.kind === 'notch') return d.statusH;
  return FLOAT_TOP + FLOAT_H;
}
