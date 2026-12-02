import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import type { ComponentProps } from 'react';
import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { usePhone, useSystemInsets } from '../../layout/form-factor';
import { FONT, layout, nativeDriver } from '../../theme';
import { appleEase, Presence } from '../../ui/motion';
import { Touchable } from '../../ui/primitives';
import {
  hangUp,
  type LiveCall,
  minimizeCall,
  toggleMute,
  toggleSpeaker,
  useCallStatus,
  useLiveCall,
} from './call';
import { Wallpaper } from './wallpaper';

/**
 * Painel da ligação de voz (simulada), no visual do WhatsApp Web: cartão escuro com foto,
 * nome e "Chamando…"/duração, e embaixo o microfone e o botão vermelho de desligar.
 * Sem câmera: a ligação de vídeo foi removida do app.
 *
 * - `CallPanel`: dentro do WhatsApp, embaixo da lista de conversas (como no WhatsApp Web).
 * - `CallMini`: nas outras páginas, só foto, nome, duração e desligar, no canto direito.
 *   Arrastar para cima ou para baixo troca o canto (superior ↔ inferior); tocar volta
 *   para o WhatsApp.
 */
type IconName = ComponentProps<typeof Ionicons>['name'];

const C = {
  card: '#161717',
  top: '#242626',
  ink: '#FFFFFF',
  sub: '#AEBAC1',
  pill: '#2E2F2F',
  red: '#EA0038',
  avatar: '#103B4F',
  avatarInk: '#8ACDEA',
  group: '#0B3A36',
  groupInk: '#6FD1C5',
};

function Avatar({ size, group }: { size: number; group: boolean }) {
  return (
    <View
      style={[
        styles.center,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: group ? C.group : C.avatar,
        },
      ]}
    >
      <Ionicons
        name={group ? 'people' : 'person'}
        size={size * 0.5}
        color={group ? C.groupInk : C.avatarInk}
      />
    </View>
  );
}

/** Telefone "deitado" (desligar), como no WhatsApp. */
function HangUpIcon({ size }: { size: number }) {
  return (
    <View style={{ transform: [{ rotate: '135deg' }] }}>
      <Ionicons name="call" size={size} color="#FFFFFF" />
    </View>
  );
}

/** Anel que pulsa em volta da foto enquanto chama. */
function Ringing({ size, on }: { size: number; on: boolean }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!on) return;
    const loop = Animated.loop(
      Animated.timing(v, {
        toValue: 1,
        duration: 1400,
        easing: appleEase,
        useNativeDriver: nativeDriver,
      }),
    );
    loop.start();
    return () => {
      loop.stop();
      v.setValue(0);
    };
  }, [on, v]);
  if (!on) return null;
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: 3,
        borderColor: '#21C063',
        opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.9, 0] }),
        transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.45] }) }],
      }}
    />
  );
}

function Who({ call, k, avatar }: { call: LiveCall; k: number; avatar: number }) {
  const status = useCallStatus(call);
  return (
    <>
      <View style={[styles.center, { width: avatar, height: avatar }]}>
        <Ringing size={avatar} on={call.status === 'ringing'} />
        <Avatar size={avatar} group={call.group} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text
          numberOfLines={1}
          style={{ fontFamily: FONT.displayMedium, fontSize: 17 * k, color: C.ink }}
        >
          {call.name}
        </Text>
        <Text
          numberOfLines={1}
          style={{
            fontFamily: FONT.displayRegular,
            fontSize: 14 * k,
            color: C.sub,
            fontVariant: ['tabular-nums'],
          }}
        >
          {status}
        </Text>
      </View>
    </>
  );
}

/** Painel completo, embaixo da lista do WhatsApp. `k` é a escala do simulado. */
export function CallPanel({ k }: { k: number }) {
  const call = useLiveCall();
  return (
    <Presence show={!!call} distance={24} style={styles.dock}>
      {call && (
        <View
          style={{
            margin: 8 * k,
            padding: 8 * k,
            gap: 8 * k,
            borderRadius: 16 * k,
            backgroundColor: C.card,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 14 * k,
              padding: 10 * k,
              borderRadius: 10 * k,
              backgroundColor: C.top,
            }}
          >
            <Who call={call} k={k} avatar={Math.round(44 * k)} />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 * k }}>
            <Touchable
              accessibilityRole="button"
              accessibilityLabel={call.muted ? 'Ativar microfone' : 'Desativar microfone'}
              onPress={toggleMute}
              scaleTo={0.92}
              style={[
                styles.center,
                {
                  width: 60 * k,
                  height: 34 * k,
                  borderRadius: 17 * k,
                  backgroundColor: call.muted ? '#FFFFFF' : C.pill,
                },
              ]}
            >
              <Ionicons
                name={call.muted ? 'mic-off' : 'mic'}
                size={19 * k}
                color={call.muted ? '#111B21' : '#FFFFFF'}
              />
            </Touchable>
            <View style={{ flex: 1 }} />
            <Touchable
              accessibilityRole="button"
              accessibilityLabel="Desligar"
              onPress={hangUp}
              scaleTo={0.92}
              style={[
                styles.center,
                { width: 64 * k, height: 34 * k, borderRadius: 17 * k, backgroundColor: C.red },
              ]}
            >
              <HangUpIcon size={20 * k} />
            </Touchable>
          </View>
        </View>
      )}
    </Presence>
  );
}

/** Altura da barra da ligação minimizada no celular (sem a área do relógio). */
export const CALL_BAR_H = Math.round((60 * 720) / 393);

/**
 * Ligação minimizada (pedido de 01/12/2026, imagem do WhatsApp do iPhone): faixa escura no
 * alto com o microfone à esquerda, "📞 Nome - Chamando" (ou a duração) em verde no meio e o
 * botão vermelho de encerrar à direita. Tocar no meio volta para a ligação.
 *
 * - Celular: no alto da tela, em qualquer página (o conteúdo desce para ela caber).
 * - Multimídia: fora do WhatsApp, a mesma faixa em cápsula no canto de cima, à direita.
 */
export function CallBar({ onWhatsApp }: { onWhatsApp: boolean }) {
  const call = useLiveCall();
  const router = useRouter();
  const phone = usePhone();
  const system = useSystemInsets();
  const status = useCallStatus(call);
  const show = !!call && (phone ? call.minimized : !onWhatsApp);
  // Celular: pontos do iPhone → unidades do celular. Multimídia: tamanho fixo grande.
  const u = (pt: number) => (phone ? Math.round((pt * 720) / 393) : Math.round(pt * 1.7));
  const open = () => (phone ? minimizeCall(false) : router.push('/whatsapp'));
  const label = call ? `${call.name} - ${call.status === 'ringing' ? 'Chamando' : status}` : '';
  return (
    <Presence
      show={show}
      distance={-16}
      style={
        phone
          ? [styles.barPhone, { height: system.top + CALL_BAR_H }]
          : [styles.barCar, { top: layout.headerHeight + 16, right: layout.gutter + 16 }]
      }
    >
      {call && (
        <View
          style={[
            {
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: '#1F1F1F',
              paddingHorizontal: u(14),
              gap: u(10),
            },
            phone ? { paddingTop: system.top } : { height: u(52), borderRadius: u(26), width: 600 },
          ]}
        >
          <Touchable
            accessibilityRole="button"
            accessibilityLabel={call.muted ? 'Ativar microfone' : 'Silenciar'}
            accessibilityState={{ selected: call.muted }}
            onPress={toggleMute}
            scaleTo={0.9}
            style={[
              styles.center,
              {
                width: u(40),
                height: u(40),
                borderRadius: u(20),
                backgroundColor: call.muted ? '#FFFFFF' : '#0B0B0B',
              },
            ]}
          >
            <Ionicons
              name={call.muted ? 'mic-off' : 'mic-off-outline'}
              size={u(20)}
              color={call.muted ? '#111111' : '#FFFFFF'}
            />
          </Touchable>
          <Touchable
            accessibilityRole="button"
            accessibilityLabel={`Ligação com ${call.name}. Abrir a ligação`}
            onPress={open}
            scaleTo={0.98}
            style={{
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: u(6),
              alignSelf: 'stretch',
            }}
          >
            <Ionicons name="call" size={u(17)} color="#25D366" />
            <Text
              numberOfLines={1}
              style={{
                flexShrink: 1,
                fontFamily: FONT.displayMedium,
                fontSize: u(17),
                color: '#25D366',
                fontVariant: ['tabular-nums'],
              }}
            >
              {label}
            </Text>
          </Touchable>
          <Touchable
            accessibilityRole="button"
            accessibilityLabel="Encerrar ligação"
            onPress={hangUp}
            scaleTo={0.9}
            style={[
              styles.center,
              { width: u(40), height: u(40), borderRadius: u(20), backgroundColor: '#F23C3C' },
            ]}
          >
            <HangUpIcon size={u(20)} />
          </Touchable>
        </View>
      )}
    </Presence>
  );
}

/**
 * Celular: ligação em tela cheia, copiada da ligação de voz do WhatsApp do iPhone (fotos do
 * usuário, 01/12/2026): fundo escuro com os desenhos do papel de parede; no alto, minimizar
 * à esquerda, nome e "Chamando…"/duração no meio, adicionar pessoa e mensagem à direita; a
 * foto grande no meio; embaixo, o painel com Alto-falante, Vídeo e Silenciar, e Mais,
 * Encerrar e Compartilhar. Vídeo, Mais e Compartilhar ficam apagados (sem vídeo nem tela no
 * GoClient), como no WhatsApp enquanto conecta. Minimizar ou mensagem deixam a faixa do alto.
 */
export function CallScreen() {
  const call = useLiveCall();
  const system = useSystemInsets();
  const status = useCallStatus(call);
  const show = !!call && !call.minimized;
  // Unidades do celular (720 de largura) a partir dos pontos do iPhone (393).
  const u = (pt: number) => Math.round((pt * 720) / 393);
  const round = (icon: IconName, label: string, onPress: (() => void) | undefined, size = 44) => (
    <Touchable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !onPress }}
      onPress={onPress}
      scaleTo={0.9}
      style={[
        styles.center,
        {
          width: u(size),
          height: u(size),
          borderRadius: u(size / 2),
          backgroundColor: '#0B0B0B',
          opacity: onPress ? 1 : 0.45,
        },
      ]}
    >
      <Ionicons name={icon} size={u(22)} color="#FFFFFF" />
    </Touchable>
  );
  const button = (
    icon: IconName,
    label: string,
    onPress: (() => void) | undefined,
    opts: { on?: boolean; red?: boolean } = {},
  ) => (
    <View style={{ alignItems: 'center', gap: u(10), flex: 1 }}>
      <Touchable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ selected: !!opts.on, disabled: !onPress }}
        onPress={onPress}
        scaleTo={0.92}
        style={[
          styles.center,
          {
            width: u(66),
            height: u(66),
            borderRadius: u(33),
            backgroundColor: opts.red ? '#D6303B' : opts.on ? '#FFFFFF' : '#111111',
          },
        ]}
      >
        {opts.red ? (
          <HangUpIcon size={u(28)} />
        ) : (
          <Ionicons
            name={icon}
            size={u(26)}
            color={opts.on ? '#111111' : onPress ? '#FFFFFF' : '#5C5C5C'}
          />
        )}
      </Touchable>
      <Text style={{ fontFamily: FONT.displayRegular, fontSize: u(15), color: '#FFFFFF' }}>
        {label}
      </Text>
    </View>
  );
  return (
    <Presence show={show} distance={40} style={StyleSheet.absoluteFill}>
      {call && (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: '#0B0B0B' }]}>
          <Wallpaper dark />
          <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(8,8,8,0.78)' }]} />
          {/* Alto: minimizar | nome e situação | adicionar pessoa e mensagem */}
          <View
            style={{
              paddingTop: system.top + u(14),
              paddingHorizontal: u(16),
              flexDirection: 'row',
              alignItems: 'flex-start',
            }}
          >
            {round('contract', 'Minimizar ligação', () => minimizeCall(true))}
            <View style={{ flex: 1, alignItems: 'center', paddingHorizontal: u(8) }}>
              <Text
                numberOfLines={1}
                style={{ fontFamily: FONT.displaySemibold, fontSize: u(24), color: '#FFFFFF' }}
              >
                {call.name}
              </Text>
              <Text
                style={{
                  fontFamily: FONT.displayRegular,
                  fontSize: u(17),
                  color: '#9A9A9A',
                  fontVariant: ['tabular-nums'],
                }}
              >
                {call.status === 'ringing' ? 'Chamando…' : status}
              </Text>
            </View>
            <View style={{ gap: u(12) }}>
              {round('person-add', 'Adicionar pessoa (indisponível)', undefined)}
              {round('chatbubble', 'Mensagem', () => minimizeCall(true))}
            </View>
          </View>
          <View style={[styles.center, { flex: 1 }]}>
            <Avatar size={u(160)} group={call.group} />
          </View>
          <View
            style={{
              marginHorizontal: u(14),
              marginBottom: Math.max(system.bottom, u(10)) + u(8),
              paddingTop: u(18),
              paddingBottom: u(14),
              borderRadius: u(34),
              backgroundColor: '#1C1C1C',
              gap: u(16),
            }}
          >
            <View style={{ flexDirection: 'row' }}>
              {button(
                call.speaker ? 'volume-high' : 'volume-high-outline',
                'Alto-falante',
                toggleSpeaker,
                { on: call.speaker },
              )}
              {button('videocam', 'Vídeo', undefined)}
              {button(call.muted ? 'mic-off' : 'mic-off-outline', 'Silenciar', toggleMute, {
                on: call.muted,
              })}
            </View>
            <View style={{ flexDirection: 'row' }}>
              {button('ellipsis-horizontal', 'Mais', undefined)}
              {button('call', 'Encerrar', hangUp, { red: true })}
              {button('tv-outline', 'Compartilhar', undefined)}
            </View>
          </View>
        </View>
      )}
    </Presence>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  dock: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  barPhone: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 60, elevation: 60 },
  barCar: { position: 'absolute', zIndex: 50, elevation: 50, alignItems: 'center' },
});
