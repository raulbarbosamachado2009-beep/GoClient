import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { LucasCloud } from '../havena/cloud';
import { concentric, nativeDriver, useColors } from '../theme';
import { shade } from '../ui/brand';
import { appleEase } from '../ui/motion';
import { Icon, type IconName, Text } from '../ui/primitives';

/**
 * Ilustrações do onboarding (refeito em 02/12/2026 a partir da referência enviada: cartões
 * grandes e coloridos empilhados com leve inclinação, soltos sobre o fundo escuro, sem quadro).
 * Cada cena é desenhada numa caixa fixa de 560 × 460 e reduzida por igual para caber (ver
 * `Fit` em `stage.tsx`), então funciona no celular em pé e na multimídia sem mudar nada.
 *
 * Bordas concêntricas: o que fica dentro de um cartão usa o raio dele menos o espaçamento.
 * Cores: azul do app, cinza e anil (mesma família, nada de arco-íris); o verde só aparece no
 * cartão do WhatsApp, que é a cor do próprio WhatsApp. Nomes fictícios.
 */
export const SCENE_W = 560;
export const SCENE_H = 460;
const CARD_R = 36;
const CARD_PAD = 18;
const INNER_R = concentric(CARD_R, CARD_PAD); // 18

/** Cores dos cartões (as do sistema da Apple, já usadas no app). */
const BLUE = '#0A84FF';
const GRAY = '#636366';
const INDIGO = '#5E5CE6';
/** Cores do WhatsApp escuro (balão enviado, botão e os dois tiques azuis). */
const WA_BUBBLE = '#005C4B';
const WA_GREEN = '#00A884';
const WA_TICK = '#53BDEB';

/** Sobe/desce de leve sem parar (os cartões "flutuam"). */
function useFloat(phase: number, amplitude = 6, period = 3400) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(phase),
        Animated.timing(v, {
          toValue: 1,
          duration: period / 2,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: nativeDriver,
        }),
        Animated.timing(v, {
          toValue: 0,
          duration: period / 2,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: nativeDriver,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [v, phase, period]);
  return v.interpolate({ inputRange: [0, 1], outputRange: [0, -amplitude] });
}

/** Entrada com mola (sobe e cresce), atrasada por `delay`. */
function useEnter(delay: number) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.sequence([
      Animated.delay(delay),
      // Sem quique (antes 15): o cartão assenta direto, sem tremer no lugar.
      Animated.spring(v, {
        toValue: 1,
        damping: 22,
        stiffness: 170,
        useNativeDriver: nativeDriver,
      }),
    ]);
    a.start();
    return () => a.stop();
  }, [v, delay]);
  return v;
}

/**
 * Cartão solto da cena: entra subindo com mola, flutua e fica inclinado. `at` posiciona na
 * caixa de 560 × 460.
 */
function Floating({
  at,
  tilt,
  delay,
  phase = 0,
  from = 70,
  children,
}: {
  at: { top: number; left?: number; right?: number; width?: number };
  tilt: number;
  delay: number;
  /** Não usado mais: os cartões de uma cena flutuam juntos (ver abaixo). */
  phase?: number;
  from?: number;
  children: ReactNode;
}) {
  const enter = useEnter(delay);
  // Todos flutuam no mesmo ritmo (02/12/2026): com fases diferentes os cartões empilhados
  // deslizavam uns sobre os outros e as bordas "piscavam", parecendo erro de desenho.
  void phase;
  const float = useFloat(0);
  return (
    <Animated.View
      style={[
        styles.floating,
        at,
        {
          opacity: enter.interpolate({ inputRange: [0, 0.7, 1], outputRange: [0, 1, 1] }),
          transform: [
            { translateY: float },
            { translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [from, 0] }) },
            { scale: enter.interpolate({ inputRange: [0, 1], outputRange: [0.88, 1] }) },
            { rotate: `${tilt}deg` },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

/** Pílula translúcida de dentro dos cartões coloridos (ex.: "Vender"). */
function GlassPill({ icon, label }: { icon: IconName; label: string }) {
  return (
    <View style={styles.glassPill}>
      <Icon name={icon} size={22} color="#FFFFFF" />
      <Text variant="subhead" color="#FFFFFF" style={styles.pillText}>
        {label}
      </Text>
    </View>
  );
}

// ─── 1. Clientes do Kyte ───────────────────────────────────────────────────────────────

const CLIENTS = [
  { initials: 'BA', name: 'Boutique Albuquerque', value: 'R$ 1.240,00', color: BLUE, tilt: -3 },
  { initials: 'SC', name: 'Santana Calçados', value: 'R$ 860,50', color: GRAY, tilt: 2 },
  { initials: 'RC', name: 'Rocha Concept', value: 'R$ 2.315,90', color: INDIGO, tilt: -1.5 },
];

/** Três cartões de cliente empilhados, como na referência (nome, valor e "Vender"). */
export function ClientsScene() {
  return (
    <View style={styles.box}>
      {CLIENTS.map((cl, i) => (
        <Floating
          key={cl.initials}
          // Afastados o bastante para um não morder a borda do outro (antes se sobrepunham e
          // a ponta de um aparecia por baixo do outro).
          at={{ top: 14 + i * 150, left: 22 + (i === 1 ? 26 : 0), width: 490 }}
          tilt={cl.tilt}
          delay={40 + i * 110}
          phase={i * 450}
        >
          <View style={[styles.clientCard, { backgroundColor: cl.color }]}>
            <View style={[styles.avatar, { backgroundColor: shade(cl.color, -0.35) }]}>
              <Text variant="headline" color="#FFFFFF" style={{ fontSize: 30, lineHeight: 36 }}>
                {cl.initials}
              </Text>
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text
                variant="headline"
                color="#FFFFFF"
                numberOfLines={1}
                style={{ fontSize: 28, lineHeight: 34 }}
              >
                {cl.name}
              </Text>
              <Text variant="callout" color="rgba(255,255,255,0.78)" style={styles.value}>
                {cl.value}
              </Text>
            </View>
            <GlassPill icon="cart" label="Vender" />
          </View>
        </Floating>
      ))}
    </View>
  );
}

// ─── 2. Rotas ──────────────────────────────────────────────────────────────────────────

const STOPS = [
  { name: 'Barbearia do Zé', time: '09:30' },
  { name: 'Studio Navalha', time: '10:15' },
  { name: 'Corte Fino', time: '11:00' },
  { name: 'Barbearia Central', time: '11:58' },
];
const HEAD = 78;
const ROW = 66;
const NODE = 42;
const NODE_X = CARD_PAD + 6 + NODE / 2;
const rowY = (i: number) => HEAD + i * ROW + ROW / 2;

/**
 * Rota do dia: cartão com as paradas ligadas por uma linha; um marcador percorre a linha e
 * cada parada alcançada fica azul com ✓. Por cima, a chegada e "Ir", soltos como na referência.
 */
export function RouteScene() {
  const c = useColors();
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const legs = STOPS.slice(1).map((_, i) =>
      Animated.sequence([
        Animated.delay(450),
        Animated.timing(t, {
          toValue: i + 1,
          duration: 900,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: nativeDriver,
        }),
      ]),
    );
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(1000),
        ...legs,
        Animated.delay(1500),
        Animated.timing(t, { toValue: 0, duration: 0, useNativeDriver: nativeDriver }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [t]);
  const range = STOPS.map((_, i) => i);
  const first = rowY(0);
  const span = rowY(STOPS.length - 1) - first;
  return (
    <View style={styles.box}>
      <Floating at={{ top: 34, left: 30, width: 440 }} tilt={-2} delay={40}>
        <View style={[styles.routeCard, { backgroundColor: c.elevated }]}>
          <View style={styles.routeHead}>
            <Text variant="headline" style={{ fontSize: 30, lineHeight: 36 }}>
              Rota de hoje
            </Text>
            <Text variant="callout" tone="secondary" style={{ fontSize: 22 }}>
              {STOPS.length} paradas
            </Text>
          </View>
          {/* Linha entre as paradas: cinza por baixo, azul crescendo com o marcador. */}
          <View
            style={[
              styles.routeLine,
              { top: first, height: span, left: NODE_X - 2, backgroundColor: c.fillStrong },
            ]}
          />
          <Animated.View
            style={[
              styles.routeLine,
              {
                top: first,
                height: span,
                left: NODE_X - 2,
                backgroundColor: BLUE,
                transformOrigin: 'top',
                transform: [
                  {
                    scaleY: t.interpolate({
                      inputRange: [0, STOPS.length - 1],
                      outputRange: [0.0001, 1],
                    }),
                  },
                ],
              },
            ]}
          />
          {STOPS.map((stop, i) => {
            const on = t.interpolate({
              inputRange: [i - 0.15, i],
              outputRange: [0, 1],
              extrapolate: 'clamp',
            });
            return (
              <View key={stop.name} style={[styles.routeRow, { top: rowY(i) - ROW / 2 }]}>
                <View style={[styles.node, { backgroundColor: c.grouped }]}>
                  <Text variant="subhead" tone="secondary" style={{ fontSize: 20 }}>
                    {i + 1}
                  </Text>
                  <Animated.View style={[styles.nodeOn, { opacity: on }]}>
                    <Icon name="checkmark" size={24} color="#FFFFFF" />
                  </Animated.View>
                </View>
                <Text variant="headline" numberOfLines={1} style={styles.routeName}>
                  {stop.name}
                </Text>
                <Text variant="callout" tone="secondary" style={{ fontSize: 22 }}>
                  {stop.time}
                </Text>
              </View>
            );
          })}
          <Animated.View
            style={[
              styles.marker,
              {
                left: NODE_X - 15,
                top: first - 15,
                transform: [
                  {
                    translateY: t.interpolate({
                      inputRange: range,
                      outputRange: range.map((i) => rowY(i) - first),
                    }),
                  },
                ],
              },
            ]}
          >
            <Icon name="navigate" size={15} color="#FFFFFF" />
          </Animated.View>
        </View>
      </Floating>
      <Floating at={{ top: 350, right: 20 }} tilt={4} delay={620} phase={700}>
        <View style={[styles.chip, { backgroundColor: BLUE }]}>
          <Icon name="flag" size={26} color="#FFFFFF" />
          <Text variant="headline" color="#FFFFFF" style={styles.chipText}>
            Chegada 11:58
          </Text>
        </View>
      </Floating>
    </View>
  );
}

// ─── 3. WhatsApp ───────────────────────────────────────────────────────────────────────

/**
 * Conversa do WhatsApp com a mensagem que o Lucas deixou pronta e o botão de enviar
 * pulsando (quem envia é a pessoa, com um toque).
 */
export function WhatsAppScene() {
  const c = useColors();
  const msg = useEnter(380);
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1600,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: nativeDriver,
        }),
        Animated.delay(400),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  return (
    <View style={styles.box}>
      <Floating at={{ top: 110, left: 40, width: 470 }} tilt={2} delay={40}>
        <View style={[styles.chatCard, { backgroundColor: c.elevated }]}>
          <View style={styles.chatHead}>
            <View style={[styles.chatAvatar, { backgroundColor: GRAY }]}>
              <Text variant="headline" color="#FFFFFF" style={{ fontSize: 24 }}>
                AS
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="headline" numberOfLines={1} style={{ fontSize: 27, lineHeight: 33 }}>
                Adão · Jardim Selma
              </Text>
              <Text variant="callout" tone="secondary" style={{ fontSize: 21 }}>
                online
              </Text>
            </View>
          </View>
          <Animated.View
            style={[
              styles.waBubble,
              {
                opacity: msg,
                transform: [
                  { translateY: msg.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) },
                ],
              },
            ]}
          >
            <Text variant="body" color="#FFFFFF" style={{ fontSize: 25, lineHeight: 32 }}>
              Bom dia, Adão! Chego aí em 6 minutos.
            </Text>
            <View style={styles.waMeta}>
              <Text variant="caption" color="rgba(255,255,255,0.6)" style={{ fontSize: 18 }}>
                10:24
              </Text>
              <Icon name="checkmark-done" size={22} color={WA_TICK} />
            </View>
          </Animated.View>
        </View>
      </Floating>
      <Floating at={{ top: 0, right: 10 }} tilt={-3} delay={300} phase={500}>
        <View style={[styles.chip, { backgroundColor: INDIGO }]}>
          <LucasCloud size={44} ambient />
          <Text variant="headline" color="#FFFFFF" style={styles.chipText}>
            Mensagem pronta
          </Text>
        </View>
      </Floating>
      <Floating at={{ top: 360, left: 400 }} tilt={0} delay={600} phase={900}>
        <View style={styles.sendWrap}>
          <Animated.View
            style={[
              styles.sendRing,
              {
                opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0] }),
                transform: [
                  { scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.6] }) },
                ],
              },
            ]}
          />
          <View style={styles.send}>
            <Icon name="send" size={36} color="#FFFFFF" />
          </View>
        </View>
      </Floating>
    </View>
  );
}

// ─── 4. Lucas ──────────────────────────────────────────────────────────────────────────

/** A nuvem do Lucas falando, com a pergunta e a resposta soltas em volta (em loop). */
export function VoiceScene() {
  const c = useColors();
  const [round, setRound] = useState(0);
  // Cada rodada termina esmaecendo as falas antes de recomeçar (antes elas sumiam de uma vez a
  // cada 5,6 s e voltavam, o que parecia um travamento).
  const fade = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    let alive = true;
    const id = setInterval(() => {
      Animated.timing(fade, {
        toValue: 0,
        duration: 320,
        easing: Easing.out(Easing.quad),
        useNativeDriver: nativeDriver,
      }).start(() => {
        if (!alive) return;
        setRound((r) => r + 1);
        fade.setValue(1);
      });
    }, 5600);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [fade]);
  return (
    <View style={styles.box}>
      <View style={styles.cloud}>
        <LucasCloud size={230} state="speak" />
      </View>
      <Animated.View key={round} style={[StyleSheet.absoluteFill, { opacity: fade }]}>
        <Floating at={{ top: 24, left: 14 }} tilt={-4} delay={250} from={40}>
          <View style={[styles.speech, { backgroundColor: c.elevated }]}>
            <Text variant="headline" style={styles.speechText}>
              Lucas, qual o próximo cliente?
            </Text>
          </View>
        </Floating>
        <Floating at={{ top: 350, left: 70 }} tilt={3} delay={1500} phase={600} from={40}>
          <View style={[styles.speech, { backgroundColor: BLUE }]}>
            <Text variant="headline" color="#FFFFFF" style={styles.speechText}>
              Boutique Albuquerque, às 11:58.
            </Text>
          </View>
        </Floating>
      </Animated.View>
    </View>
  );
}

// ─── Permissões ────────────────────────────────────────────────────────────────────────

/** Ícone da permissão grande, com dois anéis pulsando e um selo do que ela libera. */
export function PermissionScene({ icon, chip }: { icon: IconName; chip: string }) {
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(pulse, {
        toValue: 1,
        duration: 2400,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: nativeDriver,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  return (
    <View style={[styles.box, { alignItems: 'center', justifyContent: 'center' }]}>
      {[0, 1].map((k) => (
        <Animated.View
          key={k}
          style={[
            styles.ring,
            {
              opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.5 - k * 0.2, 0] }),
              transform: [
                {
                  scale: pulse.interpolate({
                    inputRange: [0, 1],
                    outputRange: [1, 1.5 + k * 0.3],
                  }),
                },
              ],
            },
          ]}
        />
      ))}
      <Floating at={{ top: 130, left: 180 }} tilt={-4} delay={80}>
        <View style={styles.permIcon}>
          <Icon name={icon} size={96} color="#FFFFFF" />
        </View>
      </Floating>
      <Floating at={{ top: 340, right: 20 }} tilt={4} delay={420} phase={600}>
        <View style={[styles.chip, { backgroundColor: GRAY }]}>
          <Text variant="headline" color="#FFFFFF" style={styles.chipText}>
            {chip}
          </Text>
        </View>
      </Floating>
    </View>
  );
}

const SHADOW = {
  shadowColor: '#000',
  shadowOpacity: 0.5,
  shadowRadius: 24,
  shadowOffset: { width: 0, height: 14 },
  elevation: 12,
} as const;

const styles = StyleSheet.create({
  box: { width: SCENE_W, height: SCENE_H },
  floating: { position: 'absolute' },
  clientCard: {
    height: 128,
    borderRadius: CARD_R,
    padding: CARD_PAD,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    ...SHADOW,
  },
  avatar: {
    width: 92,
    height: 92,
    borderRadius: INNER_R,
    alignItems: 'center',
    justifyContent: 'center',
  },
  value: { fontSize: 24, lineHeight: 30, fontVariant: ['tabular-nums'] },
  glassPill: {
    height: 52,
    paddingHorizontal: 18,
    borderRadius: 26,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  pillText: { fontSize: 22, lineHeight: 28 },
  routeCard: { height: 360, borderRadius: CARD_R, ...SHADOW },
  routeHead: {
    height: HEAD,
    paddingHorizontal: CARD_PAD + 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  routeLine: { position: 'absolute', width: 4, borderRadius: 2 },
  routeRow: {
    position: 'absolute',
    left: CARD_PAD + 6,
    right: CARD_PAD + 6,
    height: ROW,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
  },
  routeName: { flex: 1, fontSize: 26, lineHeight: 32 },
  node: {
    width: NODE,
    height: NODE,
    borderRadius: NODE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  nodeOn: {
    ...StyleSheet.absoluteFill,
    backgroundColor: BLUE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  marker: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: BLUE,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chip: {
    height: 68,
    paddingHorizontal: 24,
    borderRadius: 34,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    ...SHADOW,
  },
  chipText: { fontSize: 26, lineHeight: 32 },
  chatCard: { borderRadius: CARD_R, padding: CARD_PAD, gap: 18, ...SHADOW },
  chatHead: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  chatAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  waBubble: {
    alignSelf: 'flex-end',
    maxWidth: 380,
    backgroundColor: WA_BUBBLE,
    borderRadius: INNER_R,
    borderTopRightRadius: 6,
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 8,
    gap: 2,
  },
  waMeta: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-end', gap: 6 },
  sendWrap: { width: 96, height: 96, alignItems: 'center', justifyContent: 'center' },
  sendRing: {
    position: 'absolute',
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: WA_GREEN,
  },
  send: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: WA_GREEN,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOW,
  },
  cloud: {
    position: 'absolute',
    top: 110,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  speech: { paddingHorizontal: 26, paddingVertical: 18, borderRadius: 32, ...SHADOW },
  speechText: { fontSize: 26, lineHeight: 32 },
  ring: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 56,
    borderWidth: 3,
    borderColor: BLUE,
  },
  permIcon: {
    width: 200,
    height: 200,
    borderRadius: 56,
    backgroundColor: BLUE,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOW,
  },
});
