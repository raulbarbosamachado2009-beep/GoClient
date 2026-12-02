import Ionicons from '@expo/vector-icons/Ionicons';
import * as Clipboard from 'expo-clipboard';
import {
  type ComponentProps,
  type ComponentRef,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Animated,
  Easing,
  Image,
  LayoutAnimation,
  PanResponder,
  Platform,
  Pressable,
  Text as RNText,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { FONT, nativeDriver } from '../../theme';
import { Touchable } from '../../ui/primitives';
import { previewOf } from './attach';
import type { SimMessage } from './data';

/**
 * Ações de uma mensagem do WhatsApp do GoClient (celular e multimídia), pedidas pelo usuário
 * em 01/12/2026:
 *
 * - Segurar a mensagem: o fundo desfoca, a mensagem fica em destaque com a fileira de
 *   reações em cima e o menu embaixo (Copiar, Responder, Reagir, Encaminhar, Editar e
 *   Apagar), no estilo do menu do WhatsApp (ícone à esquerda, texto, Apagar em vermelho).
 * - Arrastar para responder: a mensagem da própria pessoa vai para a esquerda; a da outra,
 *   para a direita. Passando do ponto, solta e abre a barra "respondendo".
 * - Balões entram subindo e saem encolhendo (apagar), com a lista fechando o espaço.
 *
 * Leve de propósito: tudo com Animated no driver nativo, o desfoque do Android é uma foto
 * pequena da tela borrada uma vez (o desfoque ao vivo pesava demais), e nada fica rodando
 * com o menu fechado.
 */
type IconName = ComponentProps<typeof Ionicons>['name'];

/** Cores que as ações usam (vêm da paleta do celular ou da multimídia). */
export interface ActionTheme {
  dark: boolean;
  ink: string;
  sub: string;
  red: string;
  green: string;
  /** Fundo do menu. */
  card: string;
  line: string;
}

export type MessageAction = 'copy' | 'reply' | 'react' | 'forward' | 'edit' | 'delete';

/** Reações rápidas (as mesmas do WhatsApp). */
export const QUICK_REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🙏'];
const MORE_REACTIONS = [
  ...QUICK_REACTIONS,
  '🔥',
  '👏',
  '🎉',
  '😍',
  '🤝',
  '✅',
  '😅',
  '🤔',
  '😎',
  '🙌',
  '💪',
  '😡',
  '🥲',
  '👀',
  '💯',
  '🚚',
  '💰',
  '⭐',
];

export const copyText = (text: string) => {
  void Clipboard.setStringAsync(text).catch(() => {});
};

/** Só dá para editar a própria mensagem de texto (como no WhatsApp). */
export const canEdit = (m: SimMessage) => m.out && !m.kind && !!m.text;

/** Texto curto da mensagem (barra "respondendo" e citação). */
export function quoteText(m: SimMessage): { icon?: IconName; text: string } {
  if (m.kind === 'audio') return { icon: 'mic', text: `Mensagem de voz (${m.text})` };
  const p = previewOf(m);
  return { icon: p.icon as IconName | undefined, text: p.text };
}

/* ---------------- Arrastar para responder ---------------- */

/**
 * Envolve um balão: arrastar de lado (própria → esquerda, da outra pessoa → direita) puxa o
 * balão e mostra a setinha de responder; passando de `limit`, ao soltar, responde.
 * Movimento vertical continua sendo da rolagem.
 */
export function SwipeReply({
  out,
  px,
  color,
  onReply,
  children,
}: {
  out: boolean;
  px: (n: number) => number;
  color: string;
  onReply: () => void;
  children: ReactNode;
}) {
  const x = useRef(new Animated.Value(0)).current;
  const limit = px(56);
  const max = px(84);
  const reply = useRef(onReply);
  reply.current = onReply;
  const armed = useRef(false);
  const pan = useMemo(() => {
    const dir = out ? -1 : 1;
    const back = () => {
      armed.current = false;
      Animated.spring(x, {
        toValue: 0,
        damping: 18,
        stiffness: 260,
        useNativeDriver: nativeDriver,
      }).start();
    };
    return PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => g.dx * dir > 10 && Math.abs(g.dx) > Math.abs(g.dy) * 2,
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_, g) => {
        const d = Math.max(0, g.dx * dir);
        // Resistência depois do ponto: anda cada vez menos.
        const v = d < limit ? d : limit + (max - limit) * (1 - Math.exp(-(d - limit) / max));
        armed.current = d >= limit;
        x.setValue(v * dir);
      },
      onPanResponderRelease: () => {
        if (armed.current) reply.current();
        back();
      },
      onPanResponderTerminate: back,
    });
  }, [out, x, limit, max]);
  const iconSize = px(30);
  return (
    // Web (Preview): arrastar com o mouse não seleciona o texto do balão.
    <View
      {...pan.panHandlers}
      style={Platform.OS === 'web' ? ({ userSelect: 'none' } as object) : null}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          styles.replyIcon,
          {
            width: iconSize,
            height: iconSize,
            borderRadius: iconSize / 2,
            marginTop: -iconSize / 2,
            backgroundColor: 'rgba(127,127,127,0.18)',
            [out ? 'right' : 'left']: px(6),
            opacity: x.interpolate({
              inputRange: out ? [-limit, -limit * 0.3, 0] : [0, limit * 0.3, limit],
              outputRange: out ? [1, 0, 0] : [0, 0, 1],
              extrapolate: 'clamp',
            }),
            transform: [
              {
                scale: x.interpolate({
                  inputRange: out ? [-limit, 0] : [0, limit],
                  outputRange: out ? [1, 0.5] : [0.5, 1],
                  extrapolate: 'clamp',
                }),
              },
            ],
          },
        ]}
      >
        <Ionicons name="arrow-undo" size={iconSize * 0.56} color={color} />
      </Animated.View>
      <Animated.View style={{ transform: [{ translateX: x }] }}>{children}</Animated.View>
    </View>
  );
}

/* ---------------- Entrada e saída dos balões ---------------- */

/**
 * Lista com as mensagens que acabaram de sair ainda presentes (marcadas `leaving`) até a
 * animação de saída terminar; aí o espaço fecha com uma animação de layout.
 */
export function useLeavingList(messages: SimMessage[]) {
  const prev = useRef<SimMessage[]>(messages);
  const [leaving, setLeaving] = useState<Map<string, { msg: SimMessage; after: string | null }>>(
    () => new Map(),
  );
  useEffect(() => {
    const ids = new Set(messages.map((m) => m.id));
    const gone = prev.current.filter((m) => !ids.has(m.id));
    // Muitas somem de uma vez (troca de conversa, limpar): sem animação.
    if (gone.length && gone.length <= 3)
      setLeaving((cur) => {
        const next = new Map(cur);
        for (const m of gone) {
          const i = prev.current.indexOf(m);
          next.set(m.id, { msg: m, after: i > 0 ? (prev.current[i - 1]?.id ?? null) : null });
        }
        return next;
      });
    prev.current = messages;
  }, [messages]);
  const list = useMemo(() => {
    if (!leaving.size) return messages.map((m) => ({ msg: m, leaving: false }));
    const out: { msg: SimMessage; leaving: boolean }[] = [];
    const place = (after: string | null) => {
      for (const [, v] of leaving) if (v.after === after) out.push({ msg: v.msg, leaving: true });
    };
    place(null);
    for (const m of messages) {
      out.push({ msg: m, leaving: false });
      place(m.id);
    }
    return out;
  }, [messages, leaving]);
  const done = (id: string) => {
    LayoutAnimation.configureNext(
      LayoutAnimation.create(220, LayoutAnimation.Types.easeInEaseOut, 'opacity'),
    );
    setLeaving((cur) => {
      const next = new Map(cur);
      next.delete(id);
      return next;
    });
  };
  return { list, done };
}

/** Balão que entra (sobe do rodapé) ou sai (encolhe e some). */
export function MessageMotion({
  enter,
  leaving,
  out,
  px,
  onGone,
  children,
}: {
  enter: boolean;
  leaving: boolean;
  out: boolean;
  px: (n: number) => number;
  onGone: () => void;
  children: ReactNode;
}) {
  const v = useRef(new Animated.Value(enter ? 0 : 1)).current;
  const gone = useRef(onGone);
  gone.current = onGone;
  useEffect(() => {
    if (!enter) return;
    Animated.spring(v, {
      toValue: 1,
      damping: 20,
      stiffness: 240,
      mass: 0.8,
      useNativeDriver: nativeDriver,
    }).start();
  }, [enter, v]);
  useEffect(() => {
    if (!leaving) return;
    Animated.timing(v, {
      toValue: 0,
      duration: 200,
      easing: Easing.in(Easing.quad),
      useNativeDriver: nativeDriver,
    }).start(() => gone.current());
  }, [leaving, v]);
  return (
    <Animated.View
      style={{
        opacity: v.interpolate({ inputRange: [0, 0.35, 1], outputRange: [0, 1, 1] }),
        transform: [
          {
            translateY: v.interpolate({
              inputRange: [0, 1],
              outputRange: [leaving ? 0 : px(40), 0],
            }),
          },
          {
            translateX: v.interpolate({
              inputRange: [0, 1],
              outputRange: [out ? px(10) : -px(10), 0],
            }),
          },
          { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.86, 1] }) },
        ],
      }}
    >
      {children}
    </Animated.View>
  );
}

/* ---------------- Citação e reações no balão ---------------- */

/** Mensagem citada dentro do balão (resposta). */
export function QuoteInBubble({
  quote,
  px,
  sub,
  accent,
  dark,
}: {
  quote: { from: string; text: string };
  px: (n: number) => number;
  sub: string;
  accent: string;
  dark: boolean;
}) {
  const r = px(8);
  return (
    <View
      style={{
        flexDirection: 'row',
        borderRadius: r,
        overflow: 'hidden',
        backgroundColor: dark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.05)',
        marginBottom: px(2),
        minWidth: px(140),
      }}
    >
      <View style={{ width: px(4), backgroundColor: accent }} />
      <View style={{ paddingHorizontal: px(8), paddingVertical: px(5), flexShrink: 1 }}>
        <RNText
          numberOfLines={1}
          style={{ fontFamily: FONT.displaySemibold, fontSize: px(14), color: accent }}
        >
          {quote.from || 'Você'}
        </RNText>
        <RNText
          numberOfLines={2}
          style={{ fontFamily: FONT.displayRegular, fontSize: px(14), color: sub }}
        >
          {quote.text}
        </RNText>
      </View>
    </View>
  );
}

/**
 * Um emoji pequeno. O Safari do iPhone (Preview, com a tela reduzida por `zoom`) às vezes não
 * desenhava emojis em letra pequena (só o coração aparecia): o emoji é desenhado grande e
 * reduzido por transformação, que o Safari sempre desenha.
 */
function SmallEmoji({ e, size }: { e: string; size: number }) {
  const big = size * 2;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <RNText
        style={{
          width: big,
          fontSize: big * 0.8,
          lineHeight: big,
          textAlign: 'center',
          color: '#000000',
          transform: [{ scale: 0.5 }],
        }}
      >
        {e}
      </RNText>
    </View>
  );
}

/** Reações (emojis) na borda de baixo do balão. */
export function ReactionChip({
  reactions,
  px,
  out,
  bg,
  line,
}: {
  reactions: string[];
  px: (n: number) => number;
  out: boolean;
  bg: string;
  line: string;
}) {
  const uniq = [...new Set(reactions)].slice(0, 3);
  const size = px(18);
  return (
    <View
      style={{
        alignSelf: out ? 'flex-end' : 'flex-start',
        marginTop: -px(6),
        marginHorizontal: px(10),
        flexDirection: 'row',
        alignItems: 'center',
        gap: px(1),
        paddingHorizontal: px(5),
        height: px(26),
        borderRadius: px(13),
        backgroundColor: bg,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: line,
      }}
    >
      {uniq.map((e) => (
        <SmallEmoji key={e} e={e} size={size} />
      ))}
      {reactions.length > 1 && (
        <RNText
          style={{
            fontSize: px(12),
            fontFamily: FONT.displayMedium,
            color: '#8696A0',
            marginLeft: px(2),
          }}
        >
          {reactions.length}
        </RNText>
      )}
    </View>
  );
}

/* ---------------- Barra "respondendo" / "editando" ---------------- */

/** Faixa em cima do campo de texto: a quem está respondendo (ou a mensagem em edição). */
export function ReplyBar({
  T,
  px,
  title,
  msg,
  accent,
  editing,
  onClose,
}: {
  T: ActionTheme;
  px: (n: number) => number;
  title: string;
  msg: SimMessage;
  accent: string;
  editing?: boolean;
  onClose: () => void;
}) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, {
      toValue: 1,
      duration: 220,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: nativeDriver,
    }).start();
  }, [v]);
  const q = quoteText(msg);
  return (
    <Animated.View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: px(12),
        paddingRight: px(12),
        opacity: v,
        transform: [
          { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [px(16), 0] }) },
        ],
      }}
    >
      <View
        style={{
          width: px(4),
          alignSelf: 'stretch',
          backgroundColor: accent,
          borderTopRightRadius: px(2),
          borderBottomRightRadius: px(2),
        }}
      />
      <View style={{ flex: 1, paddingVertical: px(8), gap: px(2) }}>
        <RNText
          numberOfLines={1}
          style={{ fontFamily: FONT.displaySemibold, fontSize: px(16), color: accent }}
        >
          {editing ? 'Editar mensagem' : title}
        </RNText>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: px(4) }}>
          {q.icon && <Ionicons name={q.icon} size={px(16)} color={T.ink} />}
          <RNText
            numberOfLines={1}
            style={{ flex: 1, fontFamily: FONT.displayRegular, fontSize: px(16), color: T.ink }}
          >
            {q.text}
          </RNText>
        </View>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={editing ? 'Cancelar edição' : 'Cancelar resposta'}
        onPress={onClose}
        hitSlop={px(10)}
      >
        <Ionicons name="close-circle-outline" size={px(30)} color={T.ink} />
      </Pressable>
    </Animated.View>
  );
}

/* ---------------- Menu ao segurar ---------------- */

const ACTIONS: { k: MessageAction; label: string; icon: IconName }[] = [
  { k: 'copy', label: 'Copiar', icon: 'copy-outline' },
  { k: 'reply', label: 'Responder', icon: 'arrow-undo-outline' },
  { k: 'react', label: 'Reagir', icon: 'happy-outline' },
  { k: 'forward', label: 'Encaminhar', icon: 'arrow-redo-outline' },
  { k: 'edit', label: 'Editar', icon: 'pencil-outline' },
  { k: 'delete', label: 'Apagar', icon: 'trash-outline' },
];

/** Onde está a mensagem segurada, relativo à área da conversa (a mesma do menu). */
export interface MenuAnchor {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Mede a linha da mensagem em relação à área da conversa e devolve o retângulo (ou null se
 * não der para medir). Leve: uma medida só, na hora de segurar.
 */
export function measureAnchor(
  node: ComponentRef<typeof View> | null,
  root: ComponentRef<typeof View> | null,
  done: (a: MenuAnchor | null) => void,
) {
  if (!node || !root) return done(null);
  try {
    node.measureLayout(
      root as never,
      (x, y, w, h) => done({ x, y, w, h }),
      () => done(null),
    );
  } catch {
    done(null);
  }
}

/**
 * Menu da mensagem segurada (pedido de 01/12/2026, segunda rodada): a mensagem **não sai do
 * lugar nem muda de tamanho**. O fundo só escurece, a mensagem continua por cima no mesmo
 * ponto, as reações ficam em cima dela e as opções embaixo; quando não cabem embaixo, vão
 * para cima e, se nem assim couberem, para o lado. Nada fica fora da tela.
 *
 * Leve: sem desfoque nem foto da tela, só um véu escuro e animação de opacidade/escala no
 * driver nativo. `preview` é a linha da mensagem (largura inteira), desenhada em `anchor`.
 */
export function MessageMenu({
  T,
  px,
  msg,
  preview,
  anchor,
  bubbleMax = 0.65,
  safe,
  onClose,
  onAction,
  onReact,
}: {
  T: ActionTheme;
  px: (n: number) => number;
  msg: SimMessage;
  preview: ReactNode;
  anchor: MenuAnchor | null;
  /** Fração máxima da linha que o balão ocupa (o resto é espaço livre ao lado). */
  bubbleMax?: number;
  /** Faixas que o menu não deve cobrir: cabeçalho (top) e barra de digitar (bottom). */
  safe?: { top: number; bottom: number };
  onClose: () => void;
  onAction: (k: MessageAction) => void;
  onReact: (emoji: string) => void;
}) {
  const [more, setMore] = useState(false);
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, {
      toValue: 1,
      duration: 200,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: nativeDriver,
    }).start();
  }, [v]);
  const closing = useRef(false);
  const close = () => {
    if (closing.current) return;
    closing.current = true;
    Animated.timing(v, {
      toValue: 0,
      duration: 150,
      easing: Easing.in(Easing.quad),
      useNativeDriver: nativeDriver,
    }).start(() => onClose());
  };
  const pick = (k: MessageAction) => {
    if (k === 'react') return setMore(true);
    onAction(k);
    close();
  };
  const actions = ACTIONS.filter((a) =>
    a.k === 'edit' ? canEdit(msg) : a.k === 'copy' ? !!msg.text && msg.kind !== 'audio' : true,
  );
  const rowH = px(50);
  const R = px(16);
  const pad = px(10);
  const gap = px(8);
  const reactH = px(54);
  const reactW = px(8) * 2 + QUICK_REACTIONS.length * px(42) + px(36) + px(2) * 6;
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  // Tamanhos das opções (calculados, sem medir: nada pula de lugar ao abrir).
  const hasDelete = actions.some((a) => a.k === 'delete');
  const list = {
    w: px(250),
    h: actions.length * rowH + px(12) + (hasDelete ? px(9) : 0),
  };
  // Barra compacta (ícone e nome lado a lado numa fileira só), para quando a lista não cabe.
  const barItems = actions.filter((a) => a.k !== 'react');
  const bar = { w: barItems.length * px(70) + px(12), h: px(66) };
  const grid = { w: px(300), h: Math.ceil(MORE_REACTIONS.length / 6) * px(46) + px(20) };

  // Posições: tudo entre o cabeçalho e a barra de digitar (`safe`), sem cobrir nenhum dos
  // dois, a não ser que não haja outro jeito.
  let place: {
    react: { left: number; top: number };
    menu: { left: number; top: number };
    fit: number;
    menuFit: number;
    compact: boolean;
  } | null = null;
  if (box) {
    const W = box.w;
    const H = box.h;
    const T0 = Math.min(H / 2, (safe?.top ?? 0) + pad);
    const B0 = Math.max(H / 2, H - (safe?.bottom ?? 0) - pad);
    // Sem medida (não deveria acontecer): mensagem no meio da tela.
    const r = anchor ?? { x: 0, y: (H - px(60)) / 2, w: W, h: px(60) };
    const side = msg.out ? 'right' : 'left';
    const edgeX = (w: number) => {
      const inner = px(12);
      const x = side === 'right' ? r.x + r.w - inner - w : r.x + inner;
      return Math.min(Math.max(pad, x), Math.max(pad, W - pad - w));
    };
    const fit = Math.min(1, (W - pad * 2) / reactW);
    const rh = reactH * fit;
    const rw = reactW * fit;
    const top0 = Math.max(T0, r.y);
    const bottom0 = Math.min(B0, r.y + r.h);
    // Reações: em cima da mensagem; sem espaço, embaixo; sem espaço, no alto da área.
    let reactTop: number;
    let reactBelow = false;
    if (top0 - gap - rh >= T0) reactTop = top0 - gap - rh;
    else if (bottom0 + gap + rh <= B0) {
      reactTop = bottom0 + gap;
      reactBelow = true;
    } else reactTop = T0;
    const below = (reactBelow ? reactTop + rh : bottom0) + gap;
    const aboveEnd = (reactBelow ? top0 : reactTop) - gap;
    const tryPlace = (w: number, h: number) =>
      below + h <= B0 ? below : aboveEnd - h >= T0 ? aboveEnd - h : null;
    const fitW = (w: number) => Math.min(1, (W - pad * 2) / w);
    let compact = false;
    let menuFit = 1;
    let menuTop: number | null;
    let menuLeft: number;
    if (more) {
      menuFit = fitW(grid.w);
      menuTop = tryPlace(grid.w * menuFit, grid.h * menuFit) ?? B0 - grid.h * menuFit;
      menuLeft = edgeX(grid.w * menuFit);
    } else {
      // 1) Lista embaixo ou em cima.
      menuTop = tryPlace(list.w, list.h);
      menuLeft = edgeX(list.w);
      // 2) Ao lado do balão (o balão ocupa no máximo `bubbleMax` da linha).
      if (menuTop === null) {
        const bubbleW = r.w * bubbleMax;
        const room =
          side === 'right' ? r.x + r.w - bubbleW - gap - pad : W - pad - (r.x + bubbleW + gap);
        const sideFit = Math.min(1, room / list.w, (B0 - T0) / list.h);
        if (sideFit >= 0.62) {
          menuFit = sideFit;
          const w = list.w * sideFit;
          const h = list.h * sideFit;
          menuLeft =
            side === 'right' ? Math.max(pad, r.x + r.w - bubbleW - gap - w) : r.x + bubbleW + gap;
          menuTop = Math.min(Math.max(T0, top0), B0 - h);
        }
      }
      // 3) Barra compacta embaixo ou em cima; 4) se nada couber, a barra no pé da área.
      if (menuTop === null) {
        compact = true;
        menuFit = fitW(bar.w);
        const w = bar.w * menuFit;
        const h = bar.h * menuFit;
        menuTop = tryPlace(w, h) ?? B0 - h;
        menuLeft = edgeX(w);
      }
    }
    place = {
      react: { left: edgeX(rw), top: reactTop },
      menu: { left: menuLeft, top: menuTop },
      fit,
      menuFit,
      compact,
    };
  }
  const pop = (origin: 'top' | 'bottom') => ({
    opacity: place ? v : 0,
    transform: [
      {
        translateY: v.interpolate({
          inputRange: [0, 1],
          outputRange: [origin === 'top' ? -px(8) : px(8), 0],
        }),
      },
      { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) },
    ],
  });

  return (
    <View
      style={StyleSheet.absoluteFill}
      onLayout={(e) => {
        const { width: w, height: h } = e.nativeEvent.layout;
        setBox((cur) => (cur && cur.w === w && cur.h === h ? cur : { w, h }));
      }}
    >
      {/* Só um véu escuro (tocar nele fecha). */}
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: v }]}>
        <Pressable
          accessibilityLabel="Fechar menu"
          onPress={close}
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: T.dark ? 'rgba(0,0,0,0.62)' : 'rgba(11,20,26,0.5)' },
          ]}
        />
      </Animated.View>
      {/* A mensagem, no mesmo lugar e do mesmo tamanho. */}
      {anchor && (
        <View
          pointerEvents="none"
          style={{ position: 'absolute', left: anchor.x, top: anchor.y, width: anchor.w }}
        >
          {preview}
        </View>
      )}
      {/* Reações rápidas */}
      <Animated.View
        style={[
          styles.reactRow,
          {
            position: 'absolute',
            left: place?.react.left ?? 0,
            top: place?.react.top ?? 0,
            width: reactW,
            backgroundColor: T.card,
            borderRadius: px(30),
            paddingHorizontal: px(8),
            height: reactH,
            gap: px(2),
          },
          pop('bottom'),
          place && place.fit < 1
            ? { transform: [{ scale: place.fit }], transformOrigin: 'left top' }
            : null,
        ]}
      >
        {QUICK_REACTIONS.map((e) => (
          <Touchable
            key={e}
            accessibilityRole="button"
            accessibilityLabel={`Reagir com ${e}`}
            onPress={() => {
              onReact(e);
              close();
            }}
            scaleTo={0.8}
            style={[styles.center, { width: px(42), height: px(42) }]}
          >
            <RNText style={{ fontSize: px(28) }}>{e}</RNText>
          </Touchable>
        ))}
        <Touchable
          accessibilityRole="button"
          accessibilityLabel="Mais reações"
          onPress={() => setMore((m) => !m)}
          scaleTo={0.85}
          style={[
            styles.center,
            {
              width: px(36),
              height: px(36),
              borderRadius: px(18),
              backgroundColor: T.dark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.06)',
            },
          ]}
        >
          <Ionicons name={more ? 'close' : 'add'} size={px(24)} color={T.sub} />
        </Touchable>
      </Animated.View>
      {/* Opções (ou todas as reações) */}
      <Animated.View
        style={[
          {
            position: 'absolute',
            left: place?.menu.left ?? 0,
            top: place?.menu.top ?? 0,
          },
          pop('top'),
          place && place.menuFit < 1
            ? { transform: [{ scale: place.menuFit }], transformOrigin: 'left top' }
            : null,
        ]}
      >
        {more ? (
          <View
            style={{
              width: px(300),
              backgroundColor: T.card,
              borderRadius: R,
              padding: px(10),
              flexDirection: 'row',
              flexWrap: 'wrap',
            }}
          >
            {MORE_REACTIONS.map((e) => (
              <Touchable
                key={e}
                accessibilityRole="button"
                accessibilityLabel={`Reagir com ${e}`}
                onPress={() => {
                  onReact(e);
                  close();
                }}
                scaleTo={0.8}
                style={[styles.center, { width: px(46.6), height: px(46) }]}
              >
                <RNText style={{ fontSize: px(28) }}>{e}</RNText>
              </Touchable>
            ))}
          </View>
        ) : place?.compact ? (
          <View
            style={{
              width: bar.w,
              height: bar.h,
              backgroundColor: T.card,
              borderRadius: R,
              flexDirection: 'row',
              alignItems: 'center',
              paddingHorizontal: px(6),
            }}
          >
            {barItems.map((a) => {
              const red = a.k === 'delete';
              return (
                <Pressable
                  key={a.k}
                  accessibilityRole="button"
                  accessibilityLabel={a.label}
                  onPress={() => pick(a.k)}
                  style={({ pressed }) => [
                    styles.center,
                    {
                      width: px(70),
                      height: px(58),
                      borderRadius: px(12),
                      gap: px(4),
                      backgroundColor: pressed
                        ? T.dark
                          ? 'rgba(255,255,255,0.08)'
                          : 'rgba(0,0,0,0.05)'
                        : 'transparent',
                    },
                  ]}
                >
                  <Ionicons name={a.icon} size={px(22)} color={red ? T.red : T.ink} />
                  <RNText
                    numberOfLines={1}
                    style={{
                      fontFamily: FONT.displayRegular,
                      fontSize: px(12),
                      color: red ? T.red : T.ink,
                    }}
                  >
                    {a.label}
                  </RNText>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <View
            style={{
              width: px(250),
              backgroundColor: T.card,
              borderRadius: R,
              overflow: 'hidden',
              paddingVertical: px(6),
            }}
          >
            {actions.map((a) => {
              const red = a.k === 'delete';
              return (
                <View key={a.k}>
                  {red && (
                    <View
                      style={{
                        height: StyleSheet.hairlineWidth,
                        backgroundColor: T.line,
                        marginVertical: px(4),
                      }}
                    />
                  )}
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={a.label}
                    onPress={() => pick(a.k)}
                    style={({ pressed }) => [
                      styles.action,
                      {
                        height: rowH,
                        paddingHorizontal: px(16),
                        gap: px(14),
                        backgroundColor: pressed
                          ? T.dark
                            ? 'rgba(255,255,255,0.08)'
                            : 'rgba(0,0,0,0.05)'
                          : 'transparent',
                      },
                    ]}
                  >
                    <Ionicons name={a.icon} size={px(22)} color={red ? T.red : T.ink} />
                    <RNText
                      style={{
                        fontFamily: FONT.displayRegular,
                        fontSize: px(17),
                        color: red ? T.red : T.ink,
                      }}
                    >
                      {a.label}
                    </RNText>
                  </Pressable>
                </View>
              );
            })}
          </View>
        )}
      </Animated.View>
    </View>
  );
}

/* ---------------- Apagar e encaminhar ---------------- */

/** Pergunta de apagar: para todos (só as próprias) ou só para mim. */
export function DeleteSheet({
  T,
  px,
  msg,
  onPick,
  onClose,
}: {
  T: ActionTheme;
  px: (n: number) => number;
  msg: SimMessage;
  onPick: (everyone: boolean) => void;
  onClose: () => void;
}) {
  const opts: { label: string; everyone: boolean | null; red?: boolean }[] = [
    ...(msg.out ? [{ label: 'Apagar para todos', everyone: true, red: true }] : []),
    { label: 'Apagar para mim', everyone: false, red: true },
    { label: 'Cancelar', everyone: null },
  ];
  return (
    <Sheet T={T} px={px} onClose={onClose} title="Apagar mensagem?">
      {opts.map((o) => (
        <Pressable
          key={o.label}
          accessibilityRole="button"
          accessibilityLabel={o.label}
          onPress={() => {
            if (o.everyone !== null) onPick(o.everyone);
            onClose();
          }}
          style={({ pressed }) => [
            styles.center,
            {
              height: px(56),
              borderTopWidth: StyleSheet.hairlineWidth,
              borderTopColor: T.line,
              backgroundColor: pressed ? 'rgba(127,127,127,0.12)' : 'transparent',
            },
          ]}
        >
          <RNText
            style={{
              fontFamily: o.red ? FONT.displayMedium : FONT.displayRegular,
              fontSize: px(18),
              color: o.red ? T.red : T.ink,
            }}
          >
            {o.label}
          </RNText>
        </Pressable>
      ))}
    </Sheet>
  );
}

/** Conversa que pode receber o encaminhamento. */
export interface ForwardTarget {
  id: string;
  name: string;
  photo?: string;
  group?: boolean;
  /** Linha de baixo (recado ou integrantes do grupo). */
  sub?: string;
}

/** Foto do perfil (ou a silhueta padrão do WhatsApp). */
function TargetAvatar({ T, size, t }: { T: ActionTheme; size: number; t: ForwardTarget }) {
  if (t.photo)
    return (
      <Image
        source={{ uri: t.photo }}
        accessibilityIgnoresInvertColors
        style={{ width: size, height: size, borderRadius: size / 2 }}
      />
    );
  const bg = t.group ? (T.dark ? '#0B3A36' : '#CBF2EE') : T.dark ? '#103B4F' : '#CAECFA';
  const ink = t.group ? (T.dark ? '#6FD1C5' : '#048479') : T.dark ? '#8ACDEA' : '#3D9BD1';
  return (
    <View
      style={[
        styles.center,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: bg },
      ]}
    >
      <Ionicons name={t.group ? 'people' : 'person'} size={size * 0.5} color={ink} />
    </View>
  );
}

const FW_TEXT = {
  title: 'Encaminhar para',
  cancel: 'Cancelar',
  empty: 'Nenhuma conversa encontrada.',
};

const normName = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

/**
 * "Encaminhar para" no visual do WhatsApp (pedido de 01/12/2026): Cancelar e título no
 * alto, busca, "Conversas recentes" com foto e nome e o círculo de seleção à direita. Com
 * alguém escolhido, sobe a barra de baixo com os nomes, o campo "Adicionar mensagem" (vai
 * logo depois do encaminhamento) e o botão verde de enviar.
 *
 * Celular: folha que sobe de baixo até perto do topo. Multimídia: cartão alto no meio.
 */
export function ForwardSheet({
  T,
  px,
  chats,
  phone,
  onSend,
  onClose,
}: {
  T: ActionTheme;
  px: (n: number) => number;
  chats: ForwardTarget[];
  /** Celular em pé: folha de baixo para cima. */
  phone?: boolean;
  onSend: (ids: string[], note: string) => void;
  onClose: () => void;
}) {
  const [picked, setPicked] = useState<string[]>([]);
  const [q, setQ] = useState('');
  const [note, setNote] = useState('');
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const v = useRef(new Animated.Value(0)).current;
  const closing = useRef(false);
  useEffect(() => {
    Animated.timing(v, {
      toValue: 1,
      duration: 320,
      easing: Easing.bezier(0.2, 0.9, 0.25, 1),
      useNativeDriver: nativeDriver,
    }).start();
  }, [v]);
  const close = (then?: () => void) => {
    if (closing.current) return;
    closing.current = true;
    Animated.timing(v, {
      toValue: 0,
      duration: 220,
      easing: Easing.in(Easing.quad),
      useNativeDriver: nativeDriver,
    }).start(() => {
      then?.();
      onClose();
    });
  };
  const toggle = (id: string) =>
    setPicked((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
  const list = q ? chats.filter((c) => normName(c.name).includes(normName(q))) : chats;
  const names = picked
    .map((id) => chats.find((c) => c.id === id)?.name)
    .filter(Boolean)
    .join(', ');
  const send = () => {
    if (!picked.length) return;
    const ids = picked;
    const extra = note.trim();
    close(() => onSend(ids, extra));
  };
  const green = T.green;
  const field = T.dark ? '#2A2B2B' : '#F0F0F0';
  const bgSheet = T.dark ? '#121313' : '#FFFFFF';
  const inputStyle = {
    flex: 1,
    fontFamily: FONT.displayRegular,
    fontSize: px(17),
    color: T.ink,
    paddingVertical: 0,
    ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : null),
  } as object;

  const sheetH = box ? (phone ? box.h - px(56) : Math.min(box.h - px(32), px(640))) : 0;
  const sheetW = box ? (phone ? box.w : Math.min(box.w - px(32), px(460))) : 0;

  return (
    <View
      style={StyleSheet.absoluteFill}
      onLayout={(e) => {
        const { width: w, height: h } = e.nativeEvent.layout;
        setBox((cur) => (cur && cur.w === w && cur.h === h ? cur : { w, h }));
      }}
    >
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: v }]}>
        <Pressable
          accessibilityLabel="Fechar"
          onPress={() => close()}
          style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.4)' }]}
        />
      </Animated.View>
      {box && (
        <Animated.View
          style={{
            position: 'absolute',
            left: (box.w - sheetW) / 2,
            width: sheetW,
            height: sheetH,
            ...(phone ? { bottom: 0 } : { top: (box.h - sheetH) / 2 }),
            backgroundColor: bgSheet,
            borderRadius: px(phone ? 14 : 20),
            ...(phone ? { borderBottomLeftRadius: 0, borderBottomRightRadius: 0 } : null),
            overflow: 'hidden',
            opacity: phone ? 1 : v,
            transform: phone
              ? [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [sheetH, 0] }) }]
              : [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) }],
          }}
        >
          {/* Alça, Cancelar e título */}
          {phone && (
            <View
              style={{
                alignSelf: 'center',
                width: px(36),
                height: px(5),
                borderRadius: px(3),
                marginTop: px(6),
                backgroundColor: T.dark ? '#3A3B3B' : '#D1D1D6',
              }}
            />
          )}
          <View style={{ height: px(52), justifyContent: 'center' }}>
            <RNText
              style={{
                fontFamily: FONT.displaySemibold,
                fontSize: px(17),
                color: T.ink,
                textAlign: 'center',
              }}
            >
              {FW_TEXT.title}
            </RNText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cancelar"
              onPress={() => close()}
              hitSlop={px(10)}
              style={{
                position: 'absolute',
                left: px(16),
                top: 0,
                bottom: 0,
                justifyContent: 'center',
              }}
            >
              <RNText style={{ fontFamily: FONT.displayRegular, fontSize: px(17), color: T.ink }}>
                {FW_TEXT.cancel}
              </RNText>
            </Pressable>
          </View>
          {/* Busca */}
          <View
            style={{
              marginHorizontal: px(16),
              height: px(38),
              borderRadius: px(19),
              backgroundColor: field,
              flexDirection: 'row',
              alignItems: 'center',
              paddingHorizontal: px(12),
              gap: px(8),
            }}
          >
            <Ionicons name="search" size={px(18)} color={T.sub} />
            <TextInput
              value={q}
              onChangeText={setQ}
              placeholder="Pesquisar"
              placeholderTextColor={T.sub}
              style={inputStyle}
            />
          </View>
          <RNText
            style={{
              fontFamily: FONT.displaySemibold,
              fontSize: px(15),
              color: T.sub,
              paddingHorizontal: px(16),
              paddingTop: px(18),
              paddingBottom: px(6),
            }}
          >
            {q ? 'Resultados' : 'Conversas recentes'}
          </RNText>
          <ScrollView
            showsHorizontalScrollIndicator={false}
            style={{ flex: 1 }}
            contentContainerStyle={{ paddingBottom: px(12) }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {list.map((c, i) => {
              const on = picked.includes(c.id);
              return (
                <Pressable
                  key={c.id}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={c.name}
                  onPress={() => toggle(c.id)}
                  style={({ pressed }) => [
                    styles.action,
                    {
                      paddingLeft: px(16),
                      backgroundColor: pressed ? 'rgba(127,127,127,0.12)' : 'transparent',
                    },
                  ]}
                >
                  <TargetAvatar T={T} size={px(44)} t={c} />
                  <View
                    style={[
                      styles.action,
                      {
                        flex: 1,
                        marginLeft: px(12),
                        paddingRight: px(16),
                        minHeight: px(62),
                        borderBottomWidth: i < list.length - 1 ? StyleSheet.hairlineWidth : 0,
                        borderBottomColor: T.line,
                        gap: px(10),
                      },
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <RNText
                        numberOfLines={1}
                        style={{ fontFamily: FONT.displayMedium, fontSize: px(17), color: T.ink }}
                      >
                        {c.name}
                      </RNText>
                      {!!c.sub && (
                        <RNText
                          numberOfLines={1}
                          style={{
                            fontFamily: FONT.displayRegular,
                            fontSize: px(14),
                            color: T.sub,
                          }}
                        >
                          {c.sub}
                        </RNText>
                      )}
                    </View>
                    <View
                      style={[
                        styles.center,
                        {
                          width: px(24),
                          height: px(24),
                          borderRadius: px(12),
                          borderWidth: on ? 0 : px(1.5),
                          borderColor: T.dark ? '#5A5B5B' : '#C7C7CC',
                          backgroundColor: on ? green : 'transparent',
                        },
                      ]}
                    >
                      {on && <Ionicons name="checkmark" size={px(16)} color="#FFFFFF" />}
                    </View>
                  </View>
                </Pressable>
              );
            })}
            {!list.length && (
              <RNText
                style={{
                  fontFamily: FONT.displayRegular,
                  fontSize: px(15),
                  color: T.sub,
                  textAlign: 'center',
                  marginTop: px(24),
                }}
              >
                {FW_TEXT.empty}
              </RNText>
            )}
          </ScrollView>
          {/* Barra de envio: aparece com alguém escolhido. */}
          {picked.length > 0 && (
            <View
              style={{
                borderTopWidth: StyleSheet.hairlineWidth,
                borderTopColor: T.line,
                backgroundColor: T.dark ? '#1A1B1B' : '#F7F7F7',
                paddingHorizontal: px(14),
                paddingTop: px(10),
                paddingBottom: px(phone ? 26 : 12),
                gap: px(8),
              }}
            >
              <View style={[styles.action, { gap: px(10) }]}>
                <View
                  style={{
                    flex: 1,
                    minHeight: px(40),
                    borderRadius: px(20),
                    backgroundColor: T.dark ? '#2A2B2B' : '#FFFFFF',
                    borderWidth: StyleSheet.hairlineWidth,
                    borderColor: T.line,
                    paddingHorizontal: px(14),
                    justifyContent: 'center',
                  }}
                >
                  <TextInput
                    value={note}
                    onChangeText={setNote}
                    placeholder="Adicionar mensagem"
                    placeholderTextColor={T.sub}
                    onSubmitEditing={send}
                    style={inputStyle}
                  />
                </View>
                <Touchable
                  accessibilityRole="button"
                  accessibilityLabel="Enviar"
                  onPress={send}
                  scaleTo={0.9}
                  style={[
                    styles.center,
                    { width: px(40), height: px(40), borderRadius: px(20), backgroundColor: green },
                  ]}
                >
                  <Ionicons
                    name="send"
                    size={px(18)}
                    color="#FFFFFF"
                    style={{ marginLeft: px(2) }}
                  />
                </Touchable>
              </View>
              <RNText
                numberOfLines={1}
                style={{ fontFamily: FONT.displayRegular, fontSize: px(14), color: T.sub }}
              >
                {names}
              </RNText>
            </View>
          )}
        </Animated.View>
      )}
    </View>
  );
}

function Sheet({
  T,
  px,
  title,
  tall,
  onClose,
  children,
}: {
  T: ActionTheme;
  px: (n: number) => number;
  title: string;
  tall?: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(v, {
      toValue: 1,
      damping: 20,
      stiffness: 260,
      useNativeDriver: nativeDriver,
    }).start();
  }, [v]);
  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: v }]}>
        <Pressable
          accessibilityLabel="Fechar"
          onPress={onClose}
          style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.35)' }]}
        />
      </Animated.View>
      <View pointerEvents="box-none" style={[styles.menuWrap, { padding: px(20) }]}>
        <Animated.View
          style={{
            width: px(tall ? 360 : 320),
            maxWidth: '100%',
            backgroundColor: T.card,
            borderRadius: px(20),
            overflow: 'hidden',
            opacity: v,
            transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) }],
          }}
        >
          <RNText
            style={{
              fontFamily: FONT.displaySemibold,
              fontSize: px(18),
              color: T.ink,
              textAlign: 'center',
              paddingVertical: px(16),
            }}
          >
            {title}
          </RNText>
          {children}
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  replyIcon: {
    position: 'absolute',
    top: '50%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuWrap: { ...StyleSheet.absoluteFill, justifyContent: 'center' },
  reactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  action: { flexDirection: 'row', alignItems: 'center' },
});
