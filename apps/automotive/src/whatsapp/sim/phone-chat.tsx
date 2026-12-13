import { type ComponentRef, type ReactNode, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Pressable,
  Text as RNText,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { miniBottom, useDevice } from '../../layout/device';
import { useSystemInsets } from '../../layout/form-factor';
import { usePrototype } from '../../prototype/state';
import { FONT } from '../../theme';
import { Blur, Touchable } from '../../ui/primitives';
import { AttachBody, AttachMenu, showsText } from './attach';
import type { SimChat, SimContact, SimMessage } from './data';
import {
  type ActionTheme,
  copyText,
  DeleteSheet,
  ForwardSheet,
  type ForwardTarget,
  type MenuAnchor,
  MessageMenu,
  MessageMotion,
  measureAnchor,
  QuoteInBubble,
  ReactionChip,
  ReplyBar,
  SwipeReply,
  useLeavingList,
} from './msg-actions';
import type { AttachKind } from './outbox';
import { Avatar, Icon, type IconName, type Palette, Text, u } from './phone-kit';
import { QuickReplies } from './quick-replies';
import { SAMPLE_GROUPS, type StickerGroup, type StickerItem, StickerPanel } from './stickers';
import { RecordingStrip, useVoiceRecorder, type VoiceClip } from './voice';
import { Wallpaper } from './wallpaper';

/**
 * Conversa aberta do WhatsApp simulado (celular), copiada do WhatsApp do iPhone (prints e
 * vídeo do usuário, 27/11/2026):
 *
 * - Papel de parede: as imagens enviadas pelo usuário (escura e clara), em `wallpaper.tsx`.
 * - Cabeçalho de vidro: botão redondo de voltar, foto, nome e "toque para mostrar os dados do
 *   contato"; à direita, a pílula com o telefone. As mensagens passam por baixo dele.
 * - Balões com "rabinho" na última mensagem de cada sequência, hora e confirmações dentro do
 *   balão, separador "Hoje" e a faixa "Mensagens não lidas: N".
 * - Rodapé: "+", campo com o ícone de figurinha, câmera e o microfone verde. Ao digitar, a
 *   câmera some e o microfone vira o botão de enviar.
 * - Enviar: o balão sobe do campo para o fim da conversa; o relógio vira ✓ e depois ✓✓.
 *
 * - Segurar uma mensagem abre o menu (Copiar, Responder, Reagir, Encaminhar, Editar, Apagar)
 *   com o fundo desfocado; arrastar de lado responde (01/12/2026, ver `msg-actions.tsx`).
 *
 * Sem chamada de vídeo (decisão anterior do usuário). No Preview, dados fictícios; no app
 * instalado, as conversas reais do WhatsApp Web (ver `live/store.ts`).
 */

/** Cor do nome de quem respondeu/foi citado (as próprias ficam no verde). */
export const QUOTE_INK = '#9B87F5';

export type SendStatus = 'sending' | 'sent' | 'delivered' | 'read';

/** Cores da conversa, além da paleta: vidro, papel de parede e faixas. */
function chatColors(P: Palette) {
  return P.dark
    ? {
        wall: '#0B0B0B',
        glass: 'rgba(30,31,31,0.72)',
        glassLine: 'rgba(255,255,255,0.08)',
        head: 'rgba(11,11,11,0.55)',
        bar: '#0B0B0B',
        field: '#232424',
        pill: 'rgba(29,31,31,0.92)',
        pillInk: '#C9CDCF',
        band: 'rgba(255,255,255,0.06)',
        bandInk: '#C9CDCF',
        time: 'rgba(255,255,255,0.6)',
        timeOut: 'rgba(255,255,255,0.6)',
      }
    : {
        wall: '#EFEAE2',
        glass: 'rgba(255,255,255,0.78)',
        glassLine: 'rgba(0,0,0,0.06)',
        head: 'rgba(246,246,246,0.6)',
        bar: '#F6F6F6',
        field: '#FFFFFF',
        pill: 'rgba(255,255,255,0.92)',
        pillInk: '#54656F',
        band: 'rgba(255,255,255,0.55)',
        bandInk: '#54656F',
        time: 'rgba(0,0,0,0.45)',
        timeOut: 'rgba(0,0,0,0.45)',
      };
}

/* ---------------- Vidro ---------------- */

/** Botão redondo (ou pílula) de vidro do iOS 26 sobre a conversa. */
export function Glass({
  P,
  children,
  label,
  onPress,
  width,
}: {
  P: Palette;
  children: React.ReactNode;
  label: string;
  onPress?: () => void;
  width?: number;
}) {
  const C = chatColors(P);
  const h = u(44);
  return (
    <Touchable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      scaleTo={0.9}
      style={{
        width: width ?? h,
        height: h,
        borderRadius: h / 2,
        overflow: 'hidden',
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: C.glassLine,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: u(22),
      }}
    >
      <Blur radius={24} tint={P.dark ? 'dark' : 'light'} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: C.glass }]} />
      {children}
    </Touchable>
  );
}

/* ---------------- Conversa ---------------- */

export function ChatScreen({
  P,
  contact,
  chat,
  blocked,
  unreadFrom,
  statusOf,
  onBack,
  onProfile,
  onCall,
  onSend,
  onAttach,
  onVoice,
  onSticker,
  liveStickers,
  onReact,
  onDelete,
  onEdit,
  onForward,
  forwardTo,
}: {
  P: Palette;
  contact: SimContact;
  chat: SimChat;
  blocked: boolean;
  /** Quantas mensagens estavam por ler ao abrir (faixa "Mensagens não lidas: N"). */
  unreadFrom: number;
  /** Situação das mensagens enviadas agora (relógio → ✓ → ✓✓). */
  statusOf: (id: string) => SendStatus;
  onBack: () => void;
  onProfile: () => void;
  /** Ligação de voz (o WhatsApp Web não liga: no app instalado fica sem o botão). */
  onCall?: () => void;
  /** Envia (com a mensagem que está respondendo, se houver). */
  onSend: (text: string, replyTo?: SimMessage) => void;
  /** Opção do mini menu do "+" (manda um anexo de exemplo). */
  onAttach: (kind: AttachKind) => void;
  /** Mensagem de voz gravada no microfone. */
  onVoice: (clip: VoiceClip) => void;
  /** Manda uma figurinha escolhida no painel. */
  onSticker: (s: StickerItem) => void;
  /** App instalado: figurinhas de verdade (lidas do WhatsApp Web) e o pedido para lê-las. */
  liveStickers?: {
    groups: StickerGroup[];
    recent: StickerItem[];
    favorites: StickerItem[];
    loading: boolean;
    load: () => void;
  };
  onReact: (msg: SimMessage, emoji: string) => void;
  onDelete: (msg: SimMessage, everyone: boolean) => void;
  onEdit: (msg: SimMessage, text: string) => void;
  onForward: (msg: SimMessage, chatIds: string[], note: string) => void;
  /** Conversas para onde dá para encaminhar. */
  forwardTo: ForwardTarget[];
}) {
  const C = chatColors(P);
  const T: ActionTheme = {
    dark: P.dark,
    ink: P.ink,
    sub: P.sub,
    red: P.red,
    green: P.green,
    card: P.dark ? '#232424' : '#FFFFFF',
    line: P.line,
  };
  const root = useRef<ComponentRef<typeof View>>(null);
  const [menuFor, setMenuFor] = useState<SimMessage | null>(null);
  const [anchor, setAnchor] = useState<MenuAnchor | null>(null);
  const [replying, setReplying] = useState<SimMessage | null>(null);
  const [editing, setEditing] = useState<SimMessage | null>(null);
  const [deleting, setDeleting] = useState<SimMessage | null>(null);
  const [forwarding, setForwarding] = useState<SimMessage | null>(null);
  const { list, done } = useLeavingList(chat.messages);
  const nameOf = (m: SimMessage) => (m.out ? 'Você' : (m.from ?? contact.name));
  const [attach, setAttach] = useState(false);
  const insets = useSystemInsets();
  // Dentro da conversa o menu de baixo some (pedido de 13/12/2026) e a barra de mensagem
  // desce até a borda; ao voltar para a lista de conversas, o menu volta.
  const [, setFocused] = useState(false);
  const { setImmersive } = usePrototype();
  useEffect(() => {
    setImmersive(true);
    return () => setImmersive(false);
  }, [setImmersive]);
  const baseBottom = Math.max(insets.bottom, u(20)) + u(6);
  // Painel de figurinhas: ocupa o lugar do teclado e empurra o campo para cima.
  const [panel, setPanel] = useState(false);
  const panelH = u(330);
  const [favs, setFavs] = useState<StickerItem[]>([]);
  const [recent, setRecent] = useState<StickerItem[]>([]);
  const composerBottom = panel ? panelH + u(6) : baseBottom;
  // Altura real da barra (mensagens rápidas + campo de várias linhas): as mensagens param acima dela.
  const [composerH, setComposerH] = useState(0);
  const listBottom = Math.max(composerH, composerBottom + u(100)) + u(10);
  // Cabeçalho logo abaixo da ilha pequena (não do espaço reservado para a ilha média).
  const headTop = Math.min(insets.top, u(miniBottom(useDevice()) + 6));
  const [text, setText] = useState('');
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const count = chat.messages.length;
  const opened = useRef(false);
  // Abre no fim da conversa; uma mensagem nova rola com animação, como no WhatsApp.
  useEffect(() => {
    const animated = opened.current;
    opened.current = true;
    if (count >= 0) requestAnimationFrame(() => scroll.current?.scrollToEnd({ animated }));
  }, [count]);
  // As mensagens que já existiam ao abrir (ou a primeira leva, quando a conversa chega do
  // WhatsApp Web) não animam; só as que chegam depois.
  const known = useRef(new Set(chat.messages.map((m) => m.id))).current;
  if (!known.size && chat.messages.length) for (const m of chat.messages) known.add(m.id);

  const send = () => {
    const t = text.trim();
    if (!t || blocked) return;
    if (editing) {
      if (t !== editing.text) onEdit(editing, t);
      setEditing(null);
    } else onSend(t, replying ?? undefined);
    setReplying(null);
    setText('');
  };
  const reply = (m: SimMessage) => {
    setEditing(null);
    setReplying(m);
  };
  const act = (m: SimMessage, k: string) => {
    if (k === 'copy') copyText(m.text);
    else if (k === 'reply') reply(m);
    else if (k === 'edit') {
      setReplying(null);
      setEditing(m);
      setText(m.text);
    } else if (k === 'delete') setDeleting(m);
    else if (k === 'forward') setForwarding(m);
  };
  const bar = replying ?? editing;
  const typing = text.trim().length > 0;
  const headH = headTop + u(60);
  const firstUnread = unreadFrom > 0 ? Math.max(0, count - unreadFrom) : -1;

  return (
    <View ref={root} collapsable={false} style={{ flex: 1, backgroundColor: C.wall }}>
      <Wallpaper dark={P.dark} />
      <ScrollView
        showsHorizontalScrollIndicator={false}
        ref={scroll}
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingTop: headH + u(6),
          paddingBottom: listBottom,
          paddingHorizontal: u(10),
        }}
        showsVerticalScrollIndicator={false}
      >
        {list.map(({ msg: m, leaving }, i) => {
          const prev = list[i - 1]?.msg;
          const next = list[i + 1]?.msg;
          const newDay = !prev || prev.day !== m.day;
          const band = i === firstUnread;
          // iOS: o rabinho fica na última mensagem de cada sequência do mesmo lado.
          const tail = !next || next.out !== m.out || next.day !== m.day || i + 1 === firstUnread;
          const first = newDay || band || !prev || prev.out !== m.out;
          const bubble = (
            <Bubble
              P={P}
              msg={m}
              tail={tail}
              first={first}
              group={!!contact.members}
              status={m.out ? (m.status ?? (known.has(m.id) ? 'read' : statusOf(m.id))) : undefined}
            />
          );
          return (
            <View key={m.id}>
              {newDay && (
                <View style={[styles.day, { backgroundColor: C.pill }]}>
                  <Text pt={12} weight="semibold" color={C.pillInk}>
                    {m.day}
                  </Text>
                </View>
              )}
              {band && (
                <View style={[styles.band, { backgroundColor: C.band }]}>
                  <Text pt={14} weight="semibold" color={C.bandInk}>
                    {`Mensagens não lidas: ${unreadFrom}`}
                  </Text>
                </View>
              )}
              <MessageMotion
                enter={!known.has(m.id)}
                leaving={leaving}
                out={m.out}
                px={u}
                onGone={() => done(m.id)}
              >
                <SwipeReply out={m.out} px={u} color={P.ink} onReply={() => !blocked && reply(m)}>
                  <Pressable
                    accessibilityHint="Segure para ver as opções"
                    onLongPress={(e) =>
                      !m.deleted &&
                      measureAnchor(
                        e.currentTarget as unknown as ComponentRef<typeof View>,
                        root.current,
                        (a) => {
                          setAnchor(a);
                          setMenuFor(m);
                        },
                      )
                    }
                    delayLongPress={320}
                  >
                    {bubble}
                  </Pressable>
                </SwipeReply>
                {!!m.reactions?.length && (
                  <ReactionChip
                    reactions={m.reactions}
                    px={u}
                    out={m.out}
                    bg={P.dark ? '#232424' : '#FFFFFF'}
                    line={P.line}
                  />
                )}
              </MessageMotion>
            </View>
          );
        })}
        {blocked && (
          <View style={[styles.day, { backgroundColor: C.pill, marginTop: u(10) }]}>
            <Text pt={13} color={C.pillInk}>
              Você bloqueou este contato.
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Cabeçalho de vidro (as mensagens passam por baixo). */}
      <View style={[styles.head, { height: headH, paddingTop: headTop }]}>
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Blur radius={20} tint={P.dark ? 'dark' : 'light'} />
          <View style={[StyleSheet.absoluteFill, { backgroundColor: C.head }]} />
        </View>
        <Glass P={P} label="Voltar" onPress={onBack}>
          <Icon name="chevron-back" pt={24} color={P.ink} />
        </Glass>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dados do contato"
          onPress={onProfile}
          style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: u(9) }}
        >
          <Avatar P={P} pt={36} group={!!contact.members} uri={contact.photo} />
          <View style={{ flex: 1 }}>
            <Text pt={17} weight="semibold" color={P.ink} lines={1}>
              {contact.name}
            </Text>
            <Text pt={12} color={P.sub} lines={1}>
              {contact.members
                ? contact.members.join(', ')
                : 'toque para mostrar os dados do contato'}
            </Text>
          </View>
        </Pressable>
        {onCall && (
          <Glass P={P} label="Ligação de voz" onPress={onCall} width={u(60)}>
            <Icon name="call-outline" pt={23} color={P.ink} />
          </Glass>
        )}
      </View>

      <Composer
        P={P}
        text={text}
        typing={typing}
        blocked={blocked}
        bottom={composerBottom}
        onChange={setText}
        onSend={send}
        onAttach={() => !blocked && setAttach(true)}
        onCamera={() => !blocked && onAttach('photo')}
        onSticker={() => {
          setPanel((p) => !p);
          if (!panel) liveStickers?.load();
        }}
        onVoice={onVoice}
        onFocusChange={setFocused}
        onHeight={setComposerH}
        above={
          bar ? (
            <ReplyBar
              key={bar.id + (editing ? 'e' : 'r')}
              T={T}
              px={u}
              title={nameOf(bar)}
              msg={bar}
              accent={bar.out ? P.green : QUOTE_INK}
              editing={!!editing}
              onClose={() => {
                if (editing) setText('');
                setReplying(null);
                setEditing(null);
              }}
            />
          ) : null
        }
      />
      {panel && (
        <StickerPanel
          P={P}
          height={panelH}
          bottomInset={Math.max(insets.bottom, u(14))}
          groups={liveStickers ? liveStickers.groups : SAMPLE_GROUPS}
          recent={liveStickers ? liveStickers.recent : recent}
          favorites={liveStickers ? liveStickers.favorites : favs}
          loading={liveStickers?.loading}
          onPick={(st) => {
            onSticker(st);
            setRecent((cur) => [st, ...cur.filter((x) => x.id !== st.id)].slice(0, 24));
            setPanel(false);
          }}
          onFavorite={(st) =>
            setFavs((cur) =>
              cur.some((x) => x.id === st.id) ? cur.filter((x) => x.id !== st.id) : [st, ...cur],
            )
          }
          onClose={() => setPanel(false)}
        />
      )}
      {attach && (
        <AttachMenu
          C={P}
          px={u}
          left={u(10)}
          bottom={composerBottom + u(52)}
          onPick={onAttach}
          onClose={() => setAttach(false)}
        />
      )}
      {menuFor && (
        <MessageMenu
          T={T}
          px={u}
          msg={menuFor}
          anchor={anchor}
          bubbleMax={0.9}
          safe={{ top: headH, bottom: listBottom }}
          preview={
            <Bubble
              P={P}
              msg={menuFor}
              tail
              first
              group={!!contact.members}
              status={menuFor.out ? (menuFor.status ?? 'read') : undefined}
            />
          }
          onClose={() => setMenuFor(null)}
          onAction={(k) => act(menuFor, k)}
          onReact={(e) => onReact(menuFor, e)}
        />
      )}
      {deleting && (
        <DeleteSheet
          T={T}
          px={u}
          msg={deleting}
          onPick={(everyone) => onDelete(deleting, everyone)}
          onClose={() => setDeleting(null)}
        />
      )}
      {forwarding && (
        <ForwardSheet
          T={T}
          px={u}
          chats={forwardTo}
          phone
          onSend={(ids, note) => onForward(forwarding, ids, note)}
          onClose={() => setForwarding(null)}
        />
      )}
    </View>
  );
}

/* ---------------- Rodapé ---------------- */

function Composer({
  P,
  text,
  typing,
  blocked,
  bottom,
  onChange,
  onSend,
  onAttach,
  onCamera,
  onSticker,
  onVoice,
  onFocusChange,
  onHeight,
  above,
}: {
  P: Palette;
  text: string;
  typing: boolean;
  blocked: boolean;
  bottom: number;
  onChange: (t: string) => void;
  onSend: () => void;
  onAttach: () => void;
  /** Câmera ao lado do campo: manda uma foto (no Preview, a de exemplo). */
  onCamera: () => void;
  /** Abre o painel de figurinhas. */
  onSticker: () => void;
  onVoice: (clip: VoiceClip) => void;
  onFocusChange: (focused: boolean) => void;
  onHeight: (h: number) => void;
  /** Faixa em cima do campo ("respondendo" ou "editando"). */
  above?: ReactNode;
}) {
  const C = chatColors(P);
  // Mensagem de voz: tocar no microfone grava; lixeira descarta, a seta manda a bolha de áudio.
  const voice = useVoiceRecorder();
  const [inputH, setInputH] = useState(u(36));
  // 0 = parado (câmera + microfone); 1 = digitando (sem câmera, botão de enviar).
  const v = useRef(new Animated.Value(typing ? 1 : 0)).current;
  useEffect(() => {
    Animated.spring(v, {
      toValue: typing ? 1 : 0,
      damping: 20,
      stiffness: 320,
      useNativeDriver: false,
    }).start();
  }, [typing, v]);
  const cam = u(40);
  const wrap = (row: ReactNode) => (
    <View
      onLayout={(e) => onHeight(e.nativeEvent.layout.height)}
      style={[styles.composerWrap, { paddingBottom: bottom, backgroundColor: C.bar }]}
    >
      {!blocked && !voice.recording && !above && (
        <View style={{ paddingTop: u(6), paddingBottom: u(2) }}>
          <QuickReplies
            onPick={onChange}
            size={u(14)}
            height={u(30)}
            gap={u(6)}
            pad={u(10)}
            bg={C.field}
            ink={P.ink}
            border={P.dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'}
          />
        </View>
      )}
      {above}
      <View style={styles.composer}>{row}</View>
    </View>
  );
  if (voice.recording)
    return wrap(
      <>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Descartar áudio"
          onPress={voice.cancel}
          style={styles.side}
        >
          <Icon name="trash-outline" pt={26} color={P.ink} />
        </Pressable>
        <View style={[styles.field, { backgroundColor: C.field }]}>
          <RecordingStrip
            elapsed={voice.elapsed}
            live={voice.live}
            px={u}
            ink={P.ink}
            sub={P.sub}
            red={P.red}
          />
        </View>
        <Touchable
          accessibilityRole="button"
          accessibilityLabel="Enviar áudio"
          onPress={() => {
            void voice.finish().then((clip) => clip && onVoice(clip));
          }}
          scaleTo={0.88}
          style={[styles.send, styles.center, { backgroundColor: P.green }]}
        >
          <Icon name="send" pt={17} color="#FFFFFF" />
        </Touchable>
      </>,
    );
  return wrap(
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Anexar"
        onPress={onAttach}
        style={styles.side}
      >
        <Icon name="add" pt={30} color={P.ink} />
      </Pressable>
      <View style={[styles.field, { backgroundColor: C.field }]}>
        <TextInput
          value={text}
          onChangeText={onChange}
          editable={!blocked}
          // Várias linhas (até ~5, depois rola por dentro), como no WhatsApp: dá para ver e
          // editar a mensagem inteira. Enviar é pelo botão.
          multiline
          numberOfLines={1}
          onContentSizeChange={(e) =>
            setInputH(Math.min(Math.max(e.nativeEvent.contentSize.height, u(36)), u(22 * 5 + 14)))
          }
          onFocus={() => onFocusChange(true)}
          onBlur={() => onFocusChange(false)}
          selectionColor={P.green}
          accessibilityLabel="Mensagem"
          style={[styles.input, { color: P.ink, height: text ? inputH : u(36) }]}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Figurinhas"
          onPress={() => !blocked && onSticker()}
          style={{ height: u(36), justifyContent: 'center', paddingLeft: u(6) }}
        >
          <Sticker color={P.ink} />
        </Pressable>
      </View>
      {/* A câmera recolhe ao digitar (a largura anda junto, o campo cresce). */}
      <Animated.View
        style={{
          width: v.interpolate({ inputRange: [0, 1], outputRange: [cam, 0] }),
          opacity: v.interpolate({
            inputRange: [0, 0.5],
            outputRange: [1, 0],
            extrapolate: 'clamp',
          }),
          overflow: 'hidden',
          alignItems: 'center',
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Câmera"
          onPress={onCamera}
          style={styles.center}
        >
          <Icon name="camera-outline" pt={26} color={P.ink} />
        </Pressable>
      </Animated.View>
      <Touchable
        accessibilityRole="button"
        accessibilityLabel={typing ? 'Enviar' : 'Mensagem de voz'}
        onPress={typing ? onSend : blocked ? undefined : () => void voice.start()}
        scaleTo={0.88}
        style={styles.send}
      >
        {/* Como no WhatsApp do iPhone: parado, o microfone é só o símbolo; digitando, vira o
            botão verde redondo de enviar. */}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              borderRadius: 999,
              backgroundColor: P.green,
              opacity: v,
              transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) }],
            },
          ]}
        />
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            styles.center,
            {
              opacity: v.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }),
              transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 0.4] }) }],
            },
          ]}
        >
          <Icon name="mic-outline" pt={26} color={P.ink} />
        </Animated.View>
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            styles.center,
            {
              opacity: v,
              transform: [
                { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) },
                { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['-30deg', '0deg'] }) },
              ],
            },
          ]}
        >
          <Icon name="send" pt={17} color="#FFFFFF" />
        </Animated.View>
      </Touchable>
    </>,
  );
}

/** Ícone de figurinha do campo (quadrado arredondado com a ponta dobrada). */
function Sticker({ color }: { color: string }) {
  const s = u(22);
  return (
    <Svg width={s} height={s} viewBox="0 0 24 24" accessibilityLabel="Figurinhas">
      <Path
        d="M8 3h7.5L21 8.5V16a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5zM15.5 3v1.5a4 4 0 0 0 4 4H21"
        stroke={color}
        strokeWidth={1.7}
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}

/* ---------------- Balão ---------------- */

/** Rabinho do balão (lado de fora, embaixo), desenhado para emendar no canto. */
function Tail({ color, out }: { color: string; out: boolean }) {
  const w = u(9);
  const h = u(14);
  return (
    <Svg
      width={w}
      height={h}
      viewBox="0 0 9 14"
      style={[styles.tail, out ? { right: -w + 1 } : { left: -w + 1, transform: [{ scaleX: -1 }] }]}
    >
      <Path d="M0 0 C0 7 2.5 11.5 9 14 L0 14 Z" fill={color} />
    </Svg>
  );
}

const STATUS_ICON: Record<SendStatus, IconName> = {
  sending: 'time-outline',
  sent: 'checkmark',
  delivered: 'checkmark-done',
  read: 'checkmark-done',
};

function Bubble({
  P,
  msg,
  tail,
  first,
  group,
  status,
}: {
  P: Palette;
  msg: SimMessage;
  tail: boolean;
  first: boolean;
  group: boolean;
  status?: SendStatus;
}) {
  const C = chatColors(P);
  const R = u(18);
  const isSticker = msg.kind === 'sticker';
  const bg = isSticker ? 'transparent' : msg.out ? P.out : P.in;
  const small = u(5);
  return (
    <View
      style={{
        alignItems: msg.out ? 'flex-end' : 'flex-start',
        marginTop: first ? u(8) : u(2),
        paddingLeft: msg.out ? u(48) : u(6),
        paddingRight: msg.out ? u(6) : u(48),
      }}
    >
      <View
        style={{
          backgroundColor: bg,
          borderRadius: R,
          borderBottomRightRadius: tail && msg.out ? small : R,
          borderBottomLeftRadius: tail && !msg.out ? small : R,
          paddingLeft: u(12),
          paddingRight: u(10),
          paddingTop: u(6),
          paddingBottom: u(6),
          gap: u(4),
          shadowColor: '#000',
          shadowOpacity: P.dark ? 0 : 0.08,
          shadowRadius: 0.5,
          shadowOffset: { width: 0, height: 1 },
        }}
      >
        {tail && !isSticker && <Tail color={bg} out={msg.out} />}
        {group && !msg.out && msg.from && first && (
          <Text pt={14} weight="semibold" color={P.groupInk}>
            {msg.from}
          </Text>
        )}
        {msg.forwarded && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: u(4) }}>
            <Icon name="arrow-redo" pt={13} color={P.sub} />
            <Text pt={13} color={P.sub} style={{ fontStyle: 'italic' }}>
              Encaminhada
            </Text>
          </View>
        )}
        {msg.quote && (
          <QuoteInBubble
            quote={msg.quote}
            px={u}
            sub={P.sub}
            accent={msg.quote.from === 'Você' ? P.green : QUOTE_INK}
            dark={P.dark}
          />
        )}
        {msg.kind === 'photo' && msg.image ? (
          <Image
            accessibilityLabel="Foto"
            source={{ uri: msg.image }}
            style={{ width: u(230), height: u(170), borderRadius: u(12) }}
            resizeMode="cover"
          />
        ) : (
          msg.kind === 'photo' && (
            <View
              style={[
                styles.center,
                {
                  width: u(230),
                  height: u(150),
                  borderRadius: u(12),
                  backgroundColor: P.dark ? '#2A2B2B' : '#E9EDEF',
                },
              ]}
            >
              <Icon name="image-outline" pt={40} color={P.sub} />
            </View>
          )
        )}
        {msg.kind === 'sticker' &&
          (msg.image ? (
            <Image
              accessibilityLabel="Figurinha"
              source={{ uri: msg.image }}
              style={{ width: u(120), height: u(120) }}
              resizeMode="contain"
            />
          ) : (
            <View
              accessibilityLabel="Figurinha"
              style={[
                styles.center,
                {
                  width: u(110),
                  height: u(110),
                  borderRadius: u(18),
                  backgroundColor: msg.sticker?.bg ?? '#FFF1C9',
                },
              ]}
            >
              <RNText style={{ fontSize: u(60) }}>{msg.sticker?.emoji ?? '🙂'}</RNText>
            </View>
          ))}
        {!!msg.kind && msg.kind !== 'photo' && msg.kind !== 'sticker' && (
          <AttachBody msg={msg} C={P} px={u} />
        )}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'flex-end',
            flexWrap: 'wrap',
            columnGap: u(8),
          }}
        >
          {msg.deleted ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: u(5), flexShrink: 1 }}>
              <Icon name="ban-outline" pt={15} color={P.sub} />
              <Text pt={16} color={P.sub} style={{ fontStyle: 'italic', flexShrink: 1 }}>
                {msg.text}
              </Text>
            </View>
          ) : (
            showsText(msg) && (
              <Text pt={17} color={P.ink} style={{ flexShrink: 1 }}>
                {msg.text}
              </Text>
            )
          )}
          <View style={styles.meta}>
            {msg.edited && (
              <Text pt={11} color={msg.out ? C.timeOut : C.time}>
                Editada
              </Text>
            )}
            <Text pt={11} color={msg.out ? C.timeOut : C.time}>
              {msg.time}
            </Text>
            {status && (
              <Icon
                name={STATUS_ICON[status]}
                pt={status === 'sending' ? 12 : 15}
                color={status === 'read' ? P.tick : msg.out ? C.timeOut : C.time}
              />
            )}
          </View>
        </View>
      </View>
    </View>
  );
}

/** Pausa entre os estados de uma mensagem enviada (simulado): relógio → ✓ → ✓✓. */
export const STATUS_STEPS: { status: SendStatus; after: number }[] = [
  { status: 'sent', after: 650 },
  { status: 'delivered', after: 1500 },
];

/** Entrada/saída de telas do WhatsApp (empilhar/voltar do iPhone). */
export const pushEase = Easing.bezier(0.2, 0.9, 0.25, 1);

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  day: {
    alignSelf: 'center',
    paddingHorizontal: u(10),
    paddingVertical: u(4),
    borderRadius: u(10),
    marginTop: u(10),
    marginBottom: u(2),
  },
  band: {
    marginHorizontal: -u(10),
    marginTop: u(10),
    paddingVertical: u(6),
    alignItems: 'center',
  },
  head: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: u(10),
    paddingHorizontal: u(14),
    overflow: 'hidden',
  },
  composerWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  composer: {
    flexDirection: 'row',
    // Campo de várias linhas cresce para cima; os botões ficam na linha de baixo.
    alignItems: 'flex-end',
    gap: u(10),
    paddingHorizontal: u(12),
    paddingTop: u(7),
  },
  side: { width: u(32), height: u(36), alignItems: 'center', justifyContent: 'center' },
  field: {
    flex: 1,
    minWidth: 0,
    minHeight: u(36),
    borderRadius: u(18),
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingLeft: u(14),
    paddingRight: u(10),
    gap: u(8),
  },
  input: {
    flex: 1,
    minWidth: 0,
    width: '100%',
    fontFamily: FONT.displayRegular,
    fontSize: u(17),
    lineHeight: u(22),
    paddingVertical: u(7),
    maxHeight: u(22 * 5 + 14),
    // Web: sem o contorno azul do navegador.
    outlineStyle: 'none',
  } as object,
  send: {
    width: u(36),
    height: u(36),
    borderRadius: u(18),
    overflow: 'hidden',
  },
  tail: { position: 'absolute', bottom: 0 },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginLeft: 'auto',
    marginBottom: -u(2),
  },
});
