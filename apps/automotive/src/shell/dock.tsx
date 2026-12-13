import { BlurView } from 'expo-blur';
import { type Href, usePathname, useRouter } from 'expo-router';
import { type ReactNode, useState } from 'react';
import { Animated, Platform, StyleSheet, View } from 'react-native';
import { LucasCloud } from '../havena/cloud';
import { usePhone, useTabBarLift } from '../layout/form-factor';
import { mapHref } from '../map/map-nav';
import { usePrototype } from '../prototype/state';
import { concentric, layout, useColors } from '../theme';
import { DOCK_BLUR, LIVE_BLUR, useDockBlurTarget } from '../ui/blur-target';
import { KyteLogo } from '../ui/brand';
import { useSpring } from '../ui/motion';
import { Blur, Touchable } from '../ui/primitives';
import { WhatsAppLogo } from '../whatsapp/brand';
import { MapAppIcon, OutlineGlyph } from './app-icons';
import { BadgeDot } from './badge-dot';
import {
  CORNER_LEFT,
  CORNER_SCALE,
  CORNER_SECTIONS,
  DOCK_BOTTOM,
  DOCK_GAP,
  DOCK_ICON,
  DOCK_PAD,
  DOCK_PANEL_H,
  DOCK_PANEL_W,
} from './dock-geometry';
import { openLucas } from './island';

/**
 * Menu da multimídia no rodapé (pedido de 02/12/2026, antes era a barra lateral): um bloco
 * arredondado no meio, embaixo, com Mapa, Kyte, o Lucas no meio, WhatsApp e Ajustes. A hora e o sinal subiram para o cabeçalho, ao lado da ilha
 * dinâmica. Um pontinho embaixo do ícone marca o app aberto e desliza por mola.
 *
 * Bordas concêntricas: raio do bloco − folga = raio dos ícones.
 */
const ICON = DOCK_ICON;
const PAD = DOCK_PAD;
const GAP = DOCK_GAP;
const PANEL_R = 36;
const ICON_R = concentric(PANEL_R, PAD);
const SLOT = ICON + GAP;
const BOTTOM = DOCK_BOTTOM;
const PANEL_H = DOCK_PANEL_H;

type Tab = {
  href: Href;
  match: string;
  label: string;
  app: 'mapa' | 'kyte' | 'whatsapp';
  /** Posição no menu (o Lucas fica no meio, na posição 2). */
  slot: number;
};
const TABS: Tab[] = [
  { href: '/mapa', match: '/mapa', label: 'Mapa', app: 'mapa', slot: 0 },
  { href: '/kyte', match: '/kyte', label: 'Kyte', app: 'kyte', slot: 1 },
  { href: '/whatsapp', match: '/whatsapp', label: 'WhatsApp', app: 'whatsapp', slot: 3 },
];
/** Lucas no meio (slot 2, pedido de 02/12/2026) e Ajustes no fim (slot 4). */
const LUCAS_X = 2 * SLOT;
const SETTINGS_X = 4 * SLOT;
const PANEL_W = DOCK_PANEL_W;

/** Bloco no modo claro: um tom abaixo do fundo (#F2F2F7) e do mapa claro. */
const LIGHT_PANEL = '#DEDEE4';

export function Dock() {
  const c = useColors();
  const pathname = usePathname();
  const router = useRouter();
  const { covered: typing, immersive } = usePrototype();
  // Dentro de uma conversa do WhatsApp o menu some (a conversa fica em tela cheia). O WhatsApp
  // fica aberto por trás nas outras abas: lá o menu volta.
  const covered = typing || (immersive && pathname.startsWith('/whatsapp'));
  const hide = useSpring(covered ? 1 : 0, { damping: 26, stiffness: 240 });
  const tab = TABS.find((t) => pathname.startsWith(t.match));
  const settings = pathname.startsWith('/configuracoes');
  const active = settings ? -2 : tab ? tab.slot : -1;
  const x = useSpring(settings ? SETTINGS_X : (tab?.slot ?? 0) * SLOT);
  const dark = c.mode === 'dark';
  const ring = dark ? '#1C1C1E' : LIGHT_PANEL;
  // Kyte e WhatsApp: o menu encolhe e desliza para o canto de baixo à esquerda (rodada 5,
  // 02/12/2026), deixando o rodapé dessas páginas livre. Mapa e Ajustes: no meio.
  // Celular (rodada 7): o mesmo menu, sempre no meio (não há espaço para o canto).
  const phone = usePhone();
  const lift = useTabBarLift();
  const corner = !phone && CORNER_SECTIONS.has(pathname.split('/')[1] ?? '');
  const p = useSpring(corner ? 1 : 0, { damping: 26, stiffness: 240 });
  const [barW, setBarW] = useState(0);
  // Escala a partir do centro: o centro do bloco vai de meio da tela para o canto.
  const dx = -(barW / 2 - CORNER_LEFT - (PANEL_W * CORNER_SCALE) / 2);
  const dy = (PANEL_H * (1 - CORNER_SCALE)) / 2;
  const move = {
    transform: [
      { translateX: p.interpolate({ inputRange: [0, 1], outputRange: [0, dx] }) },
      { translateY: p.interpolate({ inputRange: [0, 1], outputRange: [0, dy] }) },
      { scale: p.interpolate({ inputRange: [0, 1], outputRange: [1, CORNER_SCALE] }) },
    ],
  };

  return (
    // Android: elevação e collapsable para ficar por cima da página (ver a ilha dinâmica).
    <View
      collapsable={false}
      pointerEvents={covered ? 'none' : 'box-none'}
      style={[
        styles.bar,
        phone && { paddingBottom: BOTTOM + lift, height: layout.dockHeight + lift },
      ]}
      onLayout={(e) => setBarW(e.nativeEvent.layout.width)}
    >
      {phone && (
        <FadeBlur opacity={hide.interpolate({ inputRange: [0, 1], outputRange: [1, 0] })} />
      )}
      <Animated.View
        style={[
          styles.panel,
          dark ? { borderColor: c.material.border } : styles.panelLight,
          move,
          { opacity: hide.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) },
          !barW && { opacity: 0 },
        ]}
      >
        {dark && <Blur radius={40} tint={c.material.tint} />}
        <View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: dark ? 'rgba(28,28,30,0.72)' : LIGHT_PANEL },
          ]}
        />
        {active !== -1 && (
          <Animated.View
            style={[styles.dot, { backgroundColor: c.text, transform: [{ translateX: x }] }]}
          />
        )}
        {TABS.map((t) => (
          <Slot
            key={t.app}
            left={t.slot * SLOT}
            label={t.label}
            selected={t.slot === active}
            onPress={() => router.replace(t.app === 'mapa' ? mapHref() : t.href)}
            badge={
              t.app === 'mapa' ? null : (
                <BadgeDot app={t.app} size={24} ring={ring} hidden={t.slot === active} />
              )
            }
          >
            {t.app === 'kyte' ? (
              <KyteLogo size={ICON} />
            ) : t.app === 'whatsapp' ? (
              <WhatsAppLogo size={ICON} />
            ) : (
              <View style={[styles.icon, { overflow: 'hidden' }]}>
                <MapAppIcon size={ICON} dark={dark} />
              </View>
            )}
          </Slot>
        ))}
        {/* Lucas: a ilha dinâmica se abre com ele dentro (02/12/2026). */}
        <Slot left={LUCAS_X} label="Falar com o Lucas" onPress={() => openLucas()}>
          <LucasCloud size={ICON - 10} ambient />
        </Slot>
        <Slot
          left={SETTINGS_X}
          label="Ajustes"
          selected={settings}
          onPress={() => router.replace('/configuracoes')}
        >
          <View style={[styles.icon, { backgroundColor: dark ? '#3A3A3C' : '#8E8E93' }]}>
            <OutlineGlyph glyph="ajustes" size={52} color="#FFFFFF" />
          </View>
        </Slot>
      </Animated.View>
    </View>
  );
}

function Slot({
  left,
  label,
  selected,
  onPress,
  children,
  badge,
}: {
  left: number;
  label: string;
  selected?: boolean;
  onPress: () => void;
  children: ReactNode;
  badge?: ReactNode;
}) {
  return (
    <Touchable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      scaleTo={0.9}
      style={[styles.slot, { left: PAD + left }]}
    >
      {children}
      {badge}
    </Touchable>
  );
}

const styles = StyleSheet.create({
  fade: { position: 'absolute', left: 0, right: 0, bottom: 0, top: -48 },
  fadeStep: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: layout.dockHeight,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: BOTTOM,
    zIndex: 60,
    elevation: 60,
  },
  panel: {
    width: PANEL_W,
    height: PANEL_H,
    borderRadius: PANEL_R,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  panelLight: {
    borderColor: 'rgba(0,0,0,0.08)',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
  },
  slot: {
    position: 'absolute',
    top: PAD,
    width: ICON,
    height: ICON,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    width: ICON,
    height: ICON,
    borderRadius: ICON_R,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // App aberto: pontinho embaixo do ícone (como no Dock da Apple).
  dot: {
    position: 'absolute',
    bottom: 4,
    left: PAD + ICON / 2 - 3,
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});

/**
 * Celular: desfoque atrás do menu, forte embaixo e sumindo para cima (pedido de 03/12/2026),
 * para o conteúdo que passa por trás não brigar com os ícones.
 */
function FadeBlur({ opacity }: { opacity: Animated.AnimatedInterpolation<number> }) {
  // Só desfoque, sem cor (03/12/2026: a cor virava neblina no claro e sombra no escuro). Na
  // web: backdrop-filter com máscara em degradê. No aparelho: camadas de BlurView, cada uma
  // mais alta e mais fraca, somando forte embaixo e sumindo para cima.
  if (Platform.OS === 'web') {
    const fade = {
      backdropFilter: 'blur(14px)',
      WebkitBackdropFilter: 'blur(14px)',
      maskImage: 'linear-gradient(to top, #000 35%, transparent)',
      WebkitMaskImage: 'linear-gradient(to top, #000 35%, transparent)',
    } as object;
    return (
      <Animated.View pointerEvents="none" style={[styles.fade, { opacity }]}>
        <View style={[StyleSheet.absoluteFill, fade]} />
      </Animated.View>
    );
  }
  return <NativeFade opacity={opacity} />;
}

function NativeFade({ opacity }: { opacity: Animated.AnimatedInterpolation<number> }) {
  const target = useDockBlurTarget();
  const android = Platform.OS === 'android';
  // Android: o desfoque ao vivo do app fica desligado (travava o mapa), mas o do rodapé volta
  // pela placa de vídeo no Android 12+ (ver DOCK_BLUR). Antes disso, sem o efeito.
  if (!DOCK_BLUR || (android && !target)) return null;
  return (
    <Animated.View pointerEvents="none" style={[styles.fade, { opacity }]}>
      {FADE_STEPS.map((k) => (
        <BlurView
          key={k}
          // Android: o raio é intensidade ÷ fator de redução; fator baixo dá raio de ~20 com a
          // intensidade (e o véu de cor dela) pequena, para ficar só desfoque.
          intensity={android ? 18 : 14}
          tint="default"
          blurTarget={android ? (target ?? undefined) : undefined}
          blurMethod={android ? 'dimezisBlurViewSdk31Plus' : undefined}
          blurReductionFactor={android ? 0.9 : undefined}
          style={[styles.fadeStep, { height: `${Math.round(k * 100)}%` }]}
        />
      ))}
    </Animated.View>
  );
}

/** Alturas das camadas do desfoque no aparelho (fração da faixa, de cima para baixo). */
const FADE_STEPS = [1, 0.75, 0.5, 0.3];
