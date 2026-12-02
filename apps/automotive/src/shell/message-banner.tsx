import Ionicons from '@expo/vector-icons/Ionicons';
import { usePathname, useRouter } from 'expo-router';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  type LayoutChangeEvent,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { usePhone, useSystemInsets } from '../layout/form-factor';
import { FONT, layout, nativeDriver, useColors } from '../theme';
import { LIVE_BLUR } from '../ui/blur-target';
import { appleEase } from '../ui/motion';
import { Blur } from '../ui/primitives';
import { type Banner, dismissBanner, setOnWhatsApp, useBanner } from '../whatsapp/notify';
import { requestOpenChat } from '../whatsapp/sim/outbox';
import { usePalette } from '../whatsapp/sim/phone-kit';
import { capturePage } from './page-capture';

/**
 * Aviso de mensagem nova do WhatsApp (pedido de 02/12/2026): retângulo arredondado no alto da
 * tela com a foto de quem mandou, o nome (título) e a mensagem (subtítulo). Desce de cima,
 * fica uns 3 s e sobe de volta saindo da posição em que está. O fundo desfoca o que está
 * atrás. Tocar abre a conversa; arrastar para cima fecha antes.
 *
 * Desfoque: na Web e no iOS é o desfoque do sistema. No Android o desfoque ao vivo está
 * desligado (travava o app, ver ui/blur-target.tsx); ali o aviso tira UMA foto pequena da tela
 * quando aparece e mostra essa foto borrada atrás dele, parada no lugar enquanto ele se move.
 *
 * Só movimento vertical: sem escala (nenhum zoom no app).
 */
type Node = ComponentRef<typeof View>;

const HOLD_MS = 3000;
const IN_MS = 460;
const OUT_MS = 340;
/** Foto da tela para o desfoque no Android (pequena: vai ser borrada). */
const SHOT_W = 240;

export function MessageBanner({ behind }: { behind: () => Node | null }) {
  const current = useBanner();
  const pathname = usePathname();
  const section = pathname.split('/')[1] ?? '';
  useEffect(() => setOnWhatsApp(section === 'whatsapp'), [section]);
  // O aviso que está na tela (continua desenhado enquanto sai, mesmo depois de dispensado).
  const [shown, setShown] = useState<Banner | null>(null);
  useEffect(() => {
    if (current) setShown(current);
  }, [current]);
  if (!shown) return null;
  return (
    <Card
      key={shown.key}
      banner={shown}
      behind={behind}
      onGone={() => setShown((s) => (s?.key === shown.key ? null : s))}
    />
  );
}

function Card({
  banner,
  behind,
  onGone,
}: {
  banner: Banner;
  behind: () => Node | null;
  onGone: () => void;
}) {
  const c = useColors();
  const P = usePalette();
  const phone = usePhone();
  const system = useSystemInsets();
  const router = useRouter();
  const live = useBanner();
  // Celular: pontos do iPhone → unidades da tela (720). Multimídia: grande, para o carro.
  const s = (pt: number) => (phone ? Math.round((pt * 720) / 393) : Math.round(pt * 2.4));
  const pad = s(12);
  const photo = s(38);
  // Bordas concêntricas: o canto do cartão acompanha a foto redonda (raio = folga + raio da foto).
  const radius = pad + photo / 2;
  const top = phone ? system.top + s(6) : layout.gutter + 16;
  const ty = useRef(new Animated.Value(-600)).current;
  const [area, setArea] = useState<{ w: number; h: number } | null>(null);
  const [box, setBox] = useState<{ x: number; y: number } | null>(null);
  const [height, setHeight] = useState(0);
  const leaving = useRef(false);
  const hold = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [shot, setShot] = useState<string | null>(null);

  const leave = () => {
    if (leaving.current) return;
    leaving.current = true;
    if (hold.current) clearTimeout(hold.current);
    dismissBanner(banner.key);
    Animated.timing(ty, {
      toValue: -(top + height + 40),
      duration: OUT_MS,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: nativeDriver,
    }).start(onGone);
  };
  const leaveRef = useRef(leave);
  leaveRef.current = leave;
  const startHold = () => {
    if (hold.current) clearTimeout(hold.current);
    hold.current = setTimeout(() => leaveRef.current(), HOLD_MS);
  };

  // Entra assim que a altura é conhecida: desce de cima até o lugar e espera ~3 s.
  // biome-ignore lint/correctness/useExhaustiveDependencies: só ao medir
  useEffect(() => {
    if (!height) return;
    ty.setValue(-(top + height + 40));
    Animated.timing(ty, {
      toValue: 0,
      duration: IN_MS,
      easing: appleEase,
      useNativeDriver: nativeDriver,
    }).start();
    startHold();
    return () => {
      if (hold.current) clearTimeout(hold.current);
    };
  }, [height > 0]);
  // Outro aviso chegou por cima deste: este sai (o novo entra em seguida).
  // biome-ignore lint/correctness/useExhaustiveDependencies: compara só a chave
  useEffect(() => {
    if (live && live.key !== banner.key && !leaving.current) leaveRef.current();
  }, [live?.key]);

  // Android: uma foto pequena da tela atrás, tirada uma vez (ver o comentário do arquivo).
  const androidBlur = Platform.OS === 'android' && !LIVE_BLUR;
  useEffect(() => {
    if (!androidBlur || !area) return;
    const node = behind();
    if (!node) return;
    let alive = true;
    capturePage(node, SHOT_W, Math.round((SHOT_W * area.h) / area.w))
      .then((uri) => alive && setShot(uri))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [androidBlur, area, behind]);

  // Arrastar para cima fecha; solto no meio, volta para o lugar.
  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 6,
      onPanResponderGrant: () => {
        if (hold.current) clearTimeout(hold.current);
      },
      onPanResponderMove: (_, g) => ty.setValue(g.dy < 0 ? g.dy : g.dy * 0.2),
      onPanResponderRelease: (_, g) => {
        if (g.dy < -24 || g.vy < -0.4) return leaveRef.current();
        Animated.spring(ty, {
          toValue: 0,
          useNativeDriver: nativeDriver,
          bounciness: 0,
          speed: 18,
        }).start();
        startHold();
      },
      onPanResponderTerminate: () => {
        Animated.spring(ty, { toValue: 0, useNativeDriver: nativeDriver, bounciness: 0 }).start();
        startHold();
      },
    }),
  ).current;

  const open = () => {
    leave();
    requestOpenChat(banner.chatId);
    router.push('/whatsapp');
  };

  const dark = c.mode === 'dark';
  const veil = shot
    ? dark
      ? 'rgba(30,30,32,0.62)'
      : 'rgba(250,250,252,0.66)'
    : androidBlur
      ? c.material.fallback
      : dark
        ? 'rgba(30,30,32,0.58)'
        : 'rgba(250,250,252,0.62)';
  const ink = dark ? '#FFFFFF' : '#000000';
  const sub = dark ? 'rgba(235,235,245,0.75)' : 'rgba(60,60,67,0.85)';

  return (
    <View
      pointerEvents="box-none"
      style={[StyleSheet.absoluteFill, styles.layer]}
      onLayout={(e: LayoutChangeEvent) =>
        setArea({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })
      }
    >
      <View
        pointerEvents="box-none"
        style={[
          styles.lane,
          phone
            ? { top, left: s(10), right: s(10) }
            : { top, left: layout.sidebarWidth + layout.gutter, right: layout.gutter },
        ]}
      >
        <Animated.View
          {...pan.panHandlers}
          onLayout={(e: LayoutChangeEvent) => {
            const l = e.nativeEvent.layout;
            setHeight(l.height);
            setBox({ x: l.x, y: l.y });
          }}
          style={[
            styles.card,
            {
              width: phone ? '100%' : 1040,
              borderRadius: radius,
              borderColor: c.material.border,
              transform: [{ translateY: ty }],
            },
            // Ainda medindo: invisível, para não piscar no lugar antes de descer.
            !height && { opacity: 0 },
          ]}
        >
          {shot && area && box && (
            <Animated.Image
              source={{ uri: shot }}
              blurRadius={14}
              style={{
                position: 'absolute',
                width: area.w,
                height: area.h,
                left: -(box.x + (phone ? s(10) : layout.sidebarWidth + layout.gutter)),
                top: -(box.y + top),
                // A foto fica parada na tela enquanto o cartão se move.
                transform: [{ translateY: Animated.multiply(ty, -1) }],
              }}
            />
          )}
          {!androidBlur && <Blur radius={30} tint={c.material.tint} />}
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: veil }]} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Mensagem de ${banner.name}: ${banner.text}. Abrir a conversa`}
            onPress={open}
            style={[styles.row, { padding: pad, gap: s(10) }]}
          >
            {banner.photo ? (
              <Image
                source={{ uri: banner.photo }}
                accessibilityIgnoresInvertColors
                style={{
                  width: photo,
                  height: photo,
                  borderRadius: photo / 2,
                  backgroundColor: P.avatar,
                }}
              />
            ) : (
              <View
                style={[
                  styles.center,
                  {
                    width: photo,
                    height: photo,
                    borderRadius: photo / 2,
                    backgroundColor: banner.group ? P.group : P.avatar,
                  },
                ]}
              >
                <Ionicons
                  name={banner.group ? 'people' : 'person'}
                  size={photo * 0.5}
                  color={banner.group ? P.groupInk : P.avatarInk}
                />
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Text
                numberOfLines={1}
                style={{
                  fontFamily: FONT.displaySemibold,
                  fontSize: s(15),
                  lineHeight: Math.round(s(15) * 1.3),
                  color: ink,
                }}
              >
                {banner.name}
              </Text>
              <Text
                numberOfLines={2}
                style={{
                  fontFamily: FONT.displayRegular,
                  fontSize: s(15),
                  lineHeight: Math.round(s(15) * 1.3),
                  color: sub,
                }}
              >
                {banner.text}
              </Text>
            </View>
          </Pressable>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Por cima das páginas, das barras e das folhas; o Lucas (1000) continua por cima de tudo.
  layer: { zIndex: 900, elevation: 900 },
  lane: { position: 'absolute', alignItems: 'center' },
  card: {
    overflow: 'hidden',
    borderWidth: 1,
    shadowColor: '#000000',
    shadowOpacity: 0.16,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
  },
  row: { flexDirection: 'row', alignItems: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
});
