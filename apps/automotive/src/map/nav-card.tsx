import { composeArrivalMessage, roundArrivalMinutes } from '@goclient/core';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  PanResponder,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { composeWhatsApp } from '../integrations/contact';
import { useTabBarSpace } from '../layout/form-factor';
import type { MockClient } from '../mocks/data';
import { concentric, spacing, useColors } from '../theme';
import { Marquee } from '../ui/marquee';
import { appleEase, Swap } from '../ui/motion';
import { Avatar, Blur, Icon, type IconName, Text, Touchable } from '../ui/primitives';
import { ClientHistory } from './client-history';
import { LastSale } from './last-sale';
import { RouteQueue } from './route-queue';
import { SheetLock } from './sheet-context';
import { isPlace } from './stops';

/**
 * Cartão do cliente durante a navegação (celular). Pedido do usuário (27/11):
 *
 * - Um botão só para encerrar (antes havia "Encerrar navegação" e um "×" com a mesma função).
 * - Começa com o botão vermelho largo; 2 s depois o cartão se recolhe: o botão vira um
 *   quadrado arredondado com "×" à direita e, à esquerda, ficam a foto, o nome e o endereço.
 * - Tocar (ou arrastar para cima) no cartão, menos nos botões, abre as opções; de novo, fecha.
 *
 * 01/12/2026 (pedido do usuário, comparando com a multimídia): o endereço aparece uma vez só,
 * embaixo do nome, numa linha que passa como letreiro. As opções são as do cartão da
 * multimídia: "Ver lista" (fila da rota, reordenável) e "Parada 1 de 5", Última venda
 * (comanda do Kyte), Histórico, WhatsApp e as setas de parada anterior/próxima. A lista, a
 * comanda e o histórico abrem dentro do próprio cartão, numa área com rolagem de altura fixa,
 * para o cartão não cobrir o mapa. Saíram o "Pedido" e o bloco "Endereço".
 *
 * Bordas concêntricas: cartão 52 de raio com 20 de margem → peças de dentro com 32.
 */
const R = 52;
const PAD = 20;
const INNER = concentric(R, PAD);
/** Altura da linha de cima (foto, nome, endereço e o "×"). */
const ROW = 84;
const GAP = spacing[5];
const COLLAPSE_AFTER = 2000;

type Level = 0 | 1 | 2;
/** O que abre na parte de baixo do cartão. */
type Panel = 'list' | 'last' | 'hist';
/** Altura máxima da lista/comanda/histórico (rola por dentro). */
const PANEL_MAX = 600;
/** Botões quadrados das opções. */
const SQ = 88;

export function NavCard({
  client,
  stopLabel,
  secondsToArrive,
  onStop,
  queue = [],
  onPick,
  onReorder,
  onNext,
  onPrevious,
}: {
  client: MockClient;
  stopLabel?: string;
  /** Tempo até o cliente (para a mensagem de WhatsApp dizer em quantos minutos chegamos). */
  secondsToArrive: number | null;
  /** Encerra a navegação (o único botão de cancelar do cartão). */
  onStop: () => void;
  /** Paradas da rota, na ordem (lista "Ver lista"; só com mais de uma parada). */
  queue?: MockClient[];
  /** Tocar numa parada da lista: vai até ela. */
  onPick?: (id: string) => void;
  /** Mudar a ordem da fila (Regra 3: só reordena). */
  onReorder?: (ids: string[]) => void;
  onNext?: () => void;
  onPrevious?: () => void;
}) {
  const c = useColors();
  const router = useRouter();
  const bottom = useTabBarSpace() + 12;
  const place = isPlace(client.id);
  const hasQueue = queue.length > 1;
  const [width, setWidth] = useState(0);
  const [level, setLevel] = useState<Level>(0);
  const [panel, setPanel] = useState<Panel>(hasQueue ? 'list' : 'last');
  const [collapsed, setCollapsed] = useState(false);
  const [midH, setMidH] = useState(0);
  const [bigH, setBigH] = useState(0);
  const [dragging, setDragging] = useState(false);
  const lockScroll = useCallback((locked: boolean) => setDragging(locked), []);
  // 0 = botão vermelho largo embaixo; 1 = recolhido no quadrado com "×".
  const p = useRef(new Animated.Value(0)).current;
  const h = useRef(new Animated.Value(PAD * 2 + ROW * 2 + GAP)).current;

  const collapse = () => {
    if (collapsed) return;
    setCollapsed(true);
    Animated.timing(p, {
      toValue: 1,
      duration: 620,
      easing: appleEase,
      useNativeDriver: false,
    }).start();
  };
  // biome-ignore lint/correctness/useExhaustiveDependencies: só ao começar a navegação
  useEffect(() => {
    const t = setTimeout(collapse, COLLAPSE_AFTER);
    return () => clearTimeout(t);
  }, []);

  const introH = PAD * 2 + ROW * 2 + GAP;
  const miniH = PAD * 2 + ROW;
  const target = !collapsed
    ? introH
    : miniH + (level >= 1 ? GAP + midH : 0) + (level >= 2 ? bigH : 0);
  useEffect(() => {
    Animated.timing(h, {
      toValue: target,
      duration: 520,
      easing: Easing.bezier(0.2, 0.9, 0.25, 1),
      useNativeDriver: false,
    }).start();
  }, [target, h]);

  // As opções e a lista só aparecem quando o cartão chega nelas (fade).
  const midO = useRef(new Animated.Value(0)).current;
  const bigO = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const fade = (v: Animated.Value, on: boolean) =>
      Animated.timing(v, {
        toValue: on ? 1 : 0,
        duration: on ? 420 : 200,
        delay: on ? 120 : 0,
        useNativeDriver: false,
      });
    Animated.parallel([
      fade(midO, collapsed && level >= 1),
      fade(bigO, collapsed && level >= 2),
    ]).start();
  }, [collapsed, level, midO, bigO]);

  const levelRef = useRef(level);
  levelRef.current = level;
  // Toque no cartão: abre/fecha as opções (com a lista aberta, volta para as opções).
  // Arrastar para cima abre mais; para baixo, fecha.
  const go = (dir: 1 | -1 | 0) => {
    collapse();
    const cur = levelRef.current;
    const next =
      dir === 0 ? (cur === 0 ? 1 : cur === 1 ? 0 : 1) : Math.min(2, Math.max(0, cur + dir));
    setLevel(next as Level);
  };
  const goRef = useRef(go);
  goRef.current = go;
  // Botões "Ver lista", "Última venda" e "Histórico": abrem (ou fecham) a parte de baixo.
  const toggle = (which: Panel) => {
    collapse();
    if (level === 2 && panel === which) {
      setLevel(1);
      return;
    }
    setPanel(which);
    setLevel(2);
  };
  // Toque ou gesto na parte de cima do cartão (os botões respondem antes). A lista de baixo
  // fica fora, para rolar e arrastar paradas sem fechar o cartão.
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dy) > 8 || Math.abs(g.dx) > 8,
      onPanResponderRelease: (_e, g) => {
        if (g.dy < -24) goRef.current(1);
        else if (g.dy > 24) goRef.current(-1);
        else goRef.current(0);
      },
    }),
  ).current;

  const inner = Math.max(width - PAD * 2, 1);
  const btnTop = p.interpolate({ inputRange: [0, 1], outputRange: [PAD + ROW + GAP, PAD] });
  const btnLeft = p.interpolate({ inputRange: [0, 1], outputRange: [PAD, PAD + inner - ROW] });
  const btnW = p.interpolate({ inputRange: [0, 1], outputRange: [inner, ROW] });
  const labelO = p.interpolate({
    inputRange: [0, 0.35],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });
  const xO = p.interpolate({ inputRange: [0.45, 1], outputRange: [0, 1], extrapolate: 'clamp' });
  const blurO = p.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 1, 0] });
  const webBlur =
    Platform.OS === 'web'
      ? {
          filter: p.interpolate({
            inputRange: [0, 0.5, 1],
            outputRange: ['blur(0px)', 'blur(4px)', 'blur(0px)'],
          }),
        }
      : null;

  const tile = c.mode === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.75)';
  const soft = c.mode === 'dark' ? 'rgba(10,132,255,0.2)' : 'rgba(0,122,255,0.12)';
  const district = client.district.split(' · ')[0] ?? '';
  const address = [client.address, district].filter(Boolean).join(' · ');
  const whatsapp = () => {
    if (!client.phone) return;
    composeWhatsApp(
      {
        to: client.name.split(' ')[0] ?? client.name,
        phone: client.phone,
        text: composeArrivalMessage({
          name: client.name,
          minutes: secondsToArrive != null ? roundArrivalMinutes(secondsToArrive) : undefined,
        }),
      },
      router,
    );
  };
  const square = (icon: IconName, label: string, onPress: () => void, on?: boolean) => (
    <Touchable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={on === undefined ? undefined : { selected: on }}
      onPress={onPress}
      style={[styles.square, { backgroundColor: on ? soft : tile }]}
    >
      <Icon name={icon} size={40} color={on ? c.accent : c.text} />
    </Touchable>
  );
  const open = level === 2;
  const topH = PAD + ROW + GAP + midH;

  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      <Animated.View
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        style={[styles.card, { bottom, height: h, borderColor: c.material.border }]}
      >
        <Blur radius={44} tint={c.material.tint} />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: c.material.fallback }]} />

        {/* Parte de cima (nome, opções e o "×"): toque e gesto abrem e fecham o cartão. */}
        <View
          {...pan.panHandlers}
          style={[
            styles.top,
            { height: collapsed && level >= 1 ? topH : '100%' },
            Platform.OS === 'web' ? ({ cursor: 'pointer', userSelect: 'none' } as object) : null,
          ]}
        >
          {/* Foto, nome e o endereço (uma vez só, em letreiro). Reserva o lugar do "×". */}
          <View style={[styles.row, { paddingRight: ROW + spacing[4] }]}>
            {place ? (
              <View style={[styles.placeIcon, { backgroundColor: '#FF375F' }]}>
                <Icon name="location-sharp" size={44} color="#FFFFFF" />
              </View>
            ) : (
              <Avatar name={client.name} size={ROW} radius={INNER} />
            )}
            <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
              <Text variant="title2" numberOfLines={1} style={TYPE.name}>
                {client.tradeName || client.name}
              </Text>
              <Marquee
                text={address}
                lineHeight={TYPE.sub.lineHeight}
                style={[TYPE.sub, { color: c.textSecondary }]}
              />
            </View>
          </View>

          {/* Opções: as mesmas do cartão da multimídia. */}
          <Animated.View
            pointerEvents={collapsed && level >= 1 ? 'box-none' : 'none'}
            style={[styles.section, { top: PAD + ROW + GAP, opacity: midO }]}
            onLayout={(e) => setMidH(e.nativeEvent.layout.height)}
          >
            <View style={styles.line}>
              {hasQueue ? (
                <Touchable
                  accessibilityRole="button"
                  accessibilityLabel={open && panel === 'list' ? 'Fechar lista' : 'Ver lista'}
                  onPress={() => toggle('list')}
                  style={styles.link}
                >
                  <Icon name="list" size={34} color={c.accent} />
                  <Text variant="headline" tone="accent" style={TYPE.link}>
                    {open && panel === 'list' ? 'Fechar lista' : 'Ver lista'}
                  </Text>
                </Touchable>
              ) : (
                <View />
              )}
              <Text variant="callout" tone="secondary" numberOfLines={1} style={TYPE.sub}>
                {stopLabel ?? (place ? 'Lugar' : 'Destino')}
              </Text>
            </View>
            {(!place || onPrevious || onNext) && (
              <View style={styles.actions}>
                {!place && (
                  <Touchable
                    accessibilityRole="button"
                    accessibilityLabel="Última venda"
                    accessibilityState={{ selected: open && panel === 'last' }}
                    onPress={() => toggle('last')}
                    scaleTo={0.97}
                    style={[
                      styles.wide,
                      { backgroundColor: open && panel === 'last' ? soft : tile },
                    ]}
                  >
                    <Icon name="receipt" size={34} color={c.accent} />
                    <Text variant="headline" numberOfLines={1} style={TYPE.wide}>
                      Última venda
                    </Text>
                  </Touchable>
                )}
                {!place &&
                  square(
                    'receipt-outline',
                    'Histórico',
                    () => toggle('hist'),
                    open && panel === 'hist',
                  )}
                {client.phone ? (
                  <Touchable
                    accessibilityRole="button"
                    accessibilityLabel={`Avisar ${client.name} pelo WhatsApp`}
                    onPress={whatsapp}
                    style={[styles.square, { backgroundColor: '#25D366' }]}
                  >
                    <Icon name="logo-whatsapp" size={42} color="#FFFFFF" />
                  </Touchable>
                ) : null}
                {place && <View style={{ flex: 1 }} />}
                {onPrevious ? square('chevron-back', 'Parada anterior', onPrevious) : null}
                {onNext ? square('chevron-forward', 'Próxima parada', onNext) : null}
              </View>
            )}
          </Animated.View>

          {/* O único botão de encerrar: largo no começo, depois um quadrado com "×". */}
          <Animated.View
            style={[styles.stop, { top: btnTop, left: btnLeft, width: btnW, height: ROW }]}
          >
            <Touchable
              accessibilityRole="button"
              accessibilityLabel="Encerrar navegação"
              onPress={onStop}
              scaleTo={0.95}
              style={[styles.stopInner, { backgroundColor: c.danger }]}
            >
              <Animated.View style={[styles.stopRow, { opacity: labelO }, webBlur as object]}>
                <Icon name="stop-circle" size={38} color="#FFFFFF" />
                <Text variant="headline" color="#FFFFFF" numberOfLines={1} style={TYPE.button}>
                  Encerrar navegação
                </Text>
              </Animated.View>
              <Animated.View style={[StyleSheet.absoluteFill, styles.center, { opacity: xO }]}>
                <Icon name="close" size={44} color="#FFFFFF" />
              </Animated.View>
              <Animated.View
                pointerEvents="none"
                style={[StyleSheet.absoluteFill, { opacity: blurO }]}
              >
                <Blur radius={10} tint={c.material.tint} />
              </Animated.View>
            </Touchable>
          </Animated.View>
        </View>

        {/* Parte de baixo: fila da rota, comanda da última venda ou histórico (rola por dentro). */}
        <Animated.View
          pointerEvents={collapsed && open ? 'box-none' : 'none'}
          style={[styles.section, { top: topH, opacity: bigO }]}
          onLayout={(e) => setBigH(e.nativeEvent.layout.height)}
        >
          <View style={{ height: GAP }} />
          {collapsed && level >= 1 && (
            <Swap id={panel} style={{ maxHeight: PANEL_MAX }}>
              {panel === 'list' && hasQueue ? (
                <SheetLock.Provider value={lockScroll}>
                  <ScrollView
                    style={{ maxHeight: PANEL_MAX }}
                    scrollEnabled={!dragging}
                    showsVerticalScrollIndicator={false}
                    nestedScrollEnabled
                  >
                    <View
                      style={{ borderRadius: INNER, overflow: 'hidden', backgroundColor: tile }}
                    >
                      <RouteQueue
                        clients={queue}
                        currentId={client.id}
                        radius={INNER}
                        background={tile}
                        onReorder={onReorder}
                        onPick={(id) => {
                          if (id === client.id) setLevel(1);
                          else onPick?.(id);
                        }}
                      />
                    </View>
                  </ScrollView>
                </SheetLock.Provider>
              ) : panel === 'hist' ? (
                <ScrollView
                  style={{ maxHeight: PANEL_MAX }}
                  showsVerticalScrollIndicator={false}
                  nestedScrollEnabled
                >
                  <ClientHistory
                    client={client}
                    tile={tile}
                    radius={INNER}
                    onClose={() => setLevel(1)}
                  />
                </ScrollView>
              ) : (
                <ScrollView
                  style={{ maxHeight: PANEL_MAX }}
                  showsVerticalScrollIndicator={false}
                  nestedScrollEnabled
                >
                  <LastSale
                    client={client}
                    tile={tile}
                    radius={INNER}
                    onClose={() => setLevel(1)}
                  />
                </ScrollView>
              )}
            </Swap>
          )}
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const TYPE = StyleSheet.create({
  name: { fontSize: 32, lineHeight: 38 },
  sub: { fontSize: 25, lineHeight: 31 },
  link: { fontSize: 28, lineHeight: 34 },
  wide: { fontSize: 27, lineHeight: 33, flexShrink: 1 },
  button: { fontSize: 31, lineHeight: 38 },
});

const styles = StyleSheet.create({
  card: {
    position: 'absolute',
    left: 16,
    right: 16,
    borderRadius: R,
    borderWidth: 1,
    overflow: 'hidden',
  },
  top: { position: 'absolute', top: 0, left: 0, right: 0 },
  row: {
    position: 'absolute',
    top: PAD,
    left: PAD,
    right: PAD,
    height: ROW,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[4],
  },
  placeIcon: {
    width: ROW,
    height: ROW,
    borderRadius: INNER,
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: { position: 'absolute', left: PAD, right: PAD, gap: spacing[3] },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
  },
  link: { flexDirection: 'row', alignItems: 'center', gap: spacing[2], minHeight: 44 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: spacing[3] },
  wide: {
    flex: 1,
    minWidth: 0,
    height: SQ,
    borderRadius: INNER,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[2],
    paddingHorizontal: spacing[3],
  },
  square: {
    width: SQ,
    height: SQ,
    borderRadius: INNER,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stop: { position: 'absolute' },
  stopInner: { flex: 1, borderRadius: INNER, overflow: 'hidden' },
  stopRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[3],
  },
  center: { alignItems: 'center', justifyContent: 'center' },
});
