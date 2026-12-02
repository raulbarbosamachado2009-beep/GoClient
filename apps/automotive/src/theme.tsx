import { createContext, type ReactNode, useContext, useMemo, useState } from 'react';
import { Platform, type TextStyle } from 'react-native';
import { useClockMode } from './theme-schedule';
import { LIVE_BLUR } from './ui/blur-target';

/**
 * Tema do GoClient Automotive — linguagem visual do Apple CarPlay.
 * Duas paletas (escuro e claro) com os valores de sistema da Apple, tipografia SF Pro e
 * medidas para a tela de 1600×900.
 */

export type Mode = 'dark' | 'light';
export type ThemePreference = Mode | 'auto';

export interface Palette {
  mode: Mode;
  background: string;
  /** Células e painéis agrupados (estilo "inset grouped" do iOS). */
  grouped: string;
  elevated: string;
  fill: string;
  fillStrong: string;
  separator: string;
  text: string;
  textSecondary: string;
  textTertiary: string;
  accent: string;
  onAccent: string;
  success: string;
  danger: string;
  warning: string;
  scrim: string;
  /** Material translúcido (desfoque) sobre o mapa. */
  material: { tint: 'dark' | 'light'; fallback: string; border: string };
  sidebar: string;
  map: {
    ground: string;
    block: string;
    street: string;
    streetCasing: string;
    avenue: string;
    highway: string;
    park: string;
    water: string;
    label: string;
    route: string;
    routeCasing: string;
  };
}

const dark: Palette = {
  mode: 'dark',
  background: '#000000',
  grouped: '#1C1C1E',
  elevated: '#2C2C2E',
  fill: 'rgba(118,118,128,0.24)',
  fillStrong: 'rgba(118,118,128,0.36)',
  separator: 'rgba(84,84,88,0.6)',
  text: '#FFFFFF',
  textSecondary: 'rgba(235,235,245,0.62)',
  textTertiary: 'rgba(235,235,245,0.32)',
  accent: '#0A84FF',
  onAccent: '#FFFFFF',
  success: '#30D158',
  danger: '#FF453A',
  warning: '#FFD60A',
  scrim: 'rgba(0,0,0,0.55)',
  material: {
    tint: 'dark',
    fallback: LIVE_BLUR ? 'rgba(28,28,30,0.74)' : 'rgba(28,28,30,0.94)',
    border: 'rgba(255,255,255,0.1)',
  },
  sidebar: '#0C0C0D',
  map: {
    ground: '#1B1D21',
    block: '#202328',
    street: '#34373E',
    streetCasing: '#1B1D21',
    avenue: '#41454D',
    highway: '#6A5A33',
    park: '#1D3226',
    water: '#18304A',
    label: '#8D929B',
    route: '#0A84FF',
    routeCasing: '#0A4A8F',
  },
};

const light: Palette = {
  mode: 'light',
  background: '#F2F2F7',
  grouped: '#FFFFFF',
  elevated: '#FFFFFF',
  fill: 'rgba(118,118,128,0.12)',
  fillStrong: 'rgba(118,118,128,0.2)',
  separator: 'rgba(60,60,67,0.22)',
  text: '#000000',
  textSecondary: 'rgba(60,60,67,0.64)',
  textTertiary: 'rgba(60,60,67,0.32)',
  accent: '#007AFF',
  onAccent: '#FFFFFF',
  success: '#34C759',
  danger: '#FF3B30',
  warning: '#FFCC00',
  scrim: 'rgba(0,0,0,0.28)',
  material: {
    tint: 'light',
    // Branco (e não o cinza do fundo #F2F2F7), com borda escura fina, para os cartões se
    // destacarem do fundo do app no modo claro.
    fallback: LIVE_BLUR ? 'rgba(255,255,255,0.86)' : 'rgba(255,255,255,0.97)',
    border: 'rgba(0,0,0,0.07)',
  },
  sidebar: '#E6E6EB',
  map: {
    ground: '#F1EEE8',
    block: '#ECE8E0',
    street: '#FFFFFF',
    streetCasing: '#DDD8CF',
    avenue: '#FFFFFF',
    highway: '#F8D488',
    park: '#CBE7C0',
    water: '#A3D2F3',
    label: '#7A766E',
    route: '#007AFF',
    routeCasing: '#0A5BC4',
  },
};

export const palettes = { dark, light } as const;

/* ---------------- Tipografia SF Pro ---------------- */

/** Famílias registradas no carregamento (ver `fonts.ts`). */
export const FONT = {
  displayLight: 'SFProDisplay-Light',
  displayRegular: 'SFProDisplay-Regular',
  displayMedium: 'SFProDisplay-Medium',
  displaySemibold: 'SFProDisplay-Semibold',
  displayBold: 'SFProDisplay-Bold',
  textRegular: 'SFProText-Regular',
  textMedium: 'SFProText-Medium',
  textSemibold: 'SFProText-Semibold',
} as const;

/**
 * Como no iOS: SF Pro Display a partir de 20 pt, SF Pro Text abaixo disso. O peso vem da
 * família (fontWeight fica neutro para não sintetizar negrito no Android).
 */
export const type = {
  largeTitle: {
    fontFamily: FONT.displaySemibold,
    fontSize: 54,
    lineHeight: 62,
    letterSpacing: -0.4,
  },
  title: { fontFamily: FONT.displaySemibold, fontSize: 40, lineHeight: 48, letterSpacing: -0.2 },
  title2: { fontFamily: FONT.displaySemibold, fontSize: 32, lineHeight: 38, letterSpacing: -0.1 },
  headline: { fontFamily: FONT.displayMedium, fontSize: 26, lineHeight: 32 },
  body: { fontFamily: FONT.displayRegular, fontSize: 24, lineHeight: 30 },
  bodyStrong: { fontFamily: FONT.displayMedium, fontSize: 24, lineHeight: 30 },
  callout: { fontFamily: FONT.displayRegular, fontSize: 21, lineHeight: 27 },
  subhead: { fontFamily: FONT.displayMedium, fontSize: 20, lineHeight: 25 },
  caption: { fontFamily: FONT.textRegular, fontSize: 18, lineHeight: 23 },
  footnote: { fontFamily: FONT.textSemibold, fontSize: 16, lineHeight: 20 },
} as const satisfies Record<string, TextStyle>;

export type TypeVariant = keyof typeof type;

/* ---------------- Medidas ---------------- */

export const spacing = {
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

export const layout = {
  width: 1600,
  height: 900,
  gutter: 24,
  /**
   * Multimídia (02/12/2026): o menu fica no rodapé (dock) e a ilha dinâmica fica colada no
   * cabeçalho. `headerHeight` é a faixa de cima (ilha, hora e sinal); `dockHeight` a de baixo.
   * As páginas ficam entre as duas.
   */
  headerHeight: 106,
  /**
   * Páginas em tela cheia (02/12/2026, rodada 4): o cabeçalho das páginas sobe para a faixa de
   * cima, ao lado da ilha. `headerRight` é o espaço da hora, do sinal e da bateria à direita
   * (os botões da página ficam à esquerda dele) e `islandMaxW` a largura máxima da ilha
   * fechada no meio (o que fica de cada lado é das páginas).
   */
  headerRight: 250,
  islandMaxW: 520,
  dockHeight: 132,
  /** Raio da moldura das páginas na multimídia (o mesmo do painel do Mapa). */
  pageRadius: 48,
  /** Alvo mínimo de toque no carro. */
  touch: 76,
  radius: { sm: 12, md: 18, lg: 24, xl: 32 },
} as const;

/**
 * Bordas concêntricas: o raio de dentro é o raio de fora menos o espaço entre as bordas
 * (ex.: cartão com raio 48 e 18 de espaçamento → peças de dentro com raio 30). Assim as
 * curvas de dentro e de fora ficam paralelas, como nos aparelhos da Apple. Nunca fica
 * abaixo de `min`, para a peça de dentro não virar um canto vivo.
 */
export function concentric(outer: number, padding: number, min = 8): number {
  return Math.max(outer - padding, min);
}

export const nativeDriver = Platform.OS !== 'web';

/* ---------------- Contexto ---------------- */

interface ThemeState {
  c: Palette;
  preference: ThemePreference;
  setPreference: (p: ThemePreference) => void;
}

// Modo claro é o padrão do sistema (pedido do usuário em 26/11/2026); o escuro fica em Ajustes.
const ThemeContext = createContext<ThemeState>({
  c: light,
  preference: 'light',
  setPreference: () => {},
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreference] = useState<ThemePreference>('light');
  // "Automático" segue o horário (escuro das 17h às 5h59), não o tema do aparelho.
  const clock = useClockMode(preference === 'auto');
  const mode: Mode = preference === 'auto' ? clock : preference;
  const value = useMemo(
    () => ({ c: palettes[mode], preference, setPreference }),
    [mode, preference],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeState {
  return useContext(ThemeContext);
}

/** Atalho para a paleta atual. */
export function useColors(): Palette {
  return useContext(ThemeContext).c;
}

/**
 * Força um tema num pedaço do app, sem mudar a preferência da pessoa. O onboarding é sempre
 * escuro (pedido de 02/12/2026, referência de telas escuras com cartões empilhados).
 */
export function ThemeScope({ mode, children }: { mode: Mode; children: ReactNode }) {
  const parent = useContext(ThemeContext);
  const value = useMemo(() => ({ ...parent, c: palettes[mode] }), [parent, mode]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
