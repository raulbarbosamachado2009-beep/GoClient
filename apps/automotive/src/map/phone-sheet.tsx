import { useRouter } from 'expo-router';
import { type ComponentRef, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Keyboard,
  PanResponder,
  type PanResponderCallbacks,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { openWhatsApp } from '../integrations/contact';
import { kyteAgent, kyteAgentAvailable, kyteLogged } from '../kyte/agent';
import { customerAddress, findCustomer, useKyteList } from '../kyte/store';
import { TAB_BAR_HEIGHT, useSystemInsets, useTabBarSpace } from '../layout/form-factor';
import { CLIENTS, type MockClient, REGIONS } from '../mocks/data';
import { useFrameScale } from '../preview/automotive-frame';
import { mapTiltPref, usePref } from '../settings/prefs';
import { concentric, spacing, useColors } from '../theme';
import { Marquee } from '../ui/marquee';
import { useSwap } from '../ui/motion';
import { Avatar, Blur, Icon, type IconName, Text, Touchable } from '../ui/primitives';
import { useMapNav } from './map-nav';
import { type PlaceResult, usePlaceSearch } from './place-search';
import { FIXED_LABEL, fromClient, noteRecent, places, slotLabel, usePlaces } from './places';
import { type AssignSlot, isFixedId, type SavedPlace } from './places-model';
import { RoutePlanner } from './route-planner';
import { RouteQueue } from './route-queue';
import { SavedRoutes } from './saved-routes';
import {
  Favorites,
  NewFavorite,
  PlacesBrowser,
  type QuickClient,
  QuickClients,
  RecentPlaces,
} from './search-parts';
import { shareMyLocation } from './share-host';
import { DraggedContext, REORDER_HANDLE, SheetLock, Tap } from './sheet-context';
import { Situation } from './situation';
import { type ExternalStop, isPlace, type SavedRoute, useStops } from './stops';

/**
 * Aba puxável do Mapa no celular (referência: Apple Maps). Três alturas: recolhida (só a
 * busca), média e cheia. Arrasta-se pela alça e pelo cabeçalho; ao soltar, para na altura
 * mais próxima (ou na direção do gesto, se for rápido). Na altura cheia o conteúdo rola.
 */
export type Detent = 0 | 1 | 2;
export type SheetController = { snap: (d: Detent) => void };

const NO_SELECT = (Platform.OS === 'web' ? { userSelect: 'none' } : null) as object;
/** No navegador, põe a aba numa camada própria da GPU (o deslocamento não repinta o mapa). */
const WEB = Platform.OS === 'web';
/** Mola da aba (quase crítica, resposta de ~0,45 s, como a do Apple Maps). */
const SPRING = { stiffness: 190, damping: 26 };
/** Navegador: a lista não "estica" além do fim (a rolagem elástica descolava o conteúdo). */
const OVERSCROLL = { overscrollBehavior: 'contain' } as object;
/** Margem do conteúdo até a borda da tela (fixa: o conteúdo nunca muda de largura). */
const CONTENT_INSET = 20;
/**
 * Bordas concêntricas (raio de dentro = raio de fora − espaçamento). Na altura média — a do
 * cartão do cliente e dos atalhos — a aba fica a 16 da borda da tela e o conteúdo a 44, ou
 * seja, 28 de espaço entre a borda da aba e as peças de dentro.
 */
const SHEET_RADIUS = 64;
const SHEET_PAD = 28;
/** Raio das peças de dentro da aba (cartões, botões, busca): 64 − 28 = 36. */
export const SHEET_INNER = concentric(SHEET_RADIUS, SHEET_PAD);
/** Peças dentro dos cartões, que têm 16 de espaçamento interno. */
const CARD_INNER = concentric(SHEET_INNER, spacing[4]);
const WILL_MOVE = (Platform.OS === 'web' ? { willChange: 'transform' } : null) as object;

export function DragSheet({
  header,
  children,
  initial = 1,
  collapsed = 200,
  controller,
  onDetent,
  fit = false,
  mid = 0.6,
}: {
  header: ReactNode;
  children: ReactNode;
  initial?: Detent;
  /** Altura recolhida (alça + cabeçalho). */
  collapsed?: number;
  /** Permite à tela abrir/fechar a aba (ex.: tocar na busca abre a aba cheia). */
  controller?: { current: SheetController | null };
  /** Avisa quando a aba para numa altura. */
  onDetent?: (d: Detent) => void;
  /**
   * Aba do tamanho do conteúdo (pedido do usuário em 01/12/2026): com pouca informação, a aba
   * para onde o conteúdo acaba em vez de subir até o topo da tela.
   */
  fit?: boolean;
  /** Altura do meio, em fração da tela (Google Maps: cerca de metade). */
  mid?: number;
}) {
  const c = useColors();
  // Altura da tela do Mapa (a aba se adapta a qualquer celular).
  const [screen, setScreen] = useState(0);
  const [width, setWidth] = useState(0);
  const [detent, setDetent] = useState<Detent>(initial);
  // Alturas medidas a partir da borda de baixo da tela (incluindo a distância até a barra
  // de abas enquanto a aba flutua).
  const GAP = useTabBarSpace() + 12;
  // Cheia: para logo abaixo da câmera/entalhe (o fundo continua até a borda).
  const safeTop = useSystemInsets().top;
  // Altura do conteúdo (alça + cabeçalho + lista), medida; 0 enquanto não mediu.
  const [headH, setHeadH] = useState(0);
  const [bodyH, setBodyH] = useState(0);
  // A lista termina com um respiro do tamanho da câmera (`safeTop`): com a aba cheia, o corpo
  // passa esse tanto da borda de baixo; sem ele, o fim da lista ficava atrás do menu.
  const need = fit && headH > 0 && bodyH > 0 ? Math.ceil(headH + bodyH - safeTop) : 0;
  const cap = (v: number) => (need > 0 ? Math.min(v, Math.max(need, collapsed + GAP + 1)) : v);
  const heights = [collapsed + GAP, cap(Math.round(screen * mid)), cap(screen - safeTop)];
  const heightsRef = useRef(heights);
  heightsRef.current = heights;
  const scale = useFrameScale();
  const scaleRef = useRef(scale);
  scaleRef.current = scale;
  const dragged = useRef(false);
  const scrollTop = useRef(0);
  // Item da lista sendo arrastado (lista "Rota"): a aba fica parada e o conteúdo não rola.
  const [locked, setLocked] = useState(false);
  const lockedRef = useRef(false);
  const lock = useRef((on: boolean) => {
    lockedRef.current = on;
    setLocked(on);
  }).current;
  const detentRef = useRef<Detent>(initial);

  // Geometria da aba para uma altura `v`: recolhida = pílula flutuante; média = cartão
  // flutuante; cheia = tela inteira. Só transformações (deslocar e esticar na horizontal),
  // que a placa de vídeo faz sem recalcular nem redesenhar nada.
  const H0 = heights[0] ?? collapsed;
  const H1 = Math.max(heights[1] ?? 0, H0 + 1);
  const H2 = Math.max(heights[2] ?? 0, H1 + 1);
  const geo = useRef({ H0, H1, H2, GAP, screen, width });
  geo.current = { H0, H1, H2, GAP, screen, width };

  // ── Movimento ────────────────────────────────────────────────────────────────────────
  // Android/iOS: Animated com driver nativo. Navegador: o dedo e a mola escrevem as
  // transformações direto nos elementos, sem passar pelo React Native (no Safari, o caminho
  // do Animated custava metade dos quadros).
  const h = useRef(new Animated.Value(collapsed + GAP)).current;
  const clipRef = useRef<ComponentRef<typeof View>>(null);
  const bgRef = useRef<ComponentRef<typeof View>>(null);
  const bodyRef = useRef<ComponentRef<typeof View>>(null);
  const web = useRef({ value: collapsed + GAP, frame: 0 }).current;

  const paint = (v: number) => {
    web.value = v;
    // Como a aba do Google Maps (pedido de 03/12/2026): largura fixa, presa à borda de baixo;
    // só sobe e desce (nada de encolher para os lados nem flutuar).
    const sc = geo.current.screen;
    const sx = 1;
    const gap = 0;
    const top = sc - v;
    const clip = clipRef.current as unknown as HTMLElement | null;
    const bg = bgRef.current as unknown as HTMLElement | null;
    const body = bodyRef.current as unknown as HTMLElement | null;
    if (clip) clip.style.transform = `translate3d(0,${-gap}px,0) scaleX(${sx})`;
    if (bg) bg.style.transform = `translate3d(0,${top}px,0)`;
    if (body) body.style.transform = `translate3d(0,${top}px,0) scaleX(${1 / sx})`;
  };

  /** Valor atual (interrompe a mola em andamento). */
  const stop = (cb: (v: number) => void) => {
    if (WEB) {
      cancelAnimationFrame(web.frame);
      cb(web.value);
    } else h.stopAnimation(cb);
  };
  const setValue = (v: number) => (WEB ? paint(v) : h.setValue(v));

  const snap = (d: Detent, velocity = 0) => {
    // A troca de estado (que redesenha o conteúdo) fica para o fim do movimento: no meio
    // da animação ela custaria quadros.
    detentRef.current = d;
    const to = heightsRef.current[d] ?? collapsed;
    const done = () => {
      setDetent(detentRef.current);
      onDetentRef.current?.(detentRef.current);
    };
    // Mola quase crítica, com a "resposta" (~0,45 s) da aba do Apple Maps: desliza contínua,
    // herda a velocidade do dedo e assenta sem quicar.
    if (WEB) {
      cancelAnimationFrame(web.frame);
      let x = web.value;
      let vel = velocity * 1000; // unidades por segundo
      let last = performance.now();
      const step = (now: number) => {
        let dt = Math.min((now - last) / 1000, 1 / 20);
        last = now;
        while (dt > 0) {
          const h1 = Math.min(dt, 1 / 240);
          vel += (-SPRING.stiffness * (x - to) - SPRING.damping * vel) * h1;
          x += vel * h1;
          dt -= h1;
        }
        if (Math.abs(x - to) < 0.3 && Math.abs(vel) < 2) {
          paint(to);
          done();
          return;
        }
        paint(x);
        web.frame = requestAnimationFrame(step);
      };
      web.frame = requestAnimationFrame(step);
      return;
    }
    Animated.spring(h, {
      toValue: to,
      velocity,
      ...SPRING,
      mass: 1,
      restDisplacementThreshold: 0.5,
      restSpeedThreshold: 0.5,
      useNativeDriver: true,
    }).start(done);
  };
  const snapRef = useRef(snap);
  snapRef.current = snap;
  const onDetentRef = useRef(onDetent);
  onDetentRef.current = onDetent;
  if (controller) controller.current = { snap: (d) => snapRef.current(d) };

  // Ao aparecer (abrir o Mapa, escolher um cliente), a aba sobe da borda de baixo com a mola,
  // em vez de surgir pronta. Depois, só se reposiciona quando a tela muda de tamanho.
  const entered = useRef(false);
  // biome-ignore lint/correctness/useExhaustiveDependencies: reposiciona quando a tela é medida
  useEffect(() => {
    if (screen <= 0 || width <= 0) return;
    if (!entered.current) {
      entered.current = true;
      setValue(0);
      requestAnimationFrame(() => snapRef.current(detentRef.current));
      return;
    }
    setValue(heightsRef.current[detentRef.current] ?? collapsed);
  }, [screen, width]);
  // Conteúdo mudou de tamanho (abriu a Situação, a lista…): a aba aberta acompanha.
  // biome-ignore lint/correctness/useExhaustiveDependencies: só quando a altura muda
  useEffect(() => {
    if (!fit || !entered.current || detentRef.current === 0) return;
    snapRef.current(detentRef.current);
  }, [need]);

  // ── Gesto ────────────────────────────────────────────────────────────────────────────
  const start = useRef(0);
  const follow = (dy: number) => {
    const hs = heightsRef.current;
    const min = hs[0] ?? 0;
    const max = hs[2] ?? 0;
    const next = start.current - dy / scaleRef.current;
    // Passando dos limites, resiste (efeito elástico).
    setValue(next < min ? min - (min - next) / 4 : next > max ? max + (next - max) / 6 : next);
  };
  const finish = (dy: number, vyRaw: number) => {
    const hs = heightsRef.current;
    const shown = start.current - dy / scaleRef.current;
    const vy = vyRaw / scaleRef.current;
    const order = [0, 1, 2] as Detent[];
    let target: Detent;
    if (vy < -0.5) target = order.find((d) => (hs[d] ?? 0) > shown + 10) ?? 2;
    else if (vy > 0.5) target = [...order].reverse().find((d) => (hs[d] ?? 0) < shown - 10) ?? 0;
    else
      target = order.reduce((x, y) =>
        Math.abs((hs[y] ?? 0) - shown) < Math.abs((hs[x] ?? 0) - shown) ? y : x,
      );
    snapRef.current(target, -vy);
    setTimeout(() => {
      dragged.current = false;
    }, 350);
  };
  const grab = () => {
    dragged.current = true;
    stop((v) => {
      start.current = v;
    });
  };
  const vertical = (g: { dx: number; dy: number }) =>
    Math.abs(g.dy) > 8 && Math.abs(g.dy) > Math.abs(g.dx);
  const handlers: PanResponderCallbacks = {
    onStartShouldSetPanResponder: () => false,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: grab,
    onPanResponderMove: (_e, g) => follow(g.dy),
    onPanResponderRelease: (_e, g) => finish(g.dy, g.vy),
    // Se o sistema interromper o gesto, a aba volta para uma altura válida em vez de ficar
    // parada fora do lugar.
    onPanResponderTerminate: (_e, g) => finish(g.dy, g.vy),
  };
  // Alça e cabeçalho: sempre arrastam a aba (mesmo começando em cima da busca).
  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_e, g) => vertical(g),
      onMoveShouldSetPanResponder: (_e, g) => vertical(g),
      ...handlers,
    }),
  ).current;
  // Conteúdo: arrasta a aba enquanto ela não está cheia; cheia, só quando a lista já está no
  // topo e o gesto é para baixo (como no Apple Maps). Senão, a lista rola.
  const contentPan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_e, g) =>
        !lockedRef.current &&
        vertical(g) &&
        (detentRef.current !== 2 || (g.dy > 0 && scrollTop.current <= 0)),
      onMoveShouldSetPanResponder: () => false,
      ...handlers,
    }),
  ).current;

  // Navegador: toque direto nos elementos (sem o sistema de gestos do React Native). O
  // `preventDefault` no arrasto também impede a rolagem elástica do Safari, que descolava a
  // lista do cabeçalho.
  const headerRef = useRef<ComponentRef<typeof View>>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: liga uma vez por elemento
  useEffect(() => {
    if (!WEB) return;
    const body = bodyRef.current as unknown as HTMLElement | null;
    if (!body) return;
    const head = headerRef.current as unknown as HTMLElement | null;
    let y0 = 0;
    let x0 = 0;
    let mode: 'idle' | 'maybe' | 'drag' | 'native' = 'idle';
    let inHeader = false;
    let samples: { y: number; t: number }[] = [];
    const begin = (x: number, y: number, target: EventTarget | null) => {
      x0 = x;
      y0 = y;
      mode = 'maybe';
      inHeader = !!head && target instanceof Node && head.contains(target);
      // Alça de arrastar um item da lista: o gesto é do item, não da aba.
      if (target instanceof Element && target.closest(`[${REORDER_HANDLE}]`)) mode = 'native';
      samples = [{ y, t: performance.now() }];
    };
    const move = (x: number, y: number, prevent: () => void) => {
      if (mode === 'idle' || mode === 'native') return;
      if (lockedRef.current) {
        mode = 'native';
        return;
      }
      const dx = x - x0;
      const dy = y - y0;
      if (mode === 'maybe') {
        if (!vertical({ dx, dy })) {
          if (Math.abs(dx) > 8) mode = 'native';
          return;
        }
        const canDrag = inHeader || detentRef.current !== 2 || (dy > 0 && scrollTop.current <= 0);
        if (!canDrag) {
          mode = 'native';
          return;
        }
        mode = 'drag';
        grab();
        y0 = y; // começa sem salto
      }
      prevent();
      const t = performance.now();
      samples.push({ y, t });
      while (samples.length > 2 && t - (samples[0]?.t ?? t) > 100) samples.shift();
      follow(y - y0);
    };
    const end = (y: number) => {
      if (mode === 'drag') {
        const first = samples[0];
        const t = performance.now();
        const vy = first && t - first.t > 0 ? (y - first.y) / (t - first.t) : 0;
        finish(y - y0, vy);
      }
      mode = 'idle';
    };
    const lastY = { v: 0 };
    const ts = (e: TouchEvent) => {
      const p = e.touches[0];
      if (p && e.touches.length === 1) begin(p.clientX, p.clientY, e.target);
    };
    const tm = (e: TouchEvent) => {
      const p = e.touches[0];
      if (!p) return;
      lastY.v = p.clientY;
      move(p.clientX, p.clientY, () => e.preventDefault());
    };
    const te = () => end(lastY.v);
    const md = (e: MouseEvent) => {
      if (e.button !== 0) return;
      begin(e.clientX, e.clientY, e.target);
      const mm = (ev: MouseEvent) => {
        lastY.v = ev.clientY;
        move(ev.clientX, ev.clientY, () => ev.preventDefault());
      };
      const mu = () => {
        window.removeEventListener('mousemove', mm);
        window.removeEventListener('mouseup', mu);
        end(lastY.v);
      };
      lastY.v = e.clientY;
      window.addEventListener('mousemove', mm);
      window.addEventListener('mouseup', mu);
    };
    body.addEventListener('touchstart', ts, { passive: true });
    body.addEventListener('touchmove', tm, { passive: false });
    body.addEventListener('touchend', te);
    body.addEventListener('touchcancel', te);
    body.addEventListener('mousedown', md);
    return () => {
      body.removeEventListener('touchstart', ts);
      body.removeEventListener('touchmove', tm);
      body.removeEventListener('touchend', te);
      body.removeEventListener('touchcancel', te);
      body.removeEventListener('mousedown', md);
    };
  }, [screen > 0 && width > 0]);

  const anim = useMemo(() => {
    if (WEB) return null;
    const range = [H0, H1, H2];
    // Largura fixa e presa à borda de baixo (ver `paint`).
    const s = h.interpolate({ inputRange: range, outputRange: [1, 1, 1] });
    const gap = h.interpolate({ inputRange: range, outputRange: [0, 0, 0] });
    // Topo da aba (a partir do topo do recorte, que já subiu `gap`).
    const top = Animated.add(Animated.subtract(screen, h), gap);
    return {
      clip: { transform: [{ translateY: Animated.multiply(gap, -1) }, { scaleX: s }] },
      bg: { transform: [{ translateY: top }] },
      body: { transform: [{ translateY: top }, { scaleX: Animated.divide(1, s) }] },
    };
  }, [h, H0, H1, H2, screen]);

  return (
    <DraggedContext.Provider value={dragged}>
      <SheetLock.Provider value={lock}>
        <View
          pointerEvents="box-none"
          style={styles.area}
          onLayout={(e) => {
            setScreen(Math.round(e.nativeEvent.layout.height));
            setWidth(Math.round(e.nativeEvent.layout.width));
          }}
        >
          {screen > 0 && width > 0 && (
            <Animated.View
              ref={clipRef}
              pointerEvents="box-none"
              style={[styles.clip, { height: screen }, anim?.clip, WILL_MOVE, NO_SELECT]}
            >
              <Animated.View
                ref={bgRef}
                pointerEvents="none"
                style={[
                  styles.sheetBg,
                  { height: screen, borderColor: c.material.border },
                  anim?.bg,
                  WILL_MOVE,
                ]}
              >
                {/* Fundo de vidro: desfoca o mapa atrás da aba (no Android sem desfoque ao
                    vivo, vira a cor quase opaca do material). */}
                <Blur radius={40} tint={c.material.tint} />
                <View style={[StyleSheet.absoluteFill, { backgroundColor: c.material.fallback }]} />
              </Animated.View>
              <Animated.View
                ref={bodyRef}
                style={[
                  styles.body,
                  {
                    left: CONTENT_INSET,
                    width: width - CONTENT_INSET * 2,
                    height: screen,
                  },
                  anim?.body,
                  WILL_MOVE,
                ]}
              >
                {/* Cabeçalho fixo: a busca nunca rola junto com a lista. */}
                <View
                  ref={headerRef}
                  {...(WEB ? null : pan.panHandlers)}
                  onLayout={fit ? (e) => setHeadH(e.nativeEvent.layout.height) : undefined}
                >
                  <Touchable
                    accessibilityRole="button"
                    accessibilityLabel={detent === 2 ? 'Recolher aba' : 'Expandir aba'}
                    onPress={() =>
                      snap(detentRef.current === 2 ? 0 : ((detentRef.current + 1) as Detent))
                    }
                    style={styles.grabArea}
                  >
                    <View style={[styles.grabber, { backgroundColor: c.textTertiary }]} />
                  </Touchable>
                  <View style={styles.header}>{header}</View>
                </View>
                <ScrollView
                  showsHorizontalScrollIndicator={false}
                  style={[{ flex: 1 }, WEB && OVERSCROLL]}
                  scrollEnabled={detent === 2 && !locked}
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={[
                    styles.content,
                    { paddingBottom: TAB_BAR_HEIGHT + 48 + safeTop },
                  ]}
                  scrollEventThrottle={16}
                  onContentSizeChange={fit ? (_w, hh) => setBodyH(hh) : undefined}
                  onScroll={(e) => {
                    scrollTop.current = e.nativeEvent.contentOffset.y;
                  }}
                  {...(WEB ? null : contentPan.panHandlers)}
                >
                  {children}
                </ScrollView>
              </Animated.View>
            </Animated.View>
          )}
        </View>
      </SheetLock.Provider>
    </DraggedContext.Provider>
  );
}

// ─── Conteúdo: explorar (nenhum destino escolhido) ──────────────────────────────────────

const RECENT = ['c1', 'c6', 'c3'];

export function ExploreSheet() {
  const c = useColors();
  const router = useRouter();
  const mapNav = useMapNav();
  // Recentes de exemplo só no Preview (no APK, CLIENTS fica vazio e a seção some).
  const recent = RECENT.flatMap((id) => CLIENTS.filter((x) => x.id === id));
  const goTo = (id: string) => {
    const x = CLIENTS.find((k) => k.id === id);
    if (x) noteRecent(fromClient(x));
    mapNav({ rota: 'cliente', id });
  };
  // Casa/Trabalho sendo definido: a busca escolhe o endereço em vez de traçar a rota.
  const [rowW, setRowW] = useState(0);
  const [assign, setAssign] = useState<AssignSlot | null>(null);
  // Cartões Clientes | Rotas | Lugares: os dois primeiros ocupam a largura, o terceiro espia à direita.
  const cardW = rowW ? Math.round((rowW - spacing[3]) / 2 - 14) : 150;
  // "+ Criar": lugar já escolhido na busca, esperando o nome (pedido de 08/12/2026).
  const [draft, setDraft] = useState<{ address: string; phone?: string; ref?: string } | null>(
    null,
  );
  const fixedNow = usePlaces();
  // Busca como no Apple Maps: tocar no campo abre a aba inteira, mostra o teclado,
  // atalhos de filtro e sugestões — sem sair do Mapa.
  const sheet = useRef<SheetController | null>(null);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  // Busca livre ou lista de clientes (atalho "Clientes"), as duas dentro da própria aba.
  const [mode, setMode] = useState<'search' | 'clients' | 'places' | null>(null);
  const searching = mode !== null;
  const setSearching = (on: boolean) => setMode(on ? 'search' : null);
  const [query, setQuery] = useState('');
  const [region, setRegion] = useState<string | null>(null);
  const stops = useStops();
  // Clientes do Kyte (app instalado e logado) na lista "Clientes" e também na busca digitada.
  const kyte = useKyteNames(
    query,
    mode === 'clients' || (mode === 'search' && query.trim() !== ''),
  );
  // Lugares (ruas, bairros, lojas...) para a seção "Lugares" da busca (01/12/2026).
  const placeSearch = usePlaceSearch(mode === 'search' ? query : '');
  const [notice, setNotice] = useState<string | null>(null);
  // Montar a rota do dia dentro da própria aba (sem página separada).
  const [planning, setPlanning] = useState(false);
  // "Rotas": montar uma nova ou começar uma já montada.
  const [hub, setHub] = useState(false);
  const [hubPicked, setHubPicked] = useState(false);
  const [hubPick, setHubPick] = useState<string | undefined>();
  // Trocar de conteúdo (atalhos → rota do dia / clientes) tem transição: o atual sai
  // deslizando e o novo entra pelo outro lado.
  const swap = useSwap();
  const openPlanner = () => {
    sheet.current?.snap(2);
    swap.run(1, () => {
      setMode(null);
      setHub(false);
      setPlanning(true);
    });
  };
  const openHub = () => {
    sheet.current?.snap(2);
    swap.run(1, () => {
      setMode(null);
      setPlanning(false);
      setHub(true);
    });
  };
  const closeHub = () => {
    setHubPick(undefined);
    swap.run(-1, () => setHub(false));
    sheet.current?.snap(1);
  };
  const openClients = () => {
    sheet.current?.snap(2);
    swap.run(1, () => {
      setPlanning(false);
      setMode('clients');
      setNotice(null);
    });
  };
  // "Lugares": favoritos, recentes e o que há perto (pedido de 13/12/2026).
  const openPlaces = () => {
    sheet.current?.snap(2);
    swap.run(1, () => {
      setPlanning(false);
      setMode('places');
      setNotice(null);
    });
  };
  // Cliente do Kyte: a janela invisível abre a ficha, lê o endereço e traça a rota.
  const resolveKyte = (name: string, then: (s: ExternalStop) => void) => {
    const known = findCustomer(name);
    if (known) {
      const address = customerAddress(known);
      if (!address) return setNotice(`${name} não tem endereço cadastrado no Kyte.`);
      Keyboard.dismiss();
      then({ name: known.name, address, phone: known.phone });
      return;
    }
    setNotice(`Buscando o endereço de ${name}…`);
    kyteAgent
      .openClient(name)
      .then(({ client }) => {
        if (!client?.address) {
          setNotice(`${name} não tem endereço cadastrado no Kyte.`);
          return;
        }
        setNotice(null);
        Keyboard.dismiss();
        then({ name: client.name || name, address: client.address, phone: client.phone });
      })
      .catch((e: Error) => setNotice(e.message));
  };
  // Endereço escolhido para Casa/Trabalho: grava e volta para o início da busca.
  const saveFixed = (slot: AssignSlot, p: { address: string; phone?: string; ref?: string }) => {
    if (slot === 'new') {
      // Falta só o nome: a aba mostra o formulário de "Novo favorito".
      Keyboard.dismiss();
      setDraft(p);
      return;
    }
    places.setFixed(slot, p);
    endSearch();
  };
  const pickKyte = (name: string) =>
    resolveKyte(name, (s) => (assign ? saveFixed(assign, s) : stops.goNow(s)));
  const pickQuick = (x: QuickClient) => {
    if ('kyte' in x.pick) return pickKyte(x.pick.kyte);
    const mock = CLIENTS.find((k) => k.id === (x.pick as { mock: string }).mock);
    if (!mock) return;
    if (assign) return saveFixed(assign, { address: fromClient(mock).address, ref: mock.id });
    goTo(mock.id);
  };
  const goSaved = (p: SavedPlace) => {
    if (assign) return saveFixed(assign, { address: p.address, phone: p.phone, ref: p.ref });
    Keyboard.dismiss();
    if (p.ref && CLIENTS.some((k) => k.id === p.ref)) {
      noteRecent(p);
      mapNav({ rota: 'cliente', id: p.ref });
    } else if (p.kind === 'client')
      stops.goNow({ name: p.title, address: p.address, phone: p.phone });
    else stops.goPlace({ name: p.title, address: p.address }, { remember: !isFixedId(p.id) });
  };
  const startAssign = (slot: AssignSlot) => {
    setAssign(slot);
    setNotice(null);
    sheet.current?.snap(2);
    swap.run(1, () => {
      setPlanning(false);
      setHub(false);
      setMode('search');
    });
    requestAnimationFrame(() => input.current?.focus());
  };
  // Altura atual da aba (0 = minimizada). Com a aba minimizada, tocar na busca só abre a
  // aba até a metade (pedido de 26/11/2026: o toque era para abrir a aba, não o teclado);
  // com a aba aberta, o toque abre a busca.
  const detentNow = useRef<Detent>(0);
  const startSearch = () => {
    if (!searching && detentNow.current === 0) {
      detentNow.current = 1;
      sheet.current?.snap(1);
      return;
    }
    if (!searching) swap.run(1, () => setSearching(true));
    sheet.current?.snap(2);
    requestAnimationFrame(() => input.current?.focus());
  };
  const endSearch = () => {
    setAssign(null);
    swap.run(-1, () => {
      setSearching(false);
      setQuery('');
      setRegion(null);
    });
    Keyboard.dismiss();
    input.current?.blur();
    sheet.current?.snap(0);
  };
  const q = normalize(query.trim());
  const matchingRoutes = q ? stops.saved.filter((r) => normalize(r.name).includes(q)) : [];
  // Rota achada na busca: abre "Começar rota?" dela.
  const openRoute = (id: string) => {
    Keyboard.dismiss();
    setHubPick(id);
    openHub();
  };
  const results = CLIENTS.filter(
    (x) =>
      (!region || x.region === region) &&
      (!q || normalize(`${x.tradeName} ${x.name} ${x.address} ${x.district}`).includes(q)),
  );

  return (
    <DragSheet
      initial={0}
      collapsed={146}
      controller={sheet}
      onDetent={(d) => {
        detentNow.current = d;
        // Arrastou a aba para baixo durante a busca: encerra a busca.
        if (d === 0 && searching) {
          setAssign(null);
          setSearching(false);
          setQuery('');
          setRegion(null);
          Keyboard.dismiss();
        }
      }}
      header={
        <View style={styles.searchRow}>
          {searching ? (
            <View style={[styles.search, { backgroundColor: c.fill }]}>
              <Icon name="search" size={36} color={c.textSecondary} />
              <TextInput
                ref={input}
                value={query}
                onChangeText={(t) => {
                  setQuery(t);
                  // Digitou na tela "Lugares": vira a busca normal.
                  if (mode === 'places' && t.trim() !== '') setMode('search');
                }}
                placeholder={
                  assign
                    ? assign === 'new'
                      ? 'Endereço do favorito'
                      : `Endereço de ${FIXED_LABEL[assign]}`
                    : 'Buscar cliente ou endereço'
                }
                placeholderTextColor={c.textSecondary}
                returnKeyType="search"
                autoCorrect={false}
                selectionColor={c.accent}
                accessibilityLabel="Buscar cliente ou endereço"
                style={[TYPE.body, styles.input, { color: c.text }]}
              />
              {query !== '' ? (
                <Tap
                  accessibilityRole="button"
                  accessibilityLabel="Limpar busca"
                  onPress={() => setQuery('')}
                >
                  <Icon name="close-circle" size={36} color={c.textTertiary} />
                </Tap>
              ) : (
                <Icon name="mic" size={36} color={c.textSecondary} />
              )}
            </View>
          ) : (
            <Tap
              accessibilityRole="search"
              accessibilityLabel="Buscar cliente ou endereço"
              onPress={startSearch}
              style={[styles.search, { backgroundColor: c.fill }]}
            >
              <Icon name="search" size={36} color={c.textSecondary} />
              <Text
                variant="body"
                tone="secondary"
                style={[TYPE.body, { flex: 1 }]}
                numberOfLines={1}
              >
                Buscar cliente ou endereço
              </Text>
              <Icon name="mic" size={36} color={c.textSecondary} />
            </Tap>
          )}
          {searching ? (
            <Tap
              accessibilityRole="button"
              accessibilityLabel="Cancelar busca"
              onPress={endSearch}
              style={[styles.cancel, { backgroundColor: c.fill }]}
            >
              <Icon name="close" size={36} color={c.text} />
            </Tap>
          ) : (
            <TiltButton />
          )}
        </View>
      }
    >
      <Animated.View style={swap.style}>
        {draft ? (
          <NewFavorite
            address={draft.address}
            onCancel={() => {
              setDraft(null);
              endSearch();
            }}
            onSave={(name) => {
              places.addFavorite({ title: name, ...draft });
              setDraft(null);
              endSearch();
            }}
          />
        ) : planning ? (
          <RoutePlanner
            embedded
            onClose={() => {
              swap.run(-1, () => setPlanning(false));
              sheet.current?.snap(1);
            }}
          />
        ) : hub ? (
          <View style={{ gap: spacing[5] }}>
            {/* Em "Começar rota?" o cabeçalho "Rotas" sai: a tela tem o próprio topo. */}
            {!hubPicked && (
              <View style={styles.hubHead}>
                <Text variant="title2" style={TYPE.section}>
                  Rotas
                </Text>
                <Tap
                  accessibilityRole="button"
                  accessibilityLabel="Fechar"
                  onPress={closeHub}
                  style={[styles.close, { backgroundColor: c.fill }]}
                >
                  <Icon name="close" size={30} color={c.textSecondary} />
                </Tap>
              </View>
            )}
            <SavedRoutes
              initialPick={hubPick}
              onPickChange={setHubPicked}
              onBuild={openPlanner}
              outerRadius={SHEET_RADIUS}
              outerPadding={SHEET_PAD}
            />
          </View>
        ) : mode === 'clients' ? (
          <QuickClients
            query={query}
            notice={notice}
            onPick={pickQuick}
            groupStyle={[styles.card, { backgroundColor: c.fill }]}
          />
        ) : mode === 'places' ? (
          <PlacesBrowser
            onGo={goSaved}
            onPickPlace={(p) => {
              Keyboard.dismiss();
              stops.goPlace({ name: p.title, address: p.label });
            }}
            groupStyle={[styles.card, { backgroundColor: c.fill }]}
          />
        ) : searching ? (
          <View style={{ gap: spacing[5] }}>
            {assign && (
              <View style={styles.assignHead}>
                <Text variant="headline" tone="secondary" style={[TYPE.rowSub, { flex: 1 }]}>
                  Escolha um cliente ou lugar para {slotLabel(assign)}.
                </Text>
                {assign !== 'new' && fixedNow[assign] && (
                  <Tap
                    accessibilityRole="button"
                    onPress={() => {
                      places.setFixed(assign, null);
                      endSearch();
                    }}
                  >
                    <Text variant="headline" color={c.danger} style={TYPE.rowSub}>
                      Remover
                    </Text>
                  </Tap>
                )}
              </View>
            )}
            <SearchBody
              kyteNames={kyte.names}
              places={placeSearch.places}
              placesLoading={placeSearch.loading}
              onPickPlace={(p) => {
                Keyboard.dismiss();
                if (assign) saveFixed(assign, { address: p.label });
                else stops.goPlace({ name: p.title, address: p.label });
              }}
              kyteLoading={kyte.loading}
              notice={notice}
              onPickKyte={pickKyte}
              onMore={() => router.replace({ pathname: '/kyte', params: { secao: 'clientes' } })}
              query={query}
              region={region}
              onRegion={(r) => setRegion(region === r ? null : r)}
              results={results}
              recent={recent}
              onPick={(id) => {
                Keyboard.dismiss();
                const x = CLIENTS.find((k) => k.id === id);
                if (assign && x) saveFixed(assign, { address: fromClient(x).address, ref: x.id });
                else goTo(id);
              }}
              routes={matchingRoutes}
              onPickRoute={openRoute}
              idle={
                <RecentPlaces
                  onGo={goSaved}
                  groupStyle={[styles.card, { backgroundColor: c.fill }]}
                />
              }
            />
          </View>
        ) : (
          <>
            {/* Redesenho de 02/12/2026 (mesmo padrão da multimídia): "Para onde vamos?" com
                os dois cartões grandes (Clientes e Rotas), depois Casa/Trabalho e os recentes.
                A lista de clientes com as tags de região abre pelo cartão Clientes. */}
            <View
              onLayout={(e) => setRowW(e.nativeEvent.layout.width)}
              style={{ alignSelf: 'stretch' }}
            />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.destScroll}
              contentContainerStyle={styles.destRow}
            >
              <DestCard
                width={cardW}
                icon="person"
                color={c.accent}
                title="Clientes"
                sub="Ir até um cliente"
                onPress={openClients}
              />
              <DestCard
                width={cardW}
                icon="map"
                color={c.success}
                title="Rotas"
                sub={
                  stops.saved.length
                    ? `${stops.saved.length} ${stops.saved.length === 1 ? 'rota montada' : 'rotas montadas'}`
                    : 'Montar a rota do dia'
                }
                onPress={openHub}
              />
              <DestCard
                width={cardW}
                icon="location"
                color="#FF375F"
                title="Lugares"
                sub="Recentes e próximos"
                onPress={openPlaces}
              />
            </ScrollView>
            <Favorites
              title="Favoritos"
              showRoute={false}
              routeSub={stops.saved[0] ? 'Começar' : 'Montar'}
              onRoute={openHub}
              onGo={goSaved}
              onAssign={startAssign}
              onCreate={() => startAssign('new')}
            />
            <View style={{ height: spacing[4] }} />
            <RecentPlaces onGo={goSaved} groupStyle={[styles.card, { backgroundColor: c.fill }]} />
            <WideAction
              icon="share-outline"
              label="Compartilhar localização"
              onPress={() => void shareMyLocation()}
            />
          </>
        )}
      </Animated.View>
    </DragSheet>
  );
}

/** Sem acentos e minúsculo, para a busca achar "Atelie" em "Ateliê". */
function normalize(t: string) {
  return t
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

const FILTERS = REGIONS.filter((r) => r !== 'Todas');

/**
 * Clientes do Kyte para a lista da aba (app instalado, Kyte logado): a janela invisível
 * busca na tela de Clientes do Kyte. Fora disso, `names` é nulo e a aba usa os de exemplo.
 */
export function useKyteNames(query: string, active: boolean) {
  // Lista de clientes já lida do Kyte (kyte/store.ts): busca na hora, sem abrir telas.
  const all = useKyteList('customer', active && kyteAgentAvailable() && kyteLogged());
  const [names, setNames] = useState<string[] | null>(null);
  const [loading, setLoading] = useState(false);
  const list = all.list;
  useEffect(() => {
    if (!active || !kyteAgentAvailable() || !kyteLogged()) {
      setNames(null);
      return;
    }
    if (list) {
      const q = query.trim().toLowerCase();
      setNames(
        list
          .map((c) => c.name)
          .filter((n) => !q || n.toLowerCase().includes(q))
          .slice(0, 60),
      );
      setLoading(false);
      return;
    }
    // Ainda sem a lista: procura direto na tela de clientes do Kyte.
    let alive = true;
    setLoading(true);
    const t = setTimeout(() => {
      kyteAgent
        .listClients(query.trim())
        .then((r) => alive && setNames(r.names))
        .catch(() => alive && setNames(null))
        .finally(() => alive && setLoading(false));
    }, 450);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [query, active, list]);
  return { names, loading };
}

function SearchBody({
  clientsMode = false,
  kyteNames,
  places,
  placesLoading,
  onPickPlace,
  kyteLoading,
  notice,
  onPickKyte,
  onMore,
  query,
  region,
  onRegion,
  results,
  recent,
  onPick,
  idle,
  routes,
  onPickRoute,
}: {
  clientsMode?: boolean;
  /** Rotas montadas que combinam com o texto digitado. */
  routes: SavedRoute[];
  onPickRoute: (id: string) => void;
  /** Nomes vindos do Kyte (app instalado e logado); `null` = clientes de exemplo. */
  kyteNames: string[] | null;
  kyteLoading: boolean;
  /** Lugares achados para o texto digitado (seção "Lugares"). */
  places: PlaceResult[];
  placesLoading: boolean;
  onPickPlace: (p: PlaceResult) => void;
  notice: string | null;
  onPickKyte: (name: string) => void;
  onMore: () => void;
  query: string;
  region: string | null;
  onRegion: (r: string) => void;
  results: MockClient[];
  recent: MockClient[];
  onPick: (id: string) => void;
  /** Sem nada digitado nem região: os recentes (com "…"). */
  idle?: ReactNode;
}) {
  const c = useColors();
  const typed = query.trim() !== '';
  const filtering = clientsMode || typed || region !== null;
  const list = filtering ? results : recent;
  return (
    <>
      <ScrollView
        showsVerticalScrollIndicator={false}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.chips}
        style={styles.chipStrip}
      >
        {FILTERS.map((r) => (
          <Chip
            key={r}
            icon="location"
            label={r}
            active={region === r}
            onPress={() => onRegion(r)}
          />
        ))}
      </ScrollView>

      {/* Lugares (ruas, bairros, lojas...): tocar traça a rota até lá (01/12/2026). */}
      {typed && !clientsMode && (
        <>
          <View style={styles.sectionRow}>
            <Section title="Lugares" />
          </View>
          <View style={[styles.card, { backgroundColor: c.fill }]}>
            {places.length === 0 ? (
              <View style={styles.empty}>
                <Text variant="callout" tone="secondary" style={TYPE.rowSub}>
                  {placesLoading || query.trim().length < 3
                    ? 'Procurando lugares…'
                    : 'Nenhum lugar encontrado.'}
                </Text>
              </View>
            ) : (
              places.map((p, i) => (
                <View key={p.label}>
                  {i > 0 && <View style={[styles.sep, { backgroundColor: c.separator }]} />}
                  <Tap
                    accessibilityRole="button"
                    accessibilityLabel={`Ir até ${p.title}`}
                    onPress={() => onPickPlace(p)}
                    scaleTo={0.98}
                    style={styles.recent}
                  >
                    <View style={[styles.pin, { backgroundColor: '#FF375F' }]}>
                      <Icon name="location-sharp" size={32} color="#FFFFFF" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text variant="headline" style={TYPE.rowTitle} numberOfLines={1}>
                        {p.title}
                      </Text>
                      <Text
                        variant="callout"
                        tone="secondary"
                        style={TYPE.rowSub}
                        numberOfLines={1}
                      >
                        {[p.distance, p.sub].filter(Boolean).join(' · ')}
                      </Text>
                    </View>
                    <View style={ARROW}>
                      <Icon name="arrow-up-outline" size={32} color={c.textTertiary} />
                    </View>
                  </Tap>
                </View>
              ))
            )}
          </View>
        </>
      )}

      {!filtering && idle ? (
        idle
      ) : (
        <>
          <View style={styles.sectionRow}>
            <Section title={filtering ? 'Clientes' : 'Sugestões'} />
            {clientsMode && (
              <Tap accessibilityRole="link" onPress={onMore} style={styles.more}>
                <Text variant="headline" tone="accent" style={TYPE.rowSub}>
                  Ver mais
                </Text>
                <Icon name="chevron-forward" size={28} color={c.accent} />
              </Tap>
            )}
          </View>
          {notice && (
            <Text variant="callout" tone="secondary" style={TYPE.rowSub}>
              {notice}
            </Text>
          )}
          {kyteNames ? (
            <View style={[styles.card, { backgroundColor: c.fill }]}>
              {kyteNames.length === 0 ? (
                <View style={styles.empty}>
                  <Text variant="callout" tone="secondary" style={TYPE.rowSub}>
                    {kyteLoading ? 'Carregando os clientes do Kyte…' : 'Nenhum cliente encontrado.'}
                  </Text>
                </View>
              ) : (
                kyteNames.map((name, i) => (
                  <View key={name}>
                    {i > 0 && <View style={[styles.sep, { backgroundColor: c.separator }]} />}
                    <Tap
                      accessibilityRole="button"
                      onPress={() => onPickKyte(name)}
                      scaleTo={0.98}
                      style={styles.recent}
                    >
                      <View style={[styles.pin, { backgroundColor: '#0A84FF' }]}>
                        <Icon name="storefront" size={32} color="#FFFFFF" />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text variant="headline" style={TYPE.rowTitle} numberOfLines={1}>
                          {name}
                        </Text>
                        <Text variant="callout" tone="secondary" style={TYPE.rowSub}>
                          Cliente do Kyte · toque para traçar a rota
                        </Text>
                      </View>
                      <View style={ARROW}>
                        <Icon name="arrow-up-outline" size={32} color={c.textTertiary} />
                      </View>
                    </Tap>
                  </View>
                ))
              )}
            </View>
          ) : list.length === 0 ? (
            <View style={[styles.card, styles.empty, { backgroundColor: c.fill }]}>
              <Text variant="headline" style={TYPE.rowTitle}>
                Nenhum cliente encontrado
              </Text>
              {!typed && (
                <Text
                  variant="callout"
                  tone="secondary"
                  style={[TYPE.rowSub, { textAlign: 'center' }]}
                >
                  Confira o nome ou tente outra região.
                </Text>
              )}
            </View>
          ) : (
            <View style={[styles.card, { backgroundColor: c.fill }]}>
              {list.map((x, i) => (
                <View key={x.id}>
                  {i > 0 && <View style={[styles.sep, { backgroundColor: c.separator }]} />}
                  <Tap
                    accessibilityRole="button"
                    onPress={() => onPick(x.id)}
                    scaleTo={0.98}
                    style={styles.recent}
                  >
                    <View
                      style={[
                        styles.pin,
                        { backgroundColor: filtering ? '#0A84FF' : c.fillStrong },
                      ]}
                    >
                      <Icon
                        name={filtering ? 'storefront' : 'time'}
                        size={32}
                        color={filtering ? '#FFFFFF' : c.textSecondary}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text variant="headline" style={TYPE.rowTitle} numberOfLines={1}>
                        {x.tradeName}
                      </Text>
                      <Text
                        variant="callout"
                        tone="secondary"
                        style={TYPE.rowSub}
                        numberOfLines={1}
                      >
                        {x.address} · {x.district.split(' · ')[0]}
                      </Text>
                    </View>
                    <View style={ARROW}>
                      <Icon name="arrow-up-outline" size={32} color={c.textTertiary} />
                    </View>
                  </Tap>
                </View>
              ))}
            </View>
          )}
        </>
      )}

      {/* Rotas montadas que combinam com o texto (13/12/2026): Lugares, Clientes e Rotas. */}
      {typed && !clientsMode && (
        <>
          <View style={styles.sectionRow}>
            <Section title="Rotas" />
          </View>
          <View style={[styles.card, { backgroundColor: c.fill }]}>
            {routes.length === 0 ? (
              <View style={styles.empty}>
                <Text variant="callout" tone="secondary" style={TYPE.rowSub}>
                  Nenhuma rota encontrada.
                </Text>
              </View>
            ) : (
              routes.map((r, i) => (
                <View key={r.id}>
                  {i > 0 && <View style={[styles.sep, { backgroundColor: c.separator }]} />}
                  <Tap
                    accessibilityRole="button"
                    accessibilityLabel={`Abrir a rota ${r.name}`}
                    onPress={() => onPickRoute(r.id)}
                    scaleTo={0.98}
                    style={styles.recent}
                  >
                    <View style={[styles.pin, { backgroundColor: c.success }]}>
                      <Icon name="map" size={32} color="#FFFFFF" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text variant="headline" style={TYPE.rowTitle} numberOfLines={1}>
                        {r.name}
                      </Text>
                      <Text
                        variant="callout"
                        tone="secondary"
                        style={TYPE.rowSub}
                        numberOfLines={1}
                      >
                        {r.ids.length + r.stops.length}{' '}
                        {r.ids.length + r.stops.length === 1 ? 'parada' : 'paradas'} · {r.when}
                      </Text>
                    </View>
                    <View style={ARROW}>
                      <Icon name="chevron-forward" size={32} color={c.textTertiary} />
                    </View>
                  </Tap>
                </View>
              ))
            )}
          </View>
        </>
      )}
    </>
  );
}

function Chip({
  icon,
  label,
  active,
  onPress,
}: {
  icon: IconName;
  label: string;
  active?: boolean;
  onPress: () => void;
}) {
  const c = useColors();
  return (
    <Tap
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      onPress={onPress}
      scaleTo={0.95}
      style={[styles.chip, { backgroundColor: active ? c.accent : c.fill }]}
    >
      <Icon name={icon} size={28} color={active ? '#FFFFFF' : c.accent} />
      <Text variant="headline" style={TYPE.chip} color={active ? '#FFFFFF' : c.text}>
        {label}
      </Text>
    </Tap>
  );
}

const ARROW = { transform: [{ rotate: '-45deg' }] };

// ─── Conteúdo: destino escolhido (cliente ou rota do dia) ───────────────────────────────

export interface TripInfo {
  arrival: string;
  duration: { value: string; unit: string };
  km: string;
}

export function RouteSheet({
  client,
  stopLabel,
  queue,
  onReorder,
  onPick,
  onNext,
  onPrevious,
  onNavigate,
  onEnd,
  navigating = false,
  onStopNavigation,
}: {
  client: MockClient;
  stopLabel?: string;
  /** Navegando: o botão vira "Encerrar navegação" e as setas somem. */
  navigating?: boolean;
  onStopNavigation?: () => void;
  /** Chegada/tempo/km: no celular aparecem no cartão da manobra, no topo. */
  trip?: TripInfo;
  /** Clientes escolhidos para visitar, na ordem da visita (lista "Rota"). */
  queue: MockClient[];
  onReorder: (ids: string[]) => void;
  /** Tocar num cliente da lista "Rota": vai até aquela parada. */
  onPick: (id: string) => void;
  onNext?: () => void;
  onPrevious?: () => void;
  onNavigate: () => void;
  onEnd: () => void;
}) {
  const c = useColors();
  const active = client.status === 'Ativo';
  // "Rota" troca o conteúdo do cartão (pedido e detalhes) pela lista das paradas.
  const sheet = useRef<SheetController | null>(null);
  const swap = useSwap();
  const [view, setView] = useState<'client' | 'route' | 'sit'>('client');
  const place = isPlace(client.id);
  // Cada opção troca o conteúdo da aba; tocar de novo volta para o cliente.
  const show = (which: 'route' | 'sit') => {
    const next = view === which ? 'client' : which;
    swap.run(next === 'client' ? -1 : 1, () => setView(next));
    if (next !== 'client') sheet.current?.snap(2);
  };
  return (
    <DragSheet
      key={client.id}
      // Abre recolhida (nome + Navegar): o mapa fica livre; puxar mostra o resto.
      initial={0}
      collapsed={240}
      fit
      controller={sheet}
      header={
        <View style={{ gap: spacing[5] }}>
          <View style={styles.titleRow}>
            {place ? (
              <View style={[styles.placeIcon, { backgroundColor: '#FF375F' }]}>
                <Icon name="location-sharp" size={44} color="#FFFFFF" />
              </View>
            ) : (
              <Avatar name={client.name} size={80} radius={SHEET_INNER} />
            )}
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text variant="title2" numberOfLines={1}>
                {client.tradeName}
              </Text>
              {/* Endereço uma vez só, embaixo do nome, em letreiro (pedido de 01/12/2026). */}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[2] }}>
                {!place && (
                  <View
                    style={[styles.dot, { backgroundColor: active ? c.success : c.textTertiary }]}
                  />
                )}
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Marquee
                    text={[client.address, client.district.split(' · ')[0]]
                      .filter(Boolean)
                      .join(' · ')}
                    lineHeight={TYPE.rowSub.lineHeight}
                    style={[TYPE.rowSub, { color: c.textSecondary }]}
                  />
                </View>
              </View>
            </View>
            <Tap
              accessibilityRole="button"
              accessibilityLabel="Encerrar rota"
              onPress={onEnd}
              style={[styles.close, { backgroundColor: c.fill }]}
            >
              <Icon name="close" size={30} color={c.textSecondary} />
            </Tap>
          </View>

          <View style={styles.actions}>
            {!navigating && !place && onPrevious && (
              <SquareButton icon="chevron-back" label="Cliente anterior" onPress={onPrevious} />
            )}
            {navigating ? (
              <Tap
                accessibilityRole="button"
                onPress={onStopNavigation}
                scaleTo={0.97}
                style={[styles.go, { backgroundColor: c.danger }]}
              >
                <Icon name="stop-circle" size={34} color="#FFFFFF" />
                <Text variant="headline" color="#FFFFFF">
                  Encerrar navegação
                </Text>
              </Tap>
            ) : (
              <Tap
                accessibilityRole="button"
                onPress={() => {
                  // Começou a navegar: a aba recolhe e deixa o mapa livre.
                  sheet.current?.snap(0);
                  onNavigate();
                }}
                scaleTo={0.97}
                style={[styles.go, { backgroundColor: c.accent }]}
              >
                <Icon name="navigate" size={34} color="#FFFFFF" />
                <Text variant="headline" color="#FFFFFF">
                  Navegar
                </Text>
              </Tap>
            )}
            {!navigating && !place && onNext && (
              <SquareButton icon="chevron-forward" label="Próximo cliente" onPress={onNext} />
            )}
          </View>
        </View>
      }
    >
      {/* Opções da multimídia: lista da rota, situação (01/12/2026: no lugar de última venda e
          histórico) e WhatsApp. */}
      {!place && (
        <View style={styles.quickRow}>
          {/* Lista só numa rota com mais de um cliente: com um cliente só, não há outros. */}
          {queue.length > 1 && (
            <Quick
              icon="list"
              label="Lista"
              active={view === 'route'}
              onPress={() => show('route')}
            />
          )}
          <Quick
            icon="wallet"
            label="Situação"
            active={view === 'sit'}
            onPress={() => show('sit')}
          />
          <Quick icon="logo-whatsapp" label="WhatsApp" onPress={() => openWhatsApp(client.phone)} />
        </View>
      )}

      <Animated.View style={swap.style}>
        {view === 'route' ? (
          <>
            <View style={styles.routeHead}>
              <Text variant="title2" style={TYPE.section}>
                Rota
              </Text>
              <Text variant="callout" tone="secondary">
                {stopLabel ?? (queue.length === 1 ? '1 parada' : `${queue.length} paradas`)}
              </Text>
            </View>
            {queue.length > 1 && (
              <Text variant="callout" tone="secondary" style={{ marginBottom: spacing[3] }}>
                Arraste pela alça para mudar a ordem das visitas.
              </Text>
            )}
            <RouteQueue
              clients={queue}
              currentId={client.id}
              onReorder={onReorder}
              onPick={(id) => {
                swap.run(-1, () => setView('client'));
                onPick(id);
              }}
            />
          </>
        ) : view === 'sit' ? (
          <Situation client={client} tile={c.fill} radius={CARD_INNER} />
        ) : place ? null : (
          <>
            <Section title="Detalhes" />
            <View style={[styles.card, { backgroundColor: c.fill }]}>
              {stopLabel ? (
                <>
                  <Detail label="Parada" value={stopLabel} />
                  <View style={[styles.sep, { backgroundColor: c.separator }]} />
                </>
              ) : null}
              <Detail label="Telefone" value={client.phone || '—'} tone="accent" />
              <View style={[styles.sep, { backgroundColor: c.separator }]} />
              <Detail label="Última visita" value={client.lastVisit} />
            </View>
          </>
        )}
      </Animated.View>
    </DragSheet>
  );
}

// ─── Peças ──────────────────────────────────────────────────────────────────────────────

function Section({ title, onPress }: { title: string; onPress?: () => void }) {
  const c = useColors();
  return (
    <Tap accessibilityRole="header" onPress={onPress} disabled={!onPress} style={styles.section}>
      <Text variant="title2" style={TYPE.section}>
        {title}
      </Text>
      {onPress && <Icon name="chevron-forward" size={30} color={c.textTertiary} />}
    </Tap>
  );
}

/** Cartão grande de destino (Clientes / Rotas), igual ao "Para onde vamos?" da multimídia. */
function DestCard({
  icon,
  color,
  title,
  sub,
  onPress,
  width,
}: {
  width?: number;
  icon: IconName;
  color: string;
  title: string;
  sub: string;
  onPress: () => void;
}) {
  const c = useColors();
  return (
    <Tap
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${sub}`}
      onPress={onPress}
      scaleTo={0.97}
      style={[
        styles.dest,
        width ? { flexGrow: 0, flexShrink: 0, flexBasis: width, width } : null,
        { backgroundColor: c.fill },
      ]}
    >
      <View style={[styles.destIcon, { backgroundColor: color }]}>
        <Icon name={icon} size={36} color="#FFFFFF" />
      </View>
      <View style={{ gap: 2 }}>
        <Text variant="headline" style={TYPE.rowTitle} numberOfLines={1}>
          {title}
        </Text>
        <Text variant="callout" tone="secondary" style={TYPE.rowSub} numberOfLines={1}>
          {sub}
        </Text>
      </View>
    </Tap>
  );
}

function WideAction({
  icon,
  label,
  onPress,
}: {
  icon: IconName;
  label: string;
  onPress?: () => void;
}) {
  const c = useColors();
  return (
    <Tap
      accessibilityRole="button"
      onPress={onPress}
      scaleTo={0.98}
      style={[styles.wide, { backgroundColor: c.mode === 'dark' ? '#13243A' : '#E3EEFC' }]}
    >
      <Icon name={icon} size={38} color={c.accent} />
      <Text variant="headline" tone="accent" style={[TYPE.body, { flex: 1, textAlign: 'center' }]}>
        {label}
      </Text>
      <View style={{ width: 44 }} />
    </Tap>
  );
}

function SquareButton({
  icon,
  label,
  onPress,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
}) {
  const c = useColors();
  return (
    <Tap
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={[styles.square, { backgroundColor: c.fill }]}
    >
      <Icon name={icon} size={38} />
    </Tap>
  );
}

function Quick({
  icon,
  label,
  active,
  onPress,
}: {
  icon: IconName;
  label: string;
  /** Ligado (ex.: "Rota" aberta): fundo na cor de destaque. */
  active?: boolean;
  onPress?: () => void;
}) {
  const c = useColors();
  return (
    <Tap
      accessibilityRole="button"
      accessibilityState={active === undefined ? undefined : { selected: active }}
      onPress={onPress}
      style={[styles.quick, { backgroundColor: active ? c.accent : c.fill }]}
    >
      <Icon name={icon} size={34} color={active ? '#FFFFFF' : c.accent} />
      <Text
        variant="caption"
        tone={active ? undefined : 'accent'}
        color={active ? '#FFFFFF' : undefined}
      >
        {label}
      </Text>
    </Tap>
  );
}

function Detail({ label, value, tone }: { label: string; value: string; tone?: 'accent' }) {
  return (
    <View style={styles.detail}>
      <Text variant="callout" tone="secondary">
        {label}
      </Text>
      <Text variant="body" tone={tone}>
        {value}
      </Text>
    </View>
  );
}

/**
 * Tamanhos de texto da aba nas medidas do iOS (corpo 17 pt, legenda 15 pt, título de seção
 * 20 pt...). A tela de referência do celular tem 720 de largura (≈0,55× no aparelho), então
 * cada ponto do iOS vale ~1,83 unidade aqui.
 */
const TYPE = StyleSheet.create({
  body: { fontSize: 31, lineHeight: 38 },
  section: { fontSize: 38, lineHeight: 46 },
  rowTitle: { fontSize: 31, lineHeight: 38 },
  rowSub: { fontSize: 27, lineHeight: 34 },
  label: { fontSize: 25, lineHeight: 31 },
  caption: { fontSize: 22, lineHeight: 28 },
  chip: { fontSize: 27, lineHeight: 34 },
});

const styles = StyleSheet.create({
  placeIcon: {
    width: 80,
    height: 80,
    borderRadius: SHEET_INNER,
    alignItems: 'center',
    justifyContent: 'center',
  },
  area: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    overflow: 'hidden',
  },
  // Recorte da aba (presa à borda de baixo: só os cantos de cima, do fundo, são redondos).
  clip: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    overflow: 'hidden',
  },
  sheetBg: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    borderTopLeftRadius: SHEET_RADIUS,
    borderTopRightRadius: SHEET_RADIUS,
    borderWidth: 1,
    overflow: 'hidden',
  },
  body: { position: 'absolute', top: 0 },
  grabArea: { height: 40, alignItems: 'center', justifyContent: 'center' },
  grabber: { width: 66, height: 10, borderRadius: 5, opacity: 0.5 },
  header: { paddingHorizontal: 24, paddingBottom: 18 },
  content: { paddingHorizontal: 24, paddingBottom: TAB_BAR_HEIGHT + 48, gap: spacing[4] },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[4] },
  input: {
    flex: 1,
    // Web: sem largura mínima, o campo empurrava o botão de limpar para fora.
    minWidth: 0,
    width: 0,
    padding: 0,
    // Web: sem o contorno azul do navegador no campo.
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null),
  },
  cancel: {
    width: 84,
    height: 84,
    borderRadius: SHEET_INNER,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipStrip: { marginHorizontal: -24, flexGrow: 0 },
  sectionRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  more: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingBottom: 6 },
  chips: { gap: spacing[3], paddingHorizontal: 24 },
  chip: {
    height: 68,
    borderRadius: 34,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    paddingHorizontal: spacing[5],
  },
  empty: { alignItems: 'center', gap: spacing[2], paddingVertical: spacing[8] },
  search: {
    flex: 1,
    height: 84,
    borderRadius: SHEET_INNER,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    paddingHorizontal: spacing[5],
  },
  // Título de seção: mais espaço em cima (separa do bloco anterior) que embaixo (fica junto
  // do que ele nomeia), como nos títulos de seção do iOS.
  section: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    marginTop: spacing[8],
    marginBottom: spacing[4],
    alignSelf: 'flex-start',
  },
  shortcuts: { flexDirection: 'row', gap: spacing[4] },
  shortcut: { alignItems: 'center', gap: 2, width: 150 },
  circle: {
    width: 112,
    height: 112,
    borderRadius: 56,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[2],
  },
  card: { borderRadius: SHEET_INNER, overflow: 'hidden' },
  sep: { height: StyleSheet.hairlineWidth, marginLeft: 104 },
  recent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[5],
    paddingVertical: spacing[4],
    paddingHorizontal: spacing[5],
  },
  assignHead: { flexDirection: 'row', alignItems: 'center', gap: spacing[4] },
  pin: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  guide: { width: 300, borderRadius: SHEET_INNER, padding: spacing[4], gap: 2 },
  guideArt: {
    height: 140,
    borderRadius: CARD_INNER,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[4],
  },
  wide: {
    height: 84,
    borderRadius: SHEET_INNER,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing[8],
    marginTop: spacing[3],
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[5] },
  dot: { width: 18, height: 18, borderRadius: 9 },
  close: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: { flexDirection: 'row', gap: spacing[3] },
  go: {
    flex: 1,
    height: 88,
    borderRadius: SHEET_INNER,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[3],
  },
  square: {
    width: 88,
    height: 88,
    borderRadius: SHEET_INNER,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickRow: { flexDirection: 'row', gap: spacing[3] },
  destScroll: { marginTop: spacing[2], flexGrow: 0, alignSelf: 'stretch' },
  destRow: { flexDirection: 'row', gap: spacing[3] },
  dest: {
    flex: 1,
    borderRadius: SHEET_INNER,
    padding: spacing[5],
    gap: spacing[5],
  },
  destIcon: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hubHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing[4],
  },
  routeHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginTop: spacing[6],
    marginBottom: spacing[2],
  },
  quick: {
    flex: 1,
    height: 96,
    borderRadius: SHEET_INNER,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  detail: { paddingVertical: spacing[4], paddingHorizontal: spacing[6], gap: 2 },
});

/**
 * Mapa inclinado (3D), no lugar da foto ao lado da busca (pedido de 03/12/2026, com o botão
 * do Google Maps como referência): deita a câmera e chega mais perto, para ler melhor a rota.
 */
function TiltButton() {
  const c = useColors();
  const [tilt, setTilt] = usePref(mapTiltPref);
  return (
    <Tap
      accessibilityRole="switch"
      accessibilityState={{ checked: tilt }}
      accessibilityLabel={tilt ? 'Mapa inclinado: ligado' : 'Mapa inclinado: desligado'}
      onPress={() => setTilt(!tilt)}
    >
      <View
        style={{
          width: 84,
          height: 84,
          borderRadius: 26,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: tilt ? c.accent : c.fill,
        }}
      >
        <Icon
          name={tilt ? 'compass' : 'compass-outline'}
          size={44}
          color={tilt ? '#FFFFFF' : c.text}
        />
      </View>
    </Tap>
  );
}
