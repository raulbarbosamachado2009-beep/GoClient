import Ionicons from '@expo/vector-icons/Ionicons';
import { usePathname, useRouter } from 'expo-router';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { LucasCloud } from '../havena/cloud';
import { LUCAS_W, LucasIsland } from '../havena/island-lucas';
import { FLOAT_H, FLOAT_TOP, MEDIUM_ROW, useDevice } from '../layout/device';
import { PHONE_WIDTH, usePhone } from '../layout/form-factor';
import { useFrameScale } from '../preview/automotive-frame';
import { FONT, layout, ThemeScope } from '../theme';
import { appleEase, Stagger, useReducedMotion } from '../ui/motion';
import { WhatsAppLogo } from '../whatsapp/brand';
import { type Banner, dismissBanner, setOnWhatsApp, useBanner } from '../whatsapp/notify';
import {
  hangUp,
  type LiveCall,
  toggleMute,
  toggleSpeaker,
  useCallStatus,
  useLiveCall,
} from '../whatsapp/sim/call';
import { requestOpenChat } from '../whatsapp/sim/outbox';
import {
  closeLucas,
  type IslandIcon,
  islandDate,
  islandLine,
  openLucas,
  setIslandOpen,
  useIslandActivity,
  useIslandLucas,
  useIslandOpen,
  useIslandTask,
  useIslandTrip,
} from './island';
import { Capsule, Face, IOS, ISLAND_PAD, ISLAND_R, pt, T } from './island-ui';
import { PixelIcon } from './pixel-icon';

/**
 * Ilha dinâmica da multimídia (pedido de 02/12/2026, a partir de um vídeo de referência):
 *
 * - Uma faixa preta fina no alto da tela inteira e, pendurada nela, a ilha: um bloco preto
 *   com os cantos de cima "derretendo" na faixa (cantos côncavos) e os de baixo arredondados.
 * - Fechada: duas linhas (contexto pequeno e cinza; o que está acontecendo, grande e branco)
 *   com um ícone na frente: o Lucas em repouso, o logo do WhatsApp nas mensagens e os
 *   quadradinhos de carregamento só durante um processo (rodada 2).
 * - A largura acompanha o texto (mola) e a troca de texto passa por um desfoque rápido.
 * - Aberta (maximizada): o Lucas conversando (com as opções quando ele pede uma escolha), a
 *   mensagem do WhatsApp inteira, a ligação em andamento ou o conteúdo da página (Mapa).
 *   Tocar fora fecha.
 *
 * Só largura e altura mudam: nenhum zoom.
 */

/** Faixa preta do cabeçalho. */
export const BAND = 10;
/** Altura da ilha fechada (contando a faixa). */
const H = 120;
/** Canto côncavo onde a ilha encontra a faixa. */
const EAR = 22;
/** Canto de baixo da ilha fechada. */
const R = 36;
const PAD_X = 42;
/** Altura máxima aberta: até perto do menu do rodapé. */
const OPEN_MAX = layout.height - layout.dockHeight - 24;
const WA_HOLD_MS = 4500;

/** Largura da ilha aberta para cada conteúdo. */
/** Título do estágio médio (nome do cliente/destino): maior que as linhas de cima. */
const MED_TITLE = (pk: number) => ({
  fontSize: 16 * pk,
  lineHeight: 20 * pk,
  fontWeight: '600' as const,
});
const OPEN_W = { lucas: LUCAS_W, page: 760, whatsapp: 680, call: 780 } as const;

interface Shown {
  key: string;
  sub: string;
  detail?: string;
  title: string;
  icon: IslandIcon | 'call';
  /** Texto curto da ilha pequena do celular (destino, remetente, tempo da ligação). */
  mini?: string;
  /** Itens à direita da linha de baixo (ligação: microfone e foto). */
  trailing?: ReactNode;
  onPress?: () => void;
  action?: { label: string; onPress: () => void };
}

type Expanded = { kind: keyof typeof OPEN_W; node: ReactNode; close: () => void } | null;

export function DynamicIsland() {
  const phone = usePhone();
  const win = useWindowDimensions();
  const dev = useDevice();
  // Celular: 1 pt do aparelho em unidades da tela de referência.
  const frameScale = useFrameScale();
  const pk = phone ? 1 / frameScale : 1;
  // Celular com ilha de verdade: a ilha do app se encaixa no recorte e cresce para baixo.
  const hw = phone && dev.kind === 'island';
  // Sem ilha de verdade, a ilha pequena nunca passa da barra de status do aparelho.
  const miniH = (hw ? dev.pillH : FLOAT_H) * pk;
  const pillW = hw ? dev.pillW * pk : 0;
  const topPad = hw ? miniH : phone ? 0 : BAND;
  // Estágios no celular: 0 pequena (nuvem + destino), 1 média (duas linhas), 2 aberta (painel).
  const [stage, setStage] = useState<0 | 1>(0);
  // Lucas no celular: quadradinho só com a nuvem; alarga quando ele fala ou pede uma escolha.
  const [lucasWide, setLucasWide] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const section = pathname.split('/')[1] ?? '';
  const banner = useBanner();
  const activity = useIslandActivity();
  const open = useIslandOpen();
  const lucas = useIslandLucas();
  const task = useIslandTask();
  const tripOn = useIslandTrip();
  const call = useLiveCall();
  const callStatus = useCallStatus(call);
  const now = useMinute();

  // Mensagem da conversa aberta na tela do WhatsApp não vira aviso (ver whatsapp/notify.ts).
  useEffect(() => setOnWhatsApp(section === 'whatsapp'), [section]);
  // O aviso fica alguns segundos na ilha; aberto, fica até a pessoa fechar.
  const waOpen = open === 'whatsapp';
  useEffect(() => {
    if (!banner || waOpen) return;
    const t = setTimeout(() => dismissBanner(banner.key), WA_HOLD_MS);
    return () => clearTimeout(t);
  }, [banner, waOpen]);
  // Trocar de página fecha a ilha aberta (o Lucas continua).
  // biome-ignore lint/correctness/useExhaustiveDependencies: fecha só na troca de página
  useEffect(() => setIslandOpen(false), [section]);

  const page = activity && (activity.section === section || activity.global) ? activity : null;
  // A ligação fica na ilha fora da tela do WhatsApp (lá a própria tela mostra a ligação).
  const callShown = call && section !== 'whatsapp' ? call : null;
  const openChat = (b: Banner) => {
    dismissBanner(b.key);
    setIslandOpen(false);
    requestOpenChat(b.chatId);
    router.push('/whatsapp');
  };

  const shown: Shown = callShown
    ? {
        key: `call:${callShown.status}`,
        sub: callShown.name,
        title: callStatus,
        mini: callStatus,
        icon: 'call',
        trailing: (
          <View style={styles.trailing}>
            <Ionicons
              name={callShown.muted ? 'mic-off' : 'mic'}
              size={28}
              color={callShown.muted ? IOS.red : '#FFFFFF'}
            />
            <Face name={callShown.name} size={36} />
          </View>
        ),
        onPress: () => setIslandOpen('call'),
      }
    : banner
      ? {
          key: `wa:${banner.key}`,
          sub: 'WhatsApp',
          detail: banner.name,
          mini: banner.name,
          title: islandLine(banner.text),
          icon: 'whatsapp',
          onPress: () => setIslandOpen('whatsapp'),
        }
      : task
        ? {
            key: `task:${task.id}`,
            sub: task.sub,
            title: task.title,
            mini: task.title,
            icon: 'loader',
          }
        : page
          ? {
              key: `page:${page.icon}:${page.sub}:${page.detail}:${page.title}`,
              sub: page.sub,
              detail: page.detail,
              title: page.title,
              mini: page.sub === 'Mapa' ? '' : page.title,
              icon: page.icon,
              action: page.action,
              onPress: page.panel ? () => setIslandOpen('page') : page.onPress,
            }
          : {
              key: 'idle',
              sub: islandDate(now),
              title: 'Falar com o Lucas',
              icon: 'lucas',
              onPress: () => openLucas(),
            };

  const expandedAll: Expanded = lucas
    ? {
        kind: 'lucas',
        node: (
          <LucasIsland
            key={lucas.key}
            wakeStart={lucas.wakeStart}
            compact={phone ? pk : undefined}
            onWide={setLucasWide}
          />
        ),
        close: closeLucas,
      }
    : open === 'call' && callShown
      ? {
          kind: 'call',
          node: <CallPanel call={callShown} status={callStatus} />,
          close: () => setIslandOpen(false),
        }
      : open === 'whatsapp' && banner
        ? {
            kind: 'whatsapp',
            node: (
              <MessagePanel
                banner={banner}
                onOpen={() => openChat(banner)}
                band={hw ? { top: topPad + ISLAND_PAD, rowH: miniH, pillW } : undefined}
              />
            ),
            close: () => {
              setIslandOpen(false);
              dismissBanner(banner.key);
            },
          }
        : open === 'page' && page?.panel
          ? { kind: 'page', node: page.panel, close: () => setIslandOpen(false) }
          : null;
  // Trajeto iniciado (celular): a ilha não abre inteira, só o Lucas trabalha nela (pedindo
  // permissões etc.) num tamanho limitado; o resto fica no tamanho médio.
  const trip = phone && tripOn;
  // Em trajeto só o Lucas e o cartão do cliente (progresso, Situação, WhatsApp) abrem a ilha
  // (pedido de 03/12/2026: o cartão do cliente do celular passou a morar na ilha).
  const tripOpens = (k?: string) => k === 'lucas' || k === 'page';
  const expanded: Expanded = trip && !tripOpens(expandedAll?.kind) ? null : expandedAll;

  // Medidas: largura natural das linhas (fechada) e altura do conteúdo (aberta).
  const [natural, setNatural] = useState(0);
  const [miniTextW, setMiniTextW] = useState(0);
  const [subW, setSubW] = useState(0);
  const [detailW, setDetailW] = useState(0);
  const [titleW, setTitleW] = useState(0);
  const [contentH, setContentH] = useState(0);
  // Celular: largura limitada à tela de 720 e a altura aberta até perto do menu.
  const maxW = phone ? PHONE_WIDTH - 32 : layout.width;
  const openMax = phone
    ? Math.max(
        240,
        win.height * (PHONE_WIDTH / win.width) -
          (hw ? dev.pillTop * pk : 0) -
          layout.dockHeight -
          40,
      )
    : OPEN_MAX;
  const openCap = trip && expanded?.kind !== 'page' ? Math.min(openMax, 230 * pk) : openMax;
  const lucasPhone = phone && expanded?.kind === 'lucas';
  const openW = expanded
    ? lucasPhone
      ? Math.min(lucasWide ? 330 * pk : 150 * pk, maxW)
      : Math.min(OPEN_W[expanded.kind], trip && expanded.kind !== 'page' ? 330 * pk : maxW)
    : 0;
  // Ilha pequena do celular (estágio 0): nuvem do Lucas + destino. Com ilha de verdade o texto
  // fica à direita do recorte da câmera; sem ela, a ilha cola no topo e tudo fica em fila.
  const mini = phone && !expanded && stage === 0;
  const miniIcon = (hw ? 20 : 26) * pk;
  const miniPad = (hw ? 8 : 14) * pk;
  const miniFont = hw
    ? { fontSize: 13 * pk, lineHeight: 16 * pk }
    : { fontSize: 16 * pk, lineHeight: 20 * pk, fontWeight: '600' as const };
  // Ilha pequena: tamanho de antes. Com a câmera no meio, a nuvem fica ao lado dela e o texto
  // inteiro (em tamanho de leitura) numa linha logo abaixo, centralizado; sem câmera, nuvem e
  // texto lado a lado.
  // Sempre mostra o destino (ou o convite para escolher um): nunca fica só a nuvem.
  // Com a câmera no meio sobra pouco de cada lado: o convite é mais curto.
  const miniText = shown.mini || (hw ? 'Destino?' : 'Qual o destino?');
  // "Mapa" não diz nada ao usuário: na ilha fica só a nuvem.
  const subShown = shown.sub === 'Mapa' ? '' : shown.sub;
  const miniGap = 8 * pk;
  // Uma única linha centralizada (nuvem + texto), como as linhas da ilha da multimídia. Com a
  // câmera, a linha fica logo abaixo dela; sem câmera, ocupa a própria ilha.
  // Estreita, no formato da ilha de uma atividade do iPhone: ~32 pt de cada lado da câmera,
  // crescendo só até caber o texto (no máximo ~56 pt de cada lado).
  const miniSide = hw
    ? Math.min(Math.max(miniIcon + miniPad * 2, miniTextW + miniPad * 2), 56 * pk)
    : 0;
  const miniTotalH = miniH;
  const miniContentW = miniIcon + miniGap + miniTextW;
  // Botão da ilha pequena ("Iniciar"): largura pela quantidade de letras (texto de 14 pt).
  const action = phone && !hw && !false ? shown.action : undefined;
  const actionW = action ? (action.label.length * 8.4 + 28) * pk : 0;
  const miniW = hw
    ? pillW + miniSide * 2
    : Math.min(miniContentW + miniPad * 2 + (action ? actionW + miniGap : 0), 330 * pk);
  // Estágio médio: faixa de cima (esquerda: ícone + assunto; direita: detalhe) e, embaixo, o
  // título inteiro. Altura = recorte + uma linha, para não cobrir o que está logo abaixo.
  const medH = miniH + MEDIUM_ROW * pk;
  const medLeftW = detailW && subW ? miniIcon + miniGap + subW : miniIcon;
  const medRightW = detailW || subW;
  const medCap = 330 * pk;
  const medSide = hw
    ? Math.min(Math.max(medLeftW, medRightW) + miniPad * 2, (medCap - pillW) / 2)
    : 0;
  const medW = hw
    ? Math.max(pillW + medSide * 2, Math.min(titleW + 28 * pk, medCap))
    : Math.min(
        Math.max(
          miniIcon +
            (subW ? miniGap + subW : 0) +
            (detailW ? detailW + miniGap * 2 : 0) +
            miniPad * 2,
          titleW + 28 * pk,
          190 * pk,
        ),
        medCap,
      );
  const target = expanded
    ? lucasPhone && !lucasWide
      ? // Lucas ouvindo/pensando: quadrado fixo (sem esperar a medida, que fazia a ilha pular).
        { w: openW, h: topPad + openW * 0.86 }
      : {
          w: openW,
          h: Math.min(topPad + ISLAND_PAD * 2 + Math.max(contentH, lucasPhone ? 0 : 120), openCap),
        }
    : mini
      ? { w: miniW, h: miniTotalH }
      : phone
        ? { w: medW, h: medH }
        : // Fechada: no máximo `layout.islandMaxW` (os lados da faixa são das páginas, rodada 4).
          {
            w: natural ? Math.min(natural + PAD_X * 2, layout.islandMaxW, maxW) : 0,
            h: H,
          };
  const w = useRef(new Animated.Value(target.w)).current;
  const h = useRef(new Animated.Value(target.h)).current;
  const radius = useRef(new Animated.Value(expanded ? ISLAND_R : R)).current;
  const panelO = useRef(new Animated.Value(expanded ? 1 : 0)).current;
  const first = useRef(true);
  const isOpen = !!expanded;
  const radTarget = isOpen
    ? ISLAND_R
    : mini
      ? miniH / 2
      : phone
        ? Math.min(R, (miniH + MEDIUM_ROW * pk) / 2)
        : R;
  const showLines = !isOpen && !mini;
  useEffect(() => {
    if (!target.w) return;
    if (first.current) {
      first.current = false;
      w.setValue(target.w);
      h.setValue(target.h);
      return;
    }
    // Celular: mola um pouco mais macia, para a troca de forma (cápsula → quadrado → cartão)
    // ser vista inteira.
    const spring = phone
      ? { damping: 20, stiffness: 190, mass: 1, useNativeDriver: false }
      : { damping: 24, stiffness: 260, mass: 1, useNativeDriver: false };
    Animated.parallel([
      Animated.spring(w, { toValue: target.w, ...spring }),
      Animated.spring(h, { toValue: target.h, ...spring }),
      Animated.timing(radius, {
        toValue: radTarget,
        duration: phone ? 420 : 320,
        easing: appleEase,
        useNativeDriver: false,
      }),
    ]).start();
  }, [target.w, target.h, radTarget, w, h, radius, phone]);
  // Morph da ilha (rodada 3): ao abrir, as linhas da ilha fechada encolhem e somem (com
  // desfoque) enquanto a ilha cresce, e o conteúdo aberto chega depois, crescendo de leve a
  // partir do alto; ao fechar, o caminho inverso: o conteúdo some primeiro e as linhas voltam
  // escalonadas quando a ilha já está quase no tamanho fechado. Com "reduzir movimento", só
  // fades rápidos.
  const still = useReducedMotion();
  const compactO = useRef(new Animated.Value(expanded || mini ? 0 : 1)).current;
  const miniO = useRef(new Animated.Value(mini ? 1 : 0)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(panelO, {
        toValue: isOpen ? 1 : 0,
        duration: still ? 120 : isOpen ? 300 : 150,
        delay: isOpen && !still ? 120 : 0,
        easing: isOpen ? appleEase : Easing.in(Easing.quad),
        useNativeDriver: false,
      }),
      Animated.timing(compactO, {
        toValue: showLines ? 1 : 0,
        duration: still ? 120 : showLines ? 340 : 150,
        delay: showLines && !still ? 170 : 0,
        easing: showLines ? appleEase : Easing.in(Easing.quad),
        useNativeDriver: false,
      }),
      Animated.timing(miniO, {
        toValue: mini ? 1 : 0,
        duration: still ? 120 : mini ? 260 : 120,
        delay: mini && !still ? 160 : 0,
        easing: mini ? appleEase : Easing.in(Easing.quad),
        useNativeDriver: false,
      }),
    ]).start();
  }, [isOpen, mini, showLines, panelO, compactO, miniO, still]);
  const panelStyle = still
    ? { opacity: panelO }
    : {
        opacity: panelO,
        transform: [
          { translateY: panelO.interpolate({ inputRange: [0, 1], outputRange: [-14, 0] }) },
          { scale: panelO.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) },
        ],
        ...webBlur(panelO, 8),
      };
  const compactStyle = still
    ? { opacity: compactO }
    : {
        opacity: compactO,
        transform: [
          { scale: compactO.interpolate({ inputRange: [0, 1], outputRange: [0.82, 1] }) },
          { translateY: compactO.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) },
        ],
        ...webBlur(compactO, 6),
      };
  // Conteúdo que está saindo continua desenhado enquanto a ilha encolhe.
  const last = useRef<Expanded>(null);
  if (expanded) last.current = expanded;
  const [, redraw] = useState(0);
  useEffect(() => {
    if (isOpen) return;
    const t = setTimeout(() => {
      last.current = null;
      redraw((v) => v + 1);
    }, 200);
    return () => clearTimeout(t);
  }, [isOpen]);
  const panel = expanded ?? last.current;

  // Celular: aviso e ligação entram já no estágio médio; sem eles a ilha volta ao pequeno
  // (também ao fechar o painel ou depois de alguns segundos).
  const hasAlert = !!(callShown || banner);
  // biome-ignore lint/correctness/useExhaustiveDependencies: reage à troca do assunto
  useEffect(() => {
    if (phone) setStage(hasAlert ? 1 : 0);
  }, [phone, shown.key]);
  useEffect(() => {
    if (phone && !isOpen) setStage(0);
  }, [phone, isOpen]);
  useEffect(() => {
    if (!phone || stage !== 1 || isOpen) return;
    const t = setTimeout(() => setStage(0), 6000);
    return () => clearTimeout(t);
  }, [phone, stage, isOpen]);
  // Primeiro toque: estágio médio. Segundo toque: abre (o que a ilha abre em cada caso).
  const press = () => {
    const isPage = shown.key.startsWith('page:');
    // Celular: com destino ou rota, um toque já abre o cartão do cliente na ilha.
    if (phone && isPage && shown.onPress) return shown.onPress();
    // Aviso (WhatsApp, ligação): o primeiro toque abre o médio.
    if (phone && stage === 0 && (shown.detail || subShown)) return setStage(1);
    if (shown.onPress && (!trip || isPage)) return shown.onPress();
    if (trip) return setStage(0);
    // Sem outra coisa para abrir (ex.: Mapa sem destino), a ilha chama o Lucas.
    if (phone) {
      setStage(0);
      openLucas();
    }
  };

  return (
    // Android: a ordem de desenho vem da elevação, e Views só de layout são achatadas (os
    // filhos viram irmãos dos cartões da página). Sem isto a ilha ficava atrás do mapa e dos
    // cartões no APK (04/12/2026). Mesma regra da camada do Lucas em (main)/_layout.
    <View
      pointerEvents="box-none"
      collapsable={false}
      style={[StyleSheet.absoluteFill, styles.layer]}
    >
      {/* Ilha aberta: tocar fora fecha (a página atrás não recebe esse toque). */}
      {expanded && (
        <Pressable
          accessibilityLabel="Fechar a ilha"
          onPress={expanded.close}
          style={StyleSheet.absoluteFill}
        />
      )}
      {!phone && <View pointerEvents="none" style={styles.band} />}
      {/* Hora numa cápsula preta, como a ilha: legível sobre qualquer página (rodada 4). No
          celular a hora é a do próprio sistema. */}
      {!phone && <HeaderStatus color="#FFFFFF" now={now} />}
      <View
        pointerEvents="box-none"
        style={[styles.center, phone && { top: (hw ? dev.pillTop : FLOAT_TOP) * pk }]}
      >
        {/* Medida da largura natural do texto, fora da ilha (que pode estar estreita). */}
        <View
          pointerEvents="none"
          style={styles.measure}
          onLayout={(e) => setNatural(Math.ceil(e.nativeEvent.layout.width))}
        >
          <LinesContent shown={shown} still />
        </View>
        {phone && (
          <>
            <Text
              numberOfLines={1}
              pointerEvents="none"
              style={[styles.miniText, miniFont, styles.measure]}
              onLayout={(e) => setMiniTextW(Math.ceil(e.nativeEvent.layout.width))}
            >
              {miniText}
            </Text>
            <Text
              numberOfLines={1}
              pointerEvents="none"
              style={[styles.miniText, { fontSize: 12 * pk, lineHeight: 15 * pk }, styles.measure]}
              onLayout={(e) => setSubW(Math.ceil(e.nativeEvent.layout.width))}
            >
              {subShown}
            </Text>
            <Text
              numberOfLines={1}
              pointerEvents="none"
              style={[styles.miniText, { fontSize: 12 * pk, lineHeight: 15 * pk }, styles.measure]}
              onLayout={(e) => setDetailW(Math.ceil(e.nativeEvent.layout.width))}
            >
              {shown.detail ?? ''}
            </Text>
            <Text
              numberOfLines={1}
              pointerEvents="none"
              style={[styles.miniText, MED_TITLE(pk), styles.measure]}
              onLayout={(e) => setTitleW(Math.ceil(e.nativeEvent.layout.width))}
            >
              {shown.title}
            </Text>
          </>
        )}
        <Animated.View style={{ width: w, height: h }}>
          {!phone && <Ear side="left" />}
          {!phone && <Ear side="right" />}
          <Animated.View
            style={[
              styles.body,
              { borderBottomLeftRadius: radius, borderBottomRightRadius: radius },
              phone && { borderTopLeftRadius: radius, borderTopRightRadius: radius },
            ]}
          >
            <Animated.View
              pointerEvents={isOpen || mini ? 'none' : 'box-none'}
              style={[styles.compact, compactStyle, phone && { top: 0, height: target.h }]}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${shown.sub}. ${shown.title}`}
                onPress={press}
                disabled={isOpen || mini || (!shown.onPress && !phone)}
                style={styles.compactPress}
              >
                {phone ? (
                  <MediumPhone
                    shown={shown}
                    sub={subShown}
                    pk={pk}
                    w={medW}
                    bandH={miniH}
                    pillW={pillW}
                    iconSize={miniIcon}
                    pad={miniPad}
                    side={medSide}
                  />
                ) : (
                  <Lines shown={shown} still={still} />
                )}
              </Pressable>
            </Animated.View>
            {phone && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${shown.sub}. ${shown.title}`}
                onPress={press}
                disabled={isOpen}
                style={[styles.miniPress, { height: miniTotalH }]}
              >
                <Animated.View
                  pointerEvents="none"
                  style={[StyleSheet.absoluteFill, styles.miniRow, { opacity: miniO }]}
                >
                  {hw ? (
                    <View style={[styles.miniInner, { width: miniW, height: miniH }]}>
                      <View style={{ width: miniSide, alignItems: 'center' }}>
                        <Lead icon={shown.icon} size={miniIcon} />
                      </View>
                      <View style={{ width: pillW }} />
                      <View style={{ width: miniSide, alignItems: 'center' }}>
                        <Text
                          numberOfLines={1}
                          style={[styles.miniText, miniFont, { maxWidth: miniSide - miniPad }]}
                        >
                          {miniText}
                        </Text>
                      </View>
                    </View>
                  ) : (
                    <View style={[styles.miniInner, { gap: miniGap, paddingHorizontal: miniPad }]}>
                      <Lead icon={shown.icon} size={miniIcon} />
                      <Text
                        numberOfLines={1}
                        style={[styles.miniText, miniFont, { flexShrink: 1 }]}
                      >
                        {miniText}
                      </Text>
                      {action && (
                        // Sem papel de botão: fica dentro do toque da ilha (botão dentro de
                        // botão não vale no HTML); o toque nele não chega à ilha.
                        <Pressable
                          accessibilityLabel={action.label}
                          onPress={action.onPress}
                          style={({ pressed }) => [
                            styles.miniAction,
                            {
                              width: actionW,
                              height: miniH - 8 * pk,
                              borderRadius: (miniH - 8 * pk) / 2,
                              marginRight: -miniPad + 4 * pk,
                              opacity: pressed ? 0.7 : 1,
                            },
                          ]}
                        >
                          <Text
                            numberOfLines={1}
                            style={[
                              styles.miniText,
                              { fontSize: 14 * pk, lineHeight: 18 * pk, fontWeight: '600' },
                            ]}
                          >
                            {action.label}
                          </Text>
                        </Pressable>
                      )}
                    </View>
                  )}
                </Animated.View>
              </Pressable>
            )}
            {panel && (
              <Animated.View
                pointerEvents={isOpen ? 'box-none' : 'none'}
                style={[
                  styles.panel,
                  {
                    width:
                      (phone && panel.kind === 'lucas'
                        ? Math.min(lucasWide ? 330 * pk : 150 * pk, maxW)
                        : Math.min(
                            OPEN_W[panel.kind],
                            trip && panel.kind !== 'page' ? 330 * pk : maxW,
                          )) -
                      ISLAND_PAD * 2,
                  },
                  phone && { top: topPad + ISLAND_PAD },
                  panelStyle,
                ]}
                onLayout={(e) => setContentH(Math.ceil(e.nativeEvent.layout.height))}
              >
                <ThemeScope mode="dark">{panel.node}</ThemeScope>
              </Animated.View>
            )}
          </Animated.View>
        </Animated.View>
      </View>
    </View>
  );
}

/* ---------------- Ilha pequena e média do celular ---------------- */

/**
 * Estágio médio da ilha do celular: faixa de cima com o ícone + assunto à esquerda e o detalhe
 * à direita (cada um de um lado do recorte da câmera, quando há) e, embaixo, o título inteiro.
 * Baixa de propósito, para não cobrir o cartão ou o cabeçalho que fica logo abaixo.
 */
function MediumPhone({
  shown,
  sub,
  pk,
  w,
  bandH,
  pillW,
  iconSize,
  pad,
  side,
}: {
  shown: Shown;
  sub: string;
  pk: number;
  w: number;
  bandH: number;
  pillW: number;
  iconSize: number;
  pad: number;
  side: number;
}) {
  const font = { fontSize: 12 * pk, lineHeight: 15 * pk };
  const hasDetail = !!shown.detail;
  const icon = <Lead icon={shown.icon} size={iconSize} />;
  const subLabel = sub ? (
    <Text numberOfLines={1} style={[styles.miniText, font, { flexShrink: 1 }]}>
      {sub}
    </Text>
  ) : null;
  // Com detalhe: ícone + assunto à esquerda e detalhe à direita. Sem detalhe: o ícone de um
  // lado e o assunto do outro (ou os dois juntos no meio, sem câmera), para ficar equilibrado.
  const left = hasDetail ? (
    <View style={styles.medLeft}>
      {icon}
      {subLabel}
    </View>
  ) : (
    icon
  );
  const right = hasDetail ? (
    <Text numberOfLines={1} style={[styles.miniText, font, styles.medDetail]}>
      {shown.detail}
    </Text>
  ) : (
    subLabel
  );
  return (
    <View style={StyleSheet.absoluteFill}>
      <View style={[styles.medBand, { height: bandH }]}>
        {pillW ? (
          <View style={[styles.miniInner, { width: w }]}>
            <View
              style={{
                width: side,
                paddingHorizontal: pad,
                alignItems: hasDetail ? 'flex-start' : 'flex-end',
              }}
            >
              {left}
            </View>
            <View style={{ width: pillW }} />
            <View
              style={{
                width: side,
                paddingHorizontal: pad,
                alignItems: hasDetail ? 'flex-end' : 'flex-start',
              }}
            >
              {right}
            </View>
          </View>
        ) : hasDetail ? (
          <View style={[styles.miniInner, { width: w, paddingHorizontal: pad, gap: 8 * pk }]}>
            {left}
            <View style={{ flex: 1 }} />
            {right}
          </View>
        ) : (
          <View style={[styles.miniInner, { gap: 8 * pk }]}>
            {icon}
            {subLabel}
          </View>
        )}
      </View>
      <View style={[styles.medTitle, { top: bandH, height: MEDIUM_ROW * pk }]}>
        <Text numberOfLines={1} style={[styles.miniText, MED_TITLE(pk), { maxWidth: w - 20 * pk }]}>
          {shown.title}
        </Text>
      </View>
    </View>
  );
}

/* ---------------- Ilha fechada ---------------- */

/**
 * As duas linhas da ilha fechada. Quando o assunto muda (página, aviso, processo), as linhas
 * antigas saem encolhendo com desfoque e as novas entram escalonadas: primeiro a linha de
 * cima, depois o ícone e a linha grande (rodada 3). Com "reduzir movimento", só um fade.
 */
function Lines({ shown, still }: { shown: Shown; still: boolean }) {
  const p = useRef(new Animated.Value(1)).current;
  const [prev, setPrev] = useState<Shown | null>(null);
  // O que estava na tela no render anterior (vira a camada que sai).
  const before = useRef(shown);
  // biome-ignore lint/correctness/useExhaustiveDependencies: anima a cada texto novo
  useEffect(() => {
    if (before.current.key !== shown.key) setPrev(before.current);
    p.setValue(0);
    Animated.timing(p, {
      toValue: 1,
      duration: still ? 160 : 460,
      easing: appleEase,
      useNativeDriver: false,
    }).start(({ finished }) => {
      if (finished) setPrev(null);
    });
  }, [shown.key]);
  useEffect(() => {
    before.current = shown;
  });
  // Cada linha entra numa fatia do tempo (a de cima antes, a grande depois).
  const enter = (from: number, to: number) => {
    const v = p.interpolate({
      inputRange: [0, from, to, 1],
      outputRange: [0, 0, 1, 1],
    });
    return still
      ? { opacity: v }
      : {
          opacity: v,
          transform: [
            { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) },
            { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) },
          ],
          ...webBlur(v, 6),
        };
  };
  const leave = p.interpolate({ inputRange: [0, 0.35, 1], outputRange: [1, 0, 0] });
  const leaveStyle = still
    ? { opacity: leave }
    : {
        opacity: leave,
        transform: [
          { translateY: leave.interpolate({ inputRange: [0, 1], outputRange: [-8, 0] }) },
          { scale: leave.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) },
        ],
        ...webBlur(leave, 6),
      };
  return (
    <>
      {prev && (
        <Animated.View pointerEvents="none" style={[styles.lines, leaveStyle]}>
          <LinesContent shown={prev} />
        </Animated.View>
      )}
      <View style={styles.lines}>
        <LinesContent shown={shown} top={enter(0.1, 0.6)} bottom={enter(0.25, 0.85)} />
      </View>
    </>
  );
}

/** Desfoque que acompanha a animação (só na Web; no aparelho, só fade e escala). */
function webBlur(v: Animated.AnimatedInterpolation<number>, px: number) {
  if (Platform.OS !== 'web') return {};
  return {
    filter: v.interpolate({
      inputRange: [0, 1],
      outputRange: [`blur(${px}px)`, 'blur(0px)'],
    }),
  } as object;
}

const ICON_BOX = 42;
function LinesContent({
  shown,
  still = false,
  top,
  bottom,
}: {
  shown: Shown;
  still?: boolean;
  /** Animação de entrada de cada linha (ver `Lines`). */
  top?: object;
  bottom?: object;
}) {
  return (
    <>
      <Animated.View style={[styles.row, top]}>
        <Text numberOfLines={1} style={styles.sub}>
          {shown.sub}
        </Text>
        {shown.detail ? (
          <Text numberOfLines={1} style={styles.detail}>
            {shown.detail}
          </Text>
        ) : null}
      </Animated.View>
      <Animated.View style={[styles.row, bottom]}>
        <View style={styles.iconBox}>{still ? null : <Lead icon={shown.icon} />}</View>
        <Text numberOfLines={1} style={styles.title}>
          {shown.title}
        </Text>
        {shown.trailing}
      </Animated.View>
    </>
  );
}

function Lead({ icon, size = ICON_BOX }: { icon: Shown['icon']; size?: number }) {
  if (icon === 'loader') return <PixelIcon color={IOS.blue} cell={Math.max(3, size / 6)} />;
  if (icon === 'whatsapp') return <WhatsAppLogo size={size} />;
  if (icon === 'call') return <View style={styles.callDot} />;
  if (icon === 'turn') return <Ionicons name="return-up-forward" size={size} color="#FFFFFF" />;
  return <LucasCloud size={size + (size === ICON_BOX ? 4 : 0)} ambient />;
}

/** Canto côncavo: liga a lateral da ilha à faixa preta de cima, numa curva suave. */
function Ear({ side, flush = false }: { side: 'left' | 'right'; flush?: boolean }) {
  const d =
    side === 'left'
      ? `M0 0 L${EAR} 0 L${EAR} ${EAR} A${EAR} ${EAR} 0 0 0 0 0 Z`
      : `M${EAR} 0 L0 0 L0 ${EAR} A${EAR} ${EAR} 0 0 1 ${EAR} 0 Z`;
  return (
    <Svg
      width={EAR}
      height={EAR}
      pointerEvents="none"
      style={[
        styles.ear,
        flush && { top: 0 },
        side === 'left' ? { left: -EAR + 0.5 } : { right: -EAR + 0.5 },
      ]}
    >
      <Path d={d} fill="#000" />
    </Svg>
  );
}

/* ---------------- Ilha aberta ---------------- */

/** Mensagem do WhatsApp inteira antes de abrir a conversa. */
function MessagePanel({
  banner,
  onOpen,
  band,
}: {
  banner: Banner;
  onOpen: () => void;
  /** Com a câmera no meio: o cabeçalho sobe para a faixa de cima, um de cada lado dela. */
  band?: { top: number; rowH: number; pillW: number };
}) {
  const header = band ? (
    <View
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: -band.top + (band.rowH - pt(20)) / 2,
        flexDirection: 'row',
        alignItems: 'center',
      }}
    >
      <View style={[styles.appRow, { flex: 1 }]}>
        <WhatsAppLogo size={pt(20)} />
        <Text style={T.footnoteStrong}>WHATSAPP</Text>
      </View>
      <View style={{ width: band.pillW }} />
      <Text style={[T.footnote, { flex: 1, textAlign: 'right' }]}>agora</Text>
    </View>
  ) : null;
  return (
    <View style={{ gap: pt(12) }}>
      {header}
      <Stagger>
        {!band && (
          <View style={styles.appRow}>
            <WhatsAppLogo size={pt(20)} />
            <Text style={[T.footnoteStrong, { flex: 1 }]}>WHATSAPP</Text>
            <Text style={T.footnote}>agora</Text>
          </View>
        )}
        <View style={styles.msg}>
          <Face name={banner.name} photo={banner.photo} size={pt(46)} />
          <View style={{ flex: 1, minWidth: 0, gap: pt(2) }}>
            <Text numberOfLines={1} style={T.headline}>
              {banner.name}
            </Text>
            <Text numberOfLines={6} style={T.body}>
              {banner.text}
            </Text>
          </View>
        </View>
        <View style={styles.buttons}>
          <Capsule
            label="Fechar"
            onPress={() => {
              setIslandOpen(false);
              dismissBanner(banner.key);
            }}
            style={{ flex: 1 }}
          />
          <Capsule
            label="Abrir conversa"
            icon="chatbubble"
            tint={IOS.green}
            onPress={onOpen}
            style={{ flex: 1 }}
          />
        </View>
      </Stagger>
    </View>
  );
}

/**
 * Ligação do WhatsApp (referência do usuário: a ilha de gravação do iPhone): tempo com o
 * ponto, o nome grande, os controles redondos (encerrar, silenciar, alto-falante, abrir) e a
 * foto à direita, num quadrado concêntrico com a ilha.
 */
function CallPanel({ call, status }: { call: LiveCall; status: string }) {
  const router = useRouter();
  const ringing = call.status === 'ringing';
  return (
    <View style={styles.call}>
      <View style={{ flex: 1, gap: pt(6) }}>
        <Stagger>
          <View style={styles.appRow}>
            <View style={styles.callDot} />
            <Text style={[T.headline, { fontVariant: ['tabular-nums'] }]}>
              {ringing ? 'Chamando…' : status}
            </Text>
          </View>
          <Text numberOfLines={1} style={T.largeTitle}>
            {call.name}
          </Text>
          <View style={styles.controls}>
            <CallButton
              icon="call"
              label="Encerrar ligação"
              tint="#3A1512"
              color={IOS.red}
              hang
              onPress={hangUp}
            />
            <CallButton
              icon={call.muted ? 'mic-off' : 'mic'}
              label={call.muted ? 'Ativar microfone' : 'Silenciar'}
              tint={call.muted ? '#FFFFFF' : IOS.fill}
              color={call.muted ? '#000000' : '#FFFFFF'}
              onPress={toggleMute}
            />
            <CallButton
              icon={call.speaker ? 'volume-high' : 'volume-medium'}
              label={call.speaker ? 'Desligar alto-falante' : 'Alto-falante'}
              tint={call.speaker ? '#FFFFFF' : IOS.fill}
              color={call.speaker ? '#000000' : '#FFFFFF'}
              onPress={toggleSpeaker}
            />
            <CallButton
              icon="expand"
              label="Abrir a ligação no WhatsApp"
              tint={IOS.fill}
              color="#FFFFFF"
              onPress={() => {
                setIslandOpen(false);
                router.push('/whatsapp');
              }}
            />
          </View>
        </Stagger>
      </View>
      <View style={styles.photo}>
        <Face name={call.name} size={pt(64)} />
      </View>
    </View>
  );
}

const CALL_BTN = pt(52);
function CallButton({
  icon,
  label,
  tint,
  color,
  hang = false,
  onPress,
}: {
  icon: 'call' | 'mic' | 'mic-off' | 'volume-high' | 'volume-medium' | 'expand';
  label: string;
  tint: string;
  color: string;
  hang?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.callBtn,
        { backgroundColor: tint, opacity: pressed ? 0.7 : 1 },
      ]}
    >
      <Ionicons
        name={icon}
        size={pt(24)}
        color={color}
        style={hang ? { transform: [{ rotate: '135deg' }] } : undefined}
      />
    </Pressable>
  );
}

/* ---------------- Cabeçalho ---------------- */

/** Hora, sinal e bateria juntos no canto direito do cabeçalho (rodada 2). */
function HeaderStatus({ color, now }: { color: string; now: Date }) {
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return (
    <View pointerEvents="none" style={styles.status}>
      <Text style={[styles.clock, { color }]}>
        {hh}:{mm}
      </Text>
      <Ionicons name="cellular" size={26} color={color} />
      <Ionicons name="battery-full" size={32} color={color} />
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
  layer: { zIndex: 80, elevation: 80 },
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
  compactPress: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // O conteúdo mede a própria largura (não é esticado pela ilha).
  lines: {
    position: 'absolute',
    alignItems: 'center',
    gap: 2,
    maxWidth: layout.islandMaxW - PAD_X * 2,
  },
  measure: { position: 'absolute', top: -400, opacity: 0, alignItems: 'center', gap: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, maxWidth: '100%' },
  iconBox: { width: ICON_BOX, height: ICON_BOX, alignItems: 'center', justifyContent: 'center' },
  sub: {
    flexShrink: 1,
    fontFamily: FONT.displayRegular,
    fontSize: 25,
    lineHeight: 31,
    color: '#8E8E93',
  },
  detail: { fontFamily: FONT.displayMedium, fontSize: 25, lineHeight: 31, color: '#C7C7CC' },
  title: {
    flexShrink: 1,
    fontFamily: FONT.displayMedium,
    fontSize: 35,
    lineHeight: 43,
    color: '#FFFFFF',
    letterSpacing: -0.2,
    fontVariant: ['tabular-nums'],
  },
  trailing: { flexDirection: 'row', alignItems: 'center', gap: 12, marginLeft: 14 },
  callDot: { width: 14, height: 14, borderRadius: 7, backgroundColor: IOS.green },
  panel: { position: 'absolute', top: BAND + ISLAND_PAD, left: ISLAND_PAD },
  appRow: { flexDirection: 'row', alignItems: 'center', gap: pt(8) },
  msg: { flexDirection: 'row', alignItems: 'flex-start', gap: pt(12) },
  buttons: { flexDirection: 'row', gap: pt(10) },
  call: { flexDirection: 'row', alignItems: 'center', gap: pt(14) },
  controls: { flexDirection: 'row', gap: pt(10), marginTop: pt(6) },
  callBtn: {
    width: CALL_BTN,
    height: CALL_BTN,
    borderRadius: CALL_BTN / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photo: {
    width: pt(118),
    height: pt(118),
    borderRadius: ISLAND_R - ISLAND_PAD,
    backgroundColor: '#3A3A3C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  status: {
    position: 'absolute',
    top: BAND + 10,
    right: layout.gutter,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 68,
    paddingHorizontal: 24,
    borderRadius: 34,
    backgroundColor: '#000',
  },
  clock: { fontFamily: FONT.displaySemibold, fontSize: 34, lineHeight: 40, marginRight: 6 },
  // Ilha pequena do celular: nuvem + destino.
  medBand: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  medTitle: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  miniAction: { backgroundColor: IOS.blue, alignItems: 'center', justifyContent: 'center' },
  miniContent: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  medLeft: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 },
  medDetail: { color: 'rgba(255,255,255,0.7)', flexShrink: 1 },
  miniPress: { position: 'absolute', top: 0, left: 0, right: 0 },
  miniRow: { alignItems: 'center', justifyContent: 'center' },
  miniInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  miniText: { fontFamily: FONT.displayMedium, color: '#FFFFFF' },
});
