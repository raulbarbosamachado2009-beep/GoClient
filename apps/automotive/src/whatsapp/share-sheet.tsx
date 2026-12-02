import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { usePhone, useSystemInsets } from '../layout/form-factor';
import { FONT } from '../theme';
import { appleEase } from '../ui/motion';
import { Portal } from '../ui/portal';
import { Touchable } from '../ui/primitives';
import { Avatar, Icon, norm, Text, u, usePalette } from './sim/phone-kit';

// Animações no thread nativo (no navegador o React Native Web anima em JS de qualquer jeito).
const NATIVE = Platform.OS !== 'web';

/**
 * "Enviar para" do WhatsApp (prints do usuário, 27/11/2026). Componente reutilizável: serve
 * ao recibo do Kyte e a qualquer outra coisa que se mande para contatos do WhatsApp (ex.:
 * compartilhar a localização no Mapa). Quem usa passa os contatos (`share-targets.ts`
 * monta as listas), a miniatura e o que fazer no "Enviar". Sobe de baixo para cima com
 * "×", o título, "Novo grupo", a busca e as seções "Contatos frequentes" e "Conversas
 * recentes", cada contato com o círculo de seleção (vira o ✓ verde). Com alguém escolhido,
 * aparece embaixo a miniatura do que vai, "Adicione uma mensagem…", os nomes e "Enviar".
 * Na multimídia é o mesmo cartão, centrado e com largura de folha.
 */
export type ShareTarget = { id: string; name: string; sub?: string; group?: boolean };

export function SendToSheet({
  title = 'Enviar para',
  frequent,
  recent,
  single,
  thumb,
  onSend,
  onClose,
}: {
  /** Título da folha (padrão "Enviar para"). */
  title?: string;
  frequent: ShareTarget[];
  recent: ShareTarget[];
  /** Só um destinatário (o WhatsApp de verdade no app abre uma conversa por vez). */
  single?: boolean;
  /** Miniatura do que vai ser enviado (ex.: o recibo, o mapa). */
  thumb?: React.ReactNode;
  onSend: (ids: string[], caption: string) => void;
  onClose: () => void;
}) {
  const P = usePalette();
  const phone = usePhone();
  const insets = useSystemInsets();
  const { height } = useWindowDimensions();
  const [picked, setPicked] = useState<string[]>([]);
  const [query, setQuery] = useState('');
  const [caption, setCaption] = useState('');
  // Altura da área (a folha vai do topo dela até o fim, com altura explícita). A folha só
  // aparece depois de medida a área, para a animação de entrada começar do lugar certo.
  const [areaH, setAreaH] = useState(0);
  // Altura da barra de envio: é o espaço que a lista deixa no fim quando ela aparece.
  const [barH, setBarH] = useState(0);
  const v = useRef(new Animated.Value(0)).current;
  const bar = useRef(new Animated.Value(0)).current;
  const closing = useRef(false);

  const ready = areaH > 0;
  useEffect(() => {
    if (!ready) return;
    Animated.timing(v, {
      toValue: 1,
      duration: 380,
      easing: appleEase,
      useNativeDriver: NATIVE,
    }).start();
  }, [ready, v]);
  const any = picked.length > 0;
  useEffect(() => {
    Animated.spring(bar, {
      toValue: any ? 1 : 0,
      damping: 24,
      stiffness: 280,
      useNativeDriver: NATIVE,
    }).start();
  }, [any, bar]);

  // Fecha uma vez só (toques repetidos no "×", no fundo ou no "Enviar" não reabrem a saída).
  const close = (then?: () => void) => {
    if (closing.current) return;
    closing.current = true;
    v.stopAnimation();
    Animated.timing(v, {
      toValue: 0,
      duration: 260,
      easing: appleEase,
      useNativeDriver: NATIVE,
    }).start(() => {
      onClose();
      then?.();
    });
  };

  const toggle = (id: string) =>
    setPicked((cur) =>
      cur.includes(id) ? cur.filter((x) => x !== id) : single ? [id] : [...cur, id],
    );
  const q = norm(query.trim());
  const match = (t: ShareTarget) => !q || norm(`${t.name} ${t.sub ?? ''}`).includes(q);
  const all = useMemo(() => [...frequent, ...recent], [frequent, recent]);
  const names = picked
    .map((id) => all.find((t) => t.id === id)?.name)
    .filter(Boolean)
    .join(', ');

  const sheetBg = P.dark ? '#1C1D1D' : '#F2F2F7';
  const card = P.dark ? '#262727' : '#FFFFFF';
  const line = P.dark ? '#333434' : '#E5E5EA';
  // Multimídia: cartão solto, com os quatro cantos arredondados e a mesma folga em volta.
  // Celular: sobe até perto da câmera e encosta embaixo, como as folhas do iOS.
  const top = phone ? insets.top + u(10) : u(18);
  const bottomGap = phone ? 0 : u(18);
  const sheetH = Math.max(0, areaH - top - bottomGap);
  const travel = sheetH || height;
  // Fim da lista: com a barra de envio, para logo acima dela; sem ela, só uma folga.
  const endPad = any ? barH + u(16) : (phone ? insets.bottom : 0) + u(24);

  const section = (title: string, list: ShareTarget[]) => {
    const shown = list.filter(match);
    if (!shown.length) return null;
    return (
      <View key={title}>
        <Text pt={20} weight="semibold" color={P.sub} style={styles.section}>
          {title}
        </Text>
        <View style={[styles.card, { backgroundColor: card }]}>
          {shown.map((t, i) => {
            const on = picked.includes(t.id);
            return (
              <Pressable
                key={t.id}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                accessibilityLabel={t.name}
                onPress={() => toggle(t.id)}
                style={({ pressed }) => [
                  styles.row,
                  pressed && { backgroundColor: P.dark ? '#2E2F2F' : '#ECECEC' },
                ]}
              >
                <Avatar P={P} pt={40} group={t.group} />
                <View
                  style={[
                    styles.rowBody,
                    {
                      borderBottomWidth: i === shown.length - 1 ? 0 : StyleSheet.hairlineWidth,
                      borderBottomColor: line,
                    },
                  ]}
                >
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text pt={17} color={P.ink} lines={1}>
                      {t.name}
                    </Text>
                    {!!t.sub && (
                      <Text pt={14} color={P.sub} lines={1}>
                        {t.sub}
                      </Text>
                    )}
                  </View>
                  <View
                    style={[
                      styles.check,
                      on
                        ? { backgroundColor: P.green, borderColor: P.green }
                        : { borderColor: P.dark ? '#5A5B5B' : '#C7C7CC' },
                    ]}
                  >
                    {on && <Icon name="checkmark" pt={16} color="#FFFFFF" />}
                  </View>
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>
    );
  };

  return (
    // Na camada de cima da tela (Portal): o escuro cobre tudo, até a barra lateral e a de
    // abas, e a folha fica dentro da moldura da tela.
    <Portal>
      <View style={StyleSheet.absoluteFill} onLayout={(e) => setAreaH(e.nativeEvent.layout.height)}>
        <Animated.View
          style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.4)', opacity: v }]}
        >
          <Pressable
            accessibilityLabel="Fechar"
            onPress={() => close()}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
        {ready && (
          <Animated.View
            style={[
              styles.sheet,
              {
                top,
                height: sheetH,
                backgroundColor: sheetBg,
                width: phone ? '100%' : u(520),
                borderBottomLeftRadius: phone ? 0 : u(30),
                borderBottomRightRadius: phone ? 0 : u(30),
                alignSelf: 'center',
                transform: [
                  { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [travel, 0] }) },
                ],
              },
            ]}
          >
            <View style={styles.head}>
              <Touchable
                accessibilityRole="button"
                accessibilityLabel="Fechar"
                onPress={() => close()}
                scaleTo={0.9}
                style={[styles.round, { backgroundColor: card }]}
              >
                <Icon name="close" pt={26} color={P.ink} />
              </Touchable>
              <Text pt={20} weight="semibold" color={P.ink} style={{ flex: 1 }}>
                {title}
              </Text>
              <View style={[styles.pill, { backgroundColor: card }]}>
                <Text pt={17} weight="medium" color={P.ink}>
                  Novo grupo
                </Text>
              </View>
            </View>
            <View style={[styles.search, { backgroundColor: P.dark ? '#3A3B3B' : '#E3E3E8' }]}>
              <Icon name="search" pt={19} color={P.sub} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Pesquisar"
                placeholderTextColor={P.sub}
                accessibilityLabel="Pesquisar"
                style={[styles.input, { color: P.ink }]}
              />
            </View>
            <ScrollView
              showsHorizontalScrollIndicator={false}
              style={{ flex: 1 }}
              contentContainerStyle={{ paddingBottom: endPad }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {section('Contatos frequentes', frequent)}
              {section('Conversas recentes', recent)}
            </ScrollView>

            {/* Barra de envio: sobe quando há alguém escolhido. */}
            <Animated.View
              pointerEvents={any ? 'auto' : 'none'}
              onLayout={(e) => setBarH(e.nativeEvent.layout.height)}
              style={[
                styles.bar,
                {
                  backgroundColor: P.dark ? '#2C2D2D' : '#FFFFFF',
                  borderTopColor: line,
                  paddingBottom: (phone ? Math.max(insets.bottom, u(14)) : u(14)) + u(4),
                  opacity: bar,
                  transform: [
                    {
                      translateY: bar.interpolate({
                        inputRange: [0, 1],
                        outputRange: [barH || u(200), 0],
                      }),
                    },
                  ],
                },
              ]}
            >
              <View style={{ flexDirection: 'row', gap: u(10) }}>
                {thumb ? <View style={styles.thumb}>{thumb}</View> : null}
                <View style={[styles.caption, { backgroundColor: P.dark ? '#1C1D1D' : '#F2F2F7' }]}>
                  <TextInput
                    value={caption}
                    onChangeText={setCaption}
                    placeholder="Adicione uma mensagem…"
                    placeholderTextColor={P.sub}
                    multiline
                    accessibilityLabel="Mensagem"
                    style={[styles.input, { color: P.ink, height: '100%' }]}
                  />
                </View>
              </View>
              <View style={styles.sendRow}>
                <Text pt={17} color={P.ink} lines={1} style={{ flex: 1 }}>
                  {names}
                </Text>
                <Touchable
                  accessibilityRole="button"
                  accessibilityLabel="Enviar"
                  onPress={() => {
                    const ids = picked;
                    const text = caption.trim();
                    close(() => onSend(ids, text));
                  }}
                  scaleTo={0.92}
                >
                  <Text pt={20} weight="semibold" color={P.green}>
                    Enviar
                  </Text>
                </Touchable>
              </View>
            </Animated.View>
          </Animated.View>
        )}
      </View>
    </Portal>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute',
    borderTopLeftRadius: u(30),
    borderTopRightRadius: u(30),
    overflow: 'hidden',
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: u(14),
    paddingHorizontal: u(16),
    paddingTop: u(16),
    paddingBottom: u(12),
  },
  round: {
    width: u(46),
    height: u(46),
    borderRadius: u(23),
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: {
    height: u(46),
    paddingHorizontal: u(18),
    borderRadius: u(23),
    alignItems: 'center',
    justifyContent: 'center',
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: u(8),
    height: u(46),
    borderRadius: u(23),
    marginHorizontal: u(16),
    paddingHorizontal: u(14),
    marginBottom: u(8),
  },
  input: {
    flex: 1,
    minWidth: 0,
    fontFamily: FONT.displayRegular,
    fontSize: u(17),
    paddingVertical: 0,
    outlineStyle: 'none',
  } as object,
  section: { marginHorizontal: u(36), marginTop: u(18), marginBottom: u(8) },
  card: { marginHorizontal: u(16), borderRadius: u(26), overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', paddingLeft: u(16), gap: u(14) },
  rowBody: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: u(60),
    paddingRight: u(18),
    gap: u(10),
  },
  check: {
    width: u(26),
    height: u(26),
    borderRadius: u(13),
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: u(14),
    paddingHorizontal: u(16),
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: u(12),
  },
  thumb: { width: u(72), height: u(72), borderRadius: u(10), overflow: 'hidden' },
  caption: {
    flex: 1,
    height: u(72),
    borderRadius: u(16),
    paddingHorizontal: u(14),
    paddingVertical: u(10),
  },
  sendRow: { flexDirection: 'row', alignItems: 'center', gap: u(12) },
});
