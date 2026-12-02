import { useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Animated, Image, StyleSheet, View } from 'react-native';
import { usePhone, useSystemInsets } from '../layout/form-factor';
import { layout, spacing, useColors } from '../theme';
import { appleEase } from '../ui/motion';
import { Avatar, Blur, Text, Touchable } from '../ui/primitives';
import { clearWaNotice, useWaNotice, type WaNotice } from '../whatsapp/notify';
import { requestOpenChat } from '../whatsapp/sim/outbox';

/** Quanto tempo o aviso fica parado na tela. */
const HOLD_MS = 3000;
const CAR_W = 760;
const RADIUS = 44;
const PAD = 20;

/**
 * Aviso de mensagem nova do WhatsApp (02/12/2026): cartão arredondado no topo da tela, com a
 * foto de quem mandou, o nome como título e a mensagem embaixo. Desce de cima, fica 3 s e
 * sai subindo. O fundo desfoca o que está atrás (no Android, onde o desfoque ao vivo está
 * desligado, vira o vidro quase opaco dos outros cartões). Tocar abre a conversa.
 */
export function WhatsAppBanner() {
  const notice = useWaNotice();
  if (!notice) return null;
  return <Banner key={notice.key} notice={notice} />;
}

function Banner({ notice }: { notice: WaNotice }) {
  const c = useColors();
  const phone = usePhone();
  const system = useSystemInsets();
  const router = useRouter();
  const top = phone ? system.top + spacing[2] : layout.gutter;
  // Começa acima da tela (altura do cartão + margem) e desce até o lugar.
  const hidden = -(top + 200);
  const y = useRef(new Animated.Value(hidden)).current;
  const leave = useRef<() => void>(() => {});
  useEffect(() => {
    let gone = false;
    const out = () => {
      if (gone) return;
      gone = true;
      Animated.timing(y, {
        toValue: hidden,
        duration: 380,
        easing: appleEase,
        useNativeDriver: true,
      }).start(() => clearWaNotice(notice.key));
    };
    leave.current = out;
    Animated.spring(y, { toValue: 0, damping: 22, stiffness: 220, useNativeDriver: true }).start();
    const t = setTimeout(out, HOLD_MS + 400);
    return () => clearTimeout(t);
  }, [y, hidden, notice.key]);

  const open = () => {
    if (notice.chatId) requestOpenChat(notice.chatId);
    router.push('/whatsapp');
    leave.current();
  };
  const size = phone ? 76 : 88;
  return (
    <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, styles.layer]}>
      <Animated.View
        style={[
          styles.card,
          phone
            ? { top, left: layout.gutter, right: layout.gutter }
            : { top, left: (layout.width - CAR_W) / 2, width: CAR_W },
          { borderColor: c.material.border, transform: [{ translateY: y }] },
        ]}
      >
        <Blur radius={30} tint={c.material.tint} />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: c.material.fallback }]} />
        <Touchable
          accessibilityRole="button"
          accessibilityLabel={`Mensagem de ${notice.name}: ${notice.text}. Abrir a conversa`}
          onPress={open}
          scaleTo={0.98}
          style={styles.row}
        >
          {notice.photo ? (
            <Image
              source={{ uri: notice.photo }}
              style={{ width: size, height: size, borderRadius: size / 2 }}
            />
          ) : (
            <Avatar name={notice.name} size={size} radius={size / 2} />
          )}
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text
              variant="headline"
              numberOfLines={1}
              style={phone ? { fontSize: 30, lineHeight: 36 } : { fontSize: 34, lineHeight: 40 }}
            >
              {notice.name}
            </Text>
            <Text
              variant="body"
              tone="secondary"
              numberOfLines={2}
              style={phone ? { fontSize: 26, lineHeight: 32 } : { fontSize: 28, lineHeight: 34 }}
            >
              {notice.text}
            </Text>
          </View>
        </Touchable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Acima das páginas e das barras, abaixo do Lucas e das janelas.
  layer: { zIndex: 900, elevation: 900 },
  card: {
    position: 'absolute',
    borderRadius: RADIUS,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 8 },
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing[4], padding: PAD },
});
