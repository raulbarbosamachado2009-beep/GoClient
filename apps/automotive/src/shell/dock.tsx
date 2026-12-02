import { type Href, usePathname, useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { LucasCloud } from '../havena/cloud';
import { HavenaPanel } from '../havena/panel';
import { mapHref } from '../map/map-nav';
import { usePrototype } from '../prototype/state';
import { concentric, layout, useColors } from '../theme';
import { KyteLogo } from '../ui/brand';
import { useSpring } from '../ui/motion';
import { Blur, Touchable } from '../ui/primitives';
import { WhatsAppLogo } from '../whatsapp/brand';
import { MapAppIcon, OutlineGlyph } from './app-icons';
import { BadgeDot } from './badge-dot';

/**
 * Menu da multimídia no rodapé (pedido de 02/12/2026, antes era a barra lateral): um bloco
 * arredondado no meio, embaixo, com os apps lado a lado (Mapa, Kyte, WhatsApp), o Lucas e,
 * depois de um traço, os Ajustes. A hora e o sinal subiram para o cabeçalho, ao lado da ilha
 * dinâmica. Um pontinho embaixo do ícone marca o app aberto e desliza por mola.
 *
 * Bordas concêntricas: raio do bloco − folga = raio dos ícones.
 */
const ICON = 80;
const PAD = 12;
const GAP = 22;
const PANEL_R = 36;
const ICON_R = concentric(PANEL_R, PAD);
const SLOT = ICON + GAP;
/** Afastamento do bloco até a borda de baixo da tela. */
const BOTTOM = 14;
const PANEL_H = ICON + PAD * 2;

type Tab = { href: Href; match: string; label: string; app: 'mapa' | 'kyte' | 'whatsapp' };
const TABS: Tab[] = [
  { href: '/mapa', match: '/mapa', label: 'Mapa', app: 'mapa' },
  { href: '/kyte', match: '/kyte', label: 'Kyte', app: 'kyte' },
  { href: '/whatsapp', match: '/whatsapp', label: 'WhatsApp', app: 'whatsapp' },
];
/** Lucas (slot 3), traço e Ajustes (slot 4, depois do traço). */
const SEP = 26;
const SETTINGS_X = 4 * SLOT + SEP;
const PANEL_W = SETTINGS_X + ICON + PAD * 2;

/** Bloco no modo claro: um tom abaixo do fundo (#F2F2F7) e do mapa claro. */
const LIGHT_PANEL = '#DEDEE4';

export function Dock() {
  const c = useColors();
  const pathname = usePathname();
  const router = useRouter();
  const { setOverlay } = usePrototype();
  const tab = TABS.findIndex((t) => pathname.startsWith(t.match));
  const settings = pathname.startsWith('/configuracoes');
  const active = settings ? -2 : tab;
  const x = useSpring(settings ? SETTINGS_X : Math.max(tab, 0) * SLOT);
  const dark = c.mode === 'dark';
  const ring = dark ? '#1C1C1E' : LIGHT_PANEL;
  const openHavena = () => setOverlay(<HavenaPanel onClose={() => setOverlay(null)} />);

  return (
    <View pointerEvents="box-none" style={styles.bar}>
      <View style={[styles.panel, dark ? { borderColor: c.material.border } : styles.panelLight]}>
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
        {TABS.map((t, i) => (
          <Slot
            key={t.app}
            left={i * SLOT}
            label={t.label}
            selected={i === active}
            onPress={() => router.replace(t.app === 'mapa' ? mapHref() : t.href)}
            badge={
              t.app === 'mapa' ? null : (
                <BadgeDot app={t.app} size={24} ring={ring} hidden={i === active} />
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
        <Slot left={3 * SLOT} label="Falar com o Lucas" onPress={openHavena}>
          <LucasCloud size={ICON - 10} ambient />
        </Slot>
        <View
          style={[
            styles.sep,
            { left: PAD + 4 * SLOT - GAP / 2 + (SEP - GAP) / 2, backgroundColor: c.separator },
          ]}
        />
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
      </View>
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
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: layout.dockHeight,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: BOTTOM,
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
  sep: { position: 'absolute', top: PAD + 14, width: 2, height: ICON - 28, borderRadius: 1 },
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
