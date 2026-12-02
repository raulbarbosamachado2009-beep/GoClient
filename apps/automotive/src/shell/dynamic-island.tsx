import Ionicons from '@expo/vector-icons/Ionicons';
import { usePathname, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { HavenaPanel } from '../havena/panel';
import { usePrototype } from '../prototype/state';
import { FONT, layout, ThemeScope, useColors } from '../theme';
import { appleEase } from '../ui/motion';
import { dismissBanner, setOnWhatsApp, useBanner } from '../whatsapp/notify';
import { requestOpenChat } from '../whatsapp/sim/outbox';
import {
  type IslandTone,
  islandDate,
  islandLine,
  setIslandOpen,
  useIslandActivity,
  useIslandOpen,
} from './island';

/**
 * Ilha dinâmica da multimídia (pedido de 02/12/2026, a partir de um vídeo de referência):
 *
 * - Uma faixa preta fina no alto da tela inteira e, pendurada nela, a ilha: um bloco preto
 *   com os cantos de cima "derretendo" na faixa (cantos côncavos) e os de baixo arredondados.
 * - Duas linhas: em cima, pequena e cinza, o contexto (data, "Parada 2 de 5", "WhatsApp");
 *   embaixo, grande e branca, o que está acontecendo, com um ícone de 3×3 quadradinhos que se
 *   acendem em sequência, com um brilho leve na cor do assunto.
 * - A largura acompanha o texto (mola) e a troca de texto passa por um desfoque rápido.
 * - Tocar abre a ilha quando a página tem conteúdo para ela (no Mapa: "Para onde vamos?" ou o
 *   cliente da rota); tocar fora fecha. Sem conteúdo, o toque faz a ação (abrir a conversa,
 *   falar com o Lucas).
 *
 * Também é a casa dos avisos de mensagem nova do WhatsApp na multimídia (o cartão que desce do
 * topo continua só no celular). Só largura e altura mudam: nenhum zoom.
 */

/** Faixa preta do cabeçalho. */
export const BAND = 10;
/** Altura da ilha fechada (contando a faixa). */
const H = 96;
/** Canto côncavo onde a ilha encontra a faixa. */
const EAR = 22;
/** Canto de baixo da ilha fechada. */
const R = 30;
/** Ilha aberta: o raio é o das molduras da multimídia (cartões de dentro ficam concêntricos). */
const OPEN_R = layout.pageRadius;
const OPEN_W = 680;
const PAD_X = 34;
/** Altura máxima aberta: até perto do menu do rodapé. */
const OPEN_MAX = layout.height - layout.dockHeight - layout.gutter - BAND;

const TONE: Record<IslandTone, string> = {
  map: '#0A84FF',
  route: '#0A84FF',
  nav: '#64D2FF',
  whatsapp: '#30D158',
  lucas: '#BF8CFF',
};

interface Shown {
  key: string;
  sub: string;
  detail?: string;
  title: string;
  tone: IslandTone;
  onPress?: () => void;
}

const WA_HOLD_MS = 4500;

export function DynamicIsland() {
  const c = useColors();
  const router = useRouter();
  const pathname = usePathname();
  const section = pathname.split('/')[1] ?? '';
  const { setOverlay } = usePrototype();
  const banner = useBanner();
  const activity = useIslandActivity();
  const open = useIslandOpen();
  const now = useMinute();

  // Mensagem do WhatsApp aberta na tela do WhatsApp não vira aviso (ver whatsapp/notify.ts).
  useEffect(() => setOnWhatsApp(section === 'whatsapp'), [section]);
  // O aviso fica alguns segundos na ilha e a ilha volta ao que estava.
  useEffect(() => {
    if (!banner) return;
    const t = setTimeout(() => dismissBanner(banner.key), WA_HOLD_MS);
    return () => clearTimeout(t);
  }, [banner]);
  // Trocar de página fecha a ilha aberta.
  // biome-ignore lint/correctness/useExhaustiveDependencies: fecha só na troca de página
  useEffect(() => setIslandOpen(false), [section]);

  const page = activity && activity.section === section ? activity : null;
  const shown: Shown = banner
    ? {
        key: `wa:${banner.key}`,
        sub: 'WhatsApp',
        detail: banner.name,
        title: islandLine(banner.text),
        tone: 'whatsapp',
        onPress: () => {
          dismissBanner(banner.key);
          requestOpenChat(banner.chatId);
          router.push('/whatsapp');
        },
      }
    : page
      ? {
          key: `page:${page.tone}:${page.sub}:${page.title}`,
          sub: page.sub,
          detail: page.detail,
          title: page.title,
          tone: page.tone,
          onPress: page.panel ? () => setIslandOpen(true) : page.onPress,
        }
      : {
          key: 'idle',
          sub: islandDate(now),
          title: 'Falar com o Lucas',
          tone: 'lucas',
          onPress: () => setOverlay(<HavenaPanel onClose={() => setOverlay(null)} />),
        };
  const expanded = open && !banner && !!page?.panel;
  const panelH = Math.min(Math.max(page?.panelHeight ?? 0, 200), OPEN_MAX);

  // Largura do conteúdo fechado (medida) → largura da ilha.
  const [natural, setNatural] = useState(0);
  const target = expanded
    ? { w: OPEN_W, h: BAND + panelH }
    : { w: natural ? natural + PAD_X * 2 : 0, h: H };
  const w = useRef(new Animated.Value(target.w)).current;
  const h = useRef(new Animated.Value(target.h)).current;
  const radius = useRef(new Animated.Value(expanded ? OPEN_R : R)).current;
  const panelO = useRef(new Animated.Value(expanded ? 1 : 0)).current;
  const first = useRef(true);
  useEffect(() => {
    if (!target.w) return;
    if (first.current) {
      first.current = false;
      w.setValue(target.w);
      h.setValue(target.h);
      return;
    }
    const spring = { damping: 22, stiffness: 240, mass: 1, useNativeDriver: false };
    Animated.parallel([
      Animated.spring(w, { toValue: target.w, ...spring }),
      Animated.spring(h, { toValue: target.h, ...spring }),
      Animated.timing(radius, {
        toValue: expanded ? OPEN_R : R,
        duration: 320,
        easing: appleEase,
        useNativeDriver: false,
      }),
      Animated.timing(panelO, {
        toValue: expanded ? 1 : 0,
        duration: expanded ? 260 : 160,
        delay: expanded ? 120 : 0,
        easing: appleEase,
        useNativeDriver: false,
      }),
    ]).start();
  }, [target.w, target.h, expanded, w, h, radius, panelO]);

  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      {/* Ilha aberta: tocar fora fecha (o mapa atrás não recebe esse toque). */}
      {expanded && (
        <Pressable
          accessibilityLabel="Fechar a ilha"
          onPress={() => setIslandOpen(false)}
          style={StyleSheet.absoluteFill}
        />
      )}
      <View pointerEvents="none" style={styles.band} />
      <HeaderStatus color={c.text} now={now} />
      <View pointerEvents="box-none" style={styles.center}>
        {/* Medida da largura natural do texto, fora da ilha (que pode estar estreita). */}
        <View
          pointerEvents="none"
          style={styles.measure}
          onLayout={(e) => setNatural(Math.ceil(e.nativeEvent.layout.width))}
        >
          <LinesContent shown={shown} still />
        </View>
        <Animated.View style={{ width: w, height: h }}>
          <Ear side="left" />
          <Ear side="right" />
          <Animated.View
            style={[
              styles.body,
              { borderBottomLeftRadius: radius, borderBottomRightRadius: radius },
            ]}
          >
            {/* Fechada: as duas linhas. Aberta: some e o conteúdo da página aparece. */}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${shown.sub}. ${shown.title}`}
              onPress={shown.onPress}
              disabled={expanded || !shown.onPress}
              style={[styles.compact, { opacity: expanded ? 0 : 1 }]}
            >
              <Lines shown={shown} />
            </Pressable>
            {page?.panel && (
              <Animated.View
                pointerEvents={expanded ? 'auto' : 'none'}
                style={[styles.panel, { height: OPEN_MAX, opacity: panelO }]}
              >
                <ThemeScope mode="dark">{expanded ? page.panel : null}</ThemeScope>
              </Animated.View>
            )}
          </Animated.View>
        </Animated.View>
      </View>
    </View>
  );
}

/**
 * As duas linhas da ilha fechada. A troca de texto entra com fade e um desfoque rápido (na
 * Web; no Android só o fade, sem custo).
 */
function Lines({ shown }: { shown: Shown }) {
  const p = useRef(new Animated.Value(1)).current;
  // biome-ignore lint/correctness/useExhaustiveDependencies: anima a cada texto novo
  useEffect(() => {
    p.setValue(0);
    Animated.timing(p, {
      toValue: 1,
      duration: 320,
      easing: appleEase,
      useNativeDriver: false,
    }).start();
  }, [shown.key]);
  const blur =
    Platform.OS === 'web'
      ? ({
          filter: p.interpolate({
            inputRange: [0, 1],
            outputRange: ['blur(6px)', 'blur(0px)'],
          }),
        } as object)
      : null;
  return (
    <Animated.View style={[styles.lines, { opacity: p }, blur]}>
      <LinesContent shown={shown} />
    </Animated.View>
  );
}

function LinesContent({ shown, still = false }: { shown: Shown; still?: boolean }) {
  return (
    <>
      <View style={styles.row}>
        <Text numberOfLines={1} style={styles.sub}>
          {shown.sub}
        </Text>
        {shown.detail ? (
          <Text numberOfLines={1} style={styles.detail}>
            {shown.detail}
          </Text>
        ) : null}
      </View>
      <View style={styles.row}>
        {still ? <View style={styles.pixels} /> : <PixelIcon tone={shown.tone} />}
        <Text numberOfLines={1} style={styles.title}>
          {shown.title}
        </Text>
      </View>
    </>
  );
}

/** Canto côncavo: liga a lateral da ilha à faixa preta de cima, numa curva suave. */
function Ear({ side }: { side: 'left' | 'right' }) {
  const d =
    side === 'left'
      ? `M0 0 L${EAR} 0 L${EAR} ${EAR} A${EAR} ${EAR} 0 0 0 0 0 Z`
      : `M${EAR} 0 L0 0 L0 ${EAR} A${EAR} ${EAR} 0 0 1 ${EAR} 0 Z`;
  return (
    <Svg
      width={EAR}
      height={EAR}
      pointerEvents="none"
      style={[styles.ear, side === 'left' ? { left: -EAR + 0.5 } : { right: -EAR + 0.5 }]}
    >
      <Path d={d} fill="#000" />
    </Svg>
  );
}

/**
 * Ícone de 3×3 quadradinhos que se acendem em sequência (como no vídeo de referência), com
 * um desenho por assunto: rota = volta em torno do centro, navegação = onda andando para a
 * frente, WhatsApp = pulso do centro para fora, Lucas e mapa = cintilar.
 */
const RING = [0, 1, 2, 5, 8, 7, 6, 3];
function cellLevel(tone: IslandTone, i: number, t: number): number {
  const x = i % 3;
  const y = Math.floor(i / 3);
  switch (tone) {
    case 'route': {
      if (i === 4) return 0.25;
      const pos = RING.indexOf(i);
      const head = t % 8;
      const back = (head - pos + 8) % 8;
      return back === 0 ? 1 : back === 1 ? 0.6 : back === 2 ? 0.3 : 0.1;
    }
    case 'nav': {
      const col = t % 4;
      return x === col ? 1 : x === col - 1 ? 0.45 : 0.12;
    }
    case 'whatsapp': {
      const ring = x === 1 && y === 1 ? 0 : x === 1 || y === 1 ? 1 : 2;
      const k = t % 4;
      return ring === k ? 1 : ring === k - 1 ? 0.45 : 0.12;
    }
    default: {
      // Cintilar: cada quadradinho num ritmo diferente.
      const v = (i * 5 + t * 3 + (i % 2) * t) % 7;
      return v < 2 ? 1 : v < 4 ? 0.5 : 0.15;
    }
  }
}

const CELL = 7;
const CELL_GAP = 2;
const TICK_MS = 150;
function PixelIcon({ tone }: { tone: IslandTone }) {
  const [t, setT] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setT((v) => (v + 1) % 840), TICK_MS);
    return () => clearInterval(id);
  }, []);
  const color = TONE[tone];
  return (
    <View
      style={[
        styles.pixels,
        Platform.OS === 'web'
          ? ({ filter: `drop-shadow(0 0 5px ${color}99)` } as object)
          : { shadowColor: color, shadowOpacity: 0.7, shadowRadius: 5 },
      ]}
    >
      {Array.from({ length: 9 }, (_, i) => (
        <View
          // biome-ignore lint/suspicious/noArrayIndexKey: grade fixa de 9 quadradinhos
          key={i}
          style={[styles.cell, { backgroundColor: color, opacity: cellLevel(tone, i, t) }]}
        />
      ))}
    </View>
  );
}

/** Hora e sinal nas laterais do cabeçalho (saíram da barra lateral, como no iPhone). */
function HeaderStatus({ color, now }: { color: string; now: Date }) {
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return (
    <View pointerEvents="none" style={styles.status}>
      <Text style={[styles.clock, { color }]}>
        {hh}:{mm}
      </Text>
      <View style={styles.signal}>
        <Ionicons name="cellular" size={26} color={color} />
        <Ionicons name="battery-full" size={32} color={color} />
      </View>
    </View>
  );
}

/** Hora de verdade, atualizada na virada de cada minuto. */
function useMinute(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    let every: ReturnType<typeof setInterval> | undefined;
    const tick = () => setNow(new Date());
    const first = setTimeout(
      () => {
        tick();
        every = setInterval(tick, 60_000);
      },
      60_000 - (Date.now() % 60_000),
    );
    return () => {
      clearTimeout(first);
      if (every) clearInterval(every);
    };
  }, []);
  return now;
}

const styles = StyleSheet.create({
  band: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: BAND,
    backgroundColor: '#000',
  },
  center: { position: 'absolute', top: 0, left: 0, right: 0, alignItems: 'center' },
  ear: { position: 'absolute', top: BAND - 0.5 },
  body: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#000',
    overflow: 'hidden',
    // Sombra suave embaixo, como no vídeo (a ilha "flutua" um pouco sobre a página).
    shadowColor: '#000',
    shadowOpacity: 0.22,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
  },
  compact: {
    position: 'absolute',
    top: BAND,
    left: 0,
    right: 0,
    height: H - BAND,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // O conteúdo mede a própria largura (não é esticado pela ilha).
  lines: { position: 'absolute', alignItems: 'center', gap: 2 },
  measure: { position: 'absolute', top: -400, opacity: 0, alignItems: 'center', gap: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  sub: { fontFamily: FONT.displayRegular, fontSize: 21, lineHeight: 26, color: '#8E8E93' },
  detail: { fontFamily: FONT.displayMedium, fontSize: 21, lineHeight: 26, color: '#C7C7CC' },
  title: {
    fontFamily: FONT.displayMedium,
    fontSize: 29,
    lineHeight: 36,
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  pixels: {
    width: CELL * 3 + CELL_GAP * 2,
    height: CELL * 3 + CELL_GAP * 2,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: CELL_GAP,
  },
  cell: { width: CELL, height: CELL, borderRadius: 1.5 },
  panel: { position: 'absolute', top: BAND, left: 0, width: OPEN_W },
  status: {
    position: 'absolute',
    top: BAND + 18,
    left: layout.gutter + 16,
    right: layout.gutter + 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  clock: { fontFamily: FONT.displaySemibold, fontSize: 30, lineHeight: 36 },
  signal: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
