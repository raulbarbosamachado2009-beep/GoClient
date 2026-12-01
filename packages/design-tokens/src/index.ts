/**
 * Tokens de design do GoClient.
 *
 * Uma única fonte de valores visuais para todas as plataformas. Os valores são números
 * (px/dp) e cores hex, consumíveis diretamente pelo React Native e convertidos em
 * variáveis CSS para a Web (`toCssVariables`).
 *
 * Direção: design system da Apple (Human Interface Guidelines, iOS 26): cores de sistema,
 * SF Pro com a escala do Dynamic Type, listas agrupadas e cantos generosos. Um único
 * acento, sem gradientes ou neon. Profundidade vem de contraste de superfície e bordas finas.
 */

export const colors = {
  /** Fundo da aplicação (systemBackground escuro). */
  background: '#000000',
  /** Superfícies em camadas, com os cinzas de sistema da Apple (escuro). */
  surface: '#1C1C1E',
  surfaceRaised: '#2C2C2E',
  surfaceOverlay: '#3A3A3C',
  /** Separador opaco e borda mais forte (opaqueSeparator / systemGray4). */
  border: '#38383A',
  borderStrong: '#48484A',
  text: '#FFFFFF',
  /** secondaryLabel e tertiaryLabel do iOS sobre o preto, já opacos. */
  textSecondary: '#98989F',
  textTertiary: '#5C5C61',
  /** Acento único (systemBlue), usado com parcimônia em ações primárias e estados ativos. */
  accent: '#0A84FF',
  accentPressed: '#0071E3',
  onAccent: '#FFFFFF',
  success: '#30D158',
  warning: '#FFD60A',
  danger: '#FF453A',
} as const;

/**
 * Cores de sistema da Apple no modo claro, para as plataformas que oferecem os dois modos.
 * Mesmas chaves de `colors`.
 */
export const lightColors = {
  background: '#F2F2F7',
  surface: '#FFFFFF',
  surfaceRaised: '#FFFFFF',
  surfaceOverlay: '#E5E5EA',
  border: '#C6C6C8',
  borderStrong: '#AEAEB2',
  text: '#000000',
  textSecondary: '#8A8A8E',
  textTertiary: '#C4C4C7',
  accent: '#007AFF',
  accentPressed: '#0062CC',
  onAccent: '#FFFFFF',
  success: '#34C759',
  warning: '#FFCC00',
  danger: '#FF3B30',
} as const satisfies Record<keyof typeof colors, string>;

/** Escala de espaçamento em múltiplos de 4. */
export const spacing = {
  0: 0,
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
  12: 48,
  16: 64,
} as const;

/** Raios no estilo iOS 26: cantos generosos e botões em cápsula (`full`). */
export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 26,
  full: 9999,
} as const;

export const fontFamily = {
  /** Fonte do sistema: SF no Apple, Roboto no Android, system-ui na Web. */
  sans: 'System',
  web: 'system-ui, -apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "Helvetica Neue", "Segoe UI", Roboto, sans-serif',
} as const;

export const fontWeight = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
} as const;

export interface TypeStyle {
  fontSize: number;
  lineHeight: number;
  fontWeight: (typeof fontWeight)[keyof typeof fontWeight];
  letterSpacing?: number;
}

/**
 * Escala tipográfica do iOS (Dynamic Type no tamanho padrão "Large"), em pontos, com o
 * espaçamento entre letras (tracking) do SF Pro em cada tamanho.
 */
export const typography = {
  largeTitle: { fontSize: 34, lineHeight: 41, fontWeight: '700', letterSpacing: 0.4 },
  title: { fontSize: 28, lineHeight: 34, fontWeight: '700', letterSpacing: 0.38 },
  title2: { fontSize: 22, lineHeight: 28, fontWeight: '700', letterSpacing: -0.26 },
  title3: { fontSize: 20, lineHeight: 25, fontWeight: '600', letterSpacing: -0.45 },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '600', letterSpacing: -0.43 },
  body: { fontSize: 17, lineHeight: 22, fontWeight: '400', letterSpacing: -0.43 },
  callout: { fontSize: 16, lineHeight: 21, fontWeight: '400', letterSpacing: -0.31 },
  subheadline: { fontSize: 15, lineHeight: 20, fontWeight: '400', letterSpacing: -0.23 },
  footnote: { fontSize: 13, lineHeight: 18, fontWeight: '400', letterSpacing: -0.08 },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '400', letterSpacing: 0 },
  caption2: { fontSize: 11, lineHeight: 13, fontWeight: '400', letterSpacing: 0.06 },
} as const satisfies Record<string, TypeStyle>;

/** Durações e curvas de animação — sutis, nunca decorativas. */
export const motion = {
  duration: { instant: 0, fast: 120, normal: 200, slow: 320 },
  easing: {
    standard: [0.2, 0, 0, 1] as const,
    decelerate: [0, 0, 0, 1] as const,
    accelerate: [0.3, 0, 1, 1] as const,
  },
  /** Molas no estilo do UIKit/SwiftUI (`.smooth` e `.snappy`), para o React Native. */
  spring: {
    smooth: { damping: 26, stiffness: 260, mass: 1 },
    snappy: { damping: 22, stiffness: 380, mass: 1 },
  },
} as const;

/**
 * Ajustes para o Automotive (referência 1600×900, uso com o veículo em movimento):
 * alvos de toque maiores, texto maior e espaçamento mais generoso para evitar
 * toques acidentais.
 */
export const automotive = {
  viewport: { width: 1600, height: 900 },
  /** Alvo mínimo de toque, em dp. */
  minTouchTarget: 76,
  /** Espaço mínimo entre alvos de toque adjacentes, em dp. */
  minTargetGap: 16,
  typography: {
    title: { fontSize: 36, lineHeight: 44, fontWeight: '600' },
    headline: { fontSize: 28, lineHeight: 34, fontWeight: '600' },
    body: { fontSize: 24, lineHeight: 32, fontWeight: '400' },
    caption: { fontSize: 20, lineHeight: 26, fontWeight: '400' },
  } as const satisfies Record<string, TypeStyle>,
} as const;

export const mobile = {
  minTouchTarget: 44,
} as const;

export const tokens = {
  colors,
  lightColors,
  spacing,
  radius,
  fontFamily,
  fontWeight,
  typography,
  motion,
} as const;

/** Converte os tokens em variáveis CSS (`--gc-color-accent: #0A84FF;`). */
export function toCssVariables(): string {
  const lines: string[] = [];
  for (const [name, value] of Object.entries(colors)) {
    lines.push(`--gc-color-${kebab(name)}: ${value};`);
  }
  for (const [name, value] of Object.entries(spacing)) {
    lines.push(`--gc-space-${name}: ${value}px;`);
  }
  for (const [name, value] of Object.entries(radius)) {
    lines.push(`--gc-radius-${name}: ${value}px;`);
  }
  for (const [name, value] of Object.entries(motion.duration)) {
    lines.push(`--gc-duration-${name}: ${value}ms;`);
  }
  lines.push(`--gc-font-sans: ${fontFamily.web};`);
  return lines.join('\n');
}

function kebab(value: string): string {
  return value.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
}
