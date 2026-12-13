import { useRouter } from 'expo-router';
import { type ComponentRef, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, TextInput, View } from 'react-native';
import { createPairing, waitForPairing } from '../../auth/pairing';
import { signIn, signInPaired } from '../../auth/session';
import { usePhone, useSystemInsets } from '../../layout/form-factor';
import { AuroraBackground } from '../../onboarding/aurora';
import { OnboardingLayout, PillButton } from '../../onboarding/layout';
import { concentric, spacing, type, useColors } from '../../theme';
import { LogoMark } from '../../ui/brand';
import { Appear, usePageTransition } from '../../ui/motion';
import { Icon, type IconName, Text, Touchable } from '../../ui/primitives';
import { QrCode } from '../../ui/qr-code';

/**
 * Onboarding — login, depois das permissões e antes do mapa. Fundo "aurora" em todas as
 * etapas (ver `onboarding/aurora.tsx`) e a nuvem do Lucas animada no lugar do logo.
 *
 * Escolha do método e campos são **uma tela só que muda de forma** (pedido de 26/11/2026):
 * ao tocar em "Continuar com e-mail", a nuvem diminui e sobe, o título troca, o botão vira
 * o campo de e-mail (o preto vira o campo claro e os cantos se ajustam) e o campo de senha,
 * o Entrar e os links entram abrindo espaço. "Voltar" desfaz o mesmo caminho.
 * Na multimídia há ainda "Entrar com o celular" (código QR).
 * Entrar confere a conta única do GoClient no Supabase (`auth/supabase.ts`) e abre o Mapa.
 */
type Stage = 'start' | 'email' | 'qr';

export default function Login() {
  const [stage, setStage] = useState<Stage>('start');
  const router = useRouter();
  const page = usePageTransition();
  const enter = () => page.leave(() => router.replace('/mapa'));
  return (
    <Animated.View style={[{ flex: 1 }, page.style]}>
      {stage === 'qr' ? (
        <QrStage back={() => setStage('start')} enter={enter} />
      ) : (
        <MorphLogin email={stage === 'email'} setStage={setStage} enter={enter} />
      )}
    </Animated.View>
  );
}

/** Curva da troca de forma (parecida com a mola das folhas do iOS, sem quicar). */
const MORPH_EASE = Easing.bezier(0.32, 0.72, 0, 1);
const MORPH_MS = 560;

function MorphLogin({
  email,
  setStage,
  enter,
}: {
  email: boolean;
  setStage: (s: Stage) => void;
  enter: () => void;
}) {
  const c = useColors();
  const phone = usePhone();
  const insets = useSystemInsets();
  const p = useRef(new Animated.Value(email ? 1 : 0)).current;
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  useEffect(() => {
    Animated.timing(p, {
      toValue: email ? 1 : 0,
      duration: MORPH_MS,
      easing: MORPH_EASE,
      useNativeDriver: false,
    }).start();
    if (!email) input.current?.blur();
  }, [email, p]);
  const back = useMemo(() => p.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }), [p]);
  const fwd = useMemo(() => p.interpolate({ inputRange: [0, 1], outputRange: [0, 1] }), [p]);

  // Nuvem: grande na escolha, menor e mais acima nos campos (a caixa encolhe junto, então
  // tudo abaixo sobe sem corte).
  const big = phone ? 200 : 260;
  // Na multimídia a nuvem fica do mesmo tamanho (a caixa de ações é que muda).
  const small = phone ? 120 : 260;
  const boxH = (s: number) => s * 0.74 + spacing[4];
  const [focused, setFocused] = useState(false);
  const [emailText, setEmailText] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async () => {
    if (busy) return;
    if (!emailText.trim() || !password) {
      setError('Preencha o e-mail e a senha.');
      return;
    }
    setBusy(true);
    setError('');
    const r = await signIn(emailText, password);
    setBusy(false);
    if (r === 'ok') enter();
    else
      setError(
        r === 'offline'
          ? 'Sem conexão com o servidor. Verifique a internet e tente de novo.'
          : r === 'blocked'
            ? 'Muitas tentativas. Espere alguns minutos e tente de novo.'
            : 'E-mail ou senha incorretos. Confira e tente de novo.',
      );
  };

  return (
    <View style={[styles.page, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <AuroraBackground />
      <View style={phone ? styles.layoutPhone : styles.layoutCar}>
        <View style={phone ? styles.brandPhone : styles.brandCar}>
          <Animated.View
            style={{
              height: p.interpolate({ inputRange: [0, 1], outputRange: [boxH(big), boxH(small)] }),
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Animated.View
              style={{
                transform: [
                  { scale: p.interpolate({ inputRange: [0, 1], outputRange: [1, small / big] }) },
                ],
              }}
            >
              <LogoMark size={big} />
            </Animated.View>
          </Animated.View>

          {/* Título e texto: um troca pelo outro no mesmo lugar. */}
          <View style={{ marginTop: spacing[4] }}>
            <CopyBlock
              v={back}
              title="Venda mais em cada visita"
              text="Entre para ver seus clientes, produtos e rotas no carro e no celular."
            />
            <View style={StyleSheet.absoluteFill} pointerEvents="none">
              <CopyBlock
                v={fwd}
                title="Entre com seu e-mail"
                text="Use a mesma conta do GoClient no celular e no carro."
              />
            </View>
          </View>
        </View>
        <View
          style={
            phone
              ? styles.actionsPhone
              : [styles.actionsCar, { backgroundColor: c.background, borderColor: c.separator }]
          }
        >
          <Collapse v={fwd}>
            <Text
              variant="subhead"
              tone="secondary"
              style={[styles.label, { marginBottom: spacing[2] }]}
            >
              E-mail
            </Text>
          </Collapse>

          {/* O botão "Continuar com e-mail" vira o campo de e-mail. */}
          <Animated.View
            style={[
              styles.morph,
              {
                borderRadius: p.interpolate({
                  inputRange: [0, 1],
                  outputRange: [FIELD_H / 2, FIELD_R],
                }),
                backgroundColor: p.interpolate({
                  inputRange: [0, 1],
                  outputRange: [c.text, c.grouped],
                }),
                borderColor: focused
                  ? c.accent
                  : p.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['rgba(0,0,0,0)', c.separator],
                    }),
              },
            ]}
          >
            <Animated.View
              pointerEvents={email ? 'none' : 'auto'}
              style={[
                StyleSheet.absoluteFill,
                {
                  opacity: p.interpolate({
                    inputRange: [0, 0.35],
                    outputRange: [1, 0],
                    extrapolate: 'clamp',
                  }),
                  transform: [
                    {
                      scale: p.interpolate({
                        inputRange: [0, 0.35],
                        outputRange: [1, 0.94],
                        extrapolate: 'clamp',
                      }),
                    },
                  ],
                },
              ]}
            >
              <Touchable
                accessibilityRole="button"
                onPress={() => setStage('email')}
                scaleTo={0.97}
                style={styles.morphButton}
              >
                <Icon name="mail" size={34} color={c.background} />
                <Text
                  variant="title2"
                  color={c.background}
                  style={{ fontSize: 32, lineHeight: 38 }}
                >
                  Continuar com e-mail
                </Text>
              </Touchable>
            </Animated.View>
            <Animated.View
              pointerEvents={email ? 'auto' : 'none'}
              style={[
                styles.morphField,
                {
                  opacity: p.interpolate({
                    inputRange: [0.45, 1],
                    outputRange: [0, 1],
                    extrapolate: 'clamp',
                  }),
                  transform: [
                    {
                      translateX: p.interpolate({
                        inputRange: [0.45, 1],
                        outputRange: [16, 0],
                        extrapolate: 'clamp',
                      }),
                    },
                  ],
                },
              ]}
            >
              <Icon name="mail-outline" size={36} color={focused ? c.accent : c.textSecondary} />
              <TextInput
                ref={input}
                accessibilityLabel="E-mail"
                placeholder="nome@empresa.com.br"
                placeholderTextColor={c.textTertiary}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                textContentType="username"
                value={emailText}
                onChangeText={(t) => {
                  setEmailText(t);
                  setError('');
                }}
                returnKeyType="next"
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                style={[
                  type.body,
                  styles.input,
                  { color: c.text },
                  (Platform.OS === 'web' ? { outlineStyle: 'none' } : null) as object,
                ]}
              />
            </Animated.View>
          </Animated.View>

          {/* Senha, Entrar e os links entram abrindo espaço (na volta, recolhem). */}
          <Collapse v={fwd} delay={0.15}>
            <View style={{ paddingTop: spacing[5] }}>
              <Field
                label="Senha"
                icon="lock-closed-outline"
                placeholder="Sua senha"
                secure
                value={password}
                onChange={(t) => {
                  setPassword(t);
                  setError('');
                }}
                onSubmit={submit}
              />
            </View>
          </Collapse>
          <Collapse v={fwd} delay={0.25}>
            <View style={{ paddingTop: spacing[8] }}>
              {!!error && (
                <Text
                  variant="subhead"
                  tone="danger"
                  accessibilityLiveRegion="polite"
                  style={{ marginBottom: spacing[3], textAlign: 'center' }}
                >
                  {error}
                </Text>
              )}
              <PillButton label={busy ? 'Entrando…' : 'Entrar'} onPress={submit} />
            </View>
          </Collapse>
          <Collapse v={fwd} delay={0.3}>
            <View style={[styles.links, { paddingTop: spacing[3] }]}>
              <LinkButton label="Voltar" onPress={() => setStage('start')} />
              <LinkButton label="Esqueci minha senha" onPress={() => {}} />
            </View>
          </Collapse>

          {/* Código QR só faz sentido na central multimídia: no celular, o login é direto. */}
          {!phone && (
            <Collapse v={back}>
              <View style={{ paddingTop: spacing[3] }}>
                <PillButton
                  label="Entrar com o celular"
                  variant="secondary"
                  icon={<Icon name="qr-code" size={32} color={c.text} />}
                  onPress={() => setStage('qr')}
                />
              </View>
            </Collapse>
          )}
          <Collapse v={back}>
            <View style={[styles.legal, { paddingTop: spacing[5] }]}>
              <Text variant="caption" tone="tertiary" style={styles.legalText}>
                Política de privacidade
              </Text>
              <Text variant="caption" tone="tertiary" style={styles.legalText}>
                Termos de uso
              </Text>
            </View>
          </Collapse>
        </View>
      </View>
    </View>
  );
}

/** Título e texto centrados, que entram/saem com `v` (0 = escondido, 1 = visível). */
function CopyBlock({
  v,
  title,
  text,
}: {
  v: Animated.AnimatedInterpolation<number>;
  title: string;
  text: string;
}) {
  const phone = usePhone();
  return (
    <Animated.View
      style={{
        gap: spacing[4],
        opacity: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 0, 1] }),
        transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }],
      }}
    >
      <Text
        variant="largeTitle"
        style={[phone ? styles.titlePhone : styles.titleCar, styles.center]}
      >
        {title}
      </Text>
      <Text variant="body" tone="secondary" style={[styles.text, styles.center]}>
        {text}
      </Text>
    </Animated.View>
  );
}

/**
 * Bloco que abre e fecha a própria altura com `v` (0 = fechado, 1 = aberto). O conteúdo é
 * medido uma vez; `delay` (0 a 1) faz ele abrir um pouco depois dos outros.
 */
function Collapse({
  v,
  delay = 0,
  children,
}: {
  v: Animated.AnimatedInterpolation<number>;
  delay?: number;
  children: ReactNode;
}) {
  const [h, setH] = useState(0);
  const range = [delay, 1];
  return (
    <Animated.View
      style={{
        height: v.interpolate({ inputRange: [0, 1], outputRange: [0, h] }),
        overflow: 'hidden',
        opacity: v.interpolate({ inputRange: range, outputRange: [0, 1], extrapolate: 'clamp' }),
      }}
    >
      <Animated.View
        onLayout={(e) => setH(e.nativeEvent.layout.height)}
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          transform: [
            {
              translateY: v.interpolate({
                inputRange: range,
                outputRange: [14, 0],
                extrapolate: 'clamp',
              }),
            },
          ],
        }}
      >
        {children}
      </Animated.View>
    </Animated.View>
  );
}

/**
 * Multimídia: entrar pelo celular. O código QR é de verdade e muda a cada 4 minutos; o
 * celular logado lê em Ajustes → Conectar a multimídia, e esta tela entra sozinha.
 */
function QrStage({ back, enter }: { back: () => void; enter: () => void }) {
  const [pairing, setPairing] = useState(() => createPairing());
  const enterRef = useRef(enter);
  enterRef.current = enter;
  useEffect(() => {
    const stop = waitForPairing(pairing, (code) => {
      void signInPaired(code).then((r) => r === 'ok' && enterRef.current());
    });
    const renew = setTimeout(() => setPairing(createPairing()), 4 * 60_000);
    return () => {
      stop();
      clearTimeout(renew);
    };
  }, [pairing]);
  return (
    <OnboardingLayout
      sceneKey="qr"
      backdrop={<AuroraBackground />}
      scene={null}
      centered
      title="Entre com o celular"
      text="No celular, abra o GoClient em Ajustes → Conectar a multimídia e aponte a câmera para o código."
      actions={
        <Appear key="qr" delay={140} distance={14} style={styles.qrBlock}>
          <View style={styles.qr}>
            <QrCode value={pairing.url} size={300} />
          </View>
          <View style={{ alignSelf: 'stretch' }}>
            <PillButton label="Voltar" variant="secondary" onPress={back} />
          </View>
        </Appear>
      }
    />
  );
}

function LinkButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Touchable accessibilityRole="button" onPress={onPress} style={styles.link}>
      <Text variant="headline" tone="accent">
        {label}
      </Text>
    </Touchable>
  );
}

/**
 * Campo de login: rótulo visível em cima e a caixa embaixo, com ícone à esquerda. A borda fica
 * azul enquanto o campo está em foco; a senha tem o olho para mostrar/esconder.
 */
function Field({
  label,
  icon,
  placeholder,
  secure,
  keyboard,
  value,
  onChange,
  onSubmit,
}: {
  label: string;
  icon: IconName;
  placeholder: string;
  secure?: boolean;
  keyboard?: 'email-address';
  value?: string;
  onChange?: (t: string) => void;
  onSubmit?: () => void;
}) {
  const c = useColors();
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(!!secure);
  return (
    <View style={{ gap: spacing[2] }}>
      <Text variant="subhead" tone="secondary" style={styles.label}>
        {label}
      </Text>
      <View
        style={[
          styles.field,
          { backgroundColor: c.grouped, borderColor: focused ? c.accent : c.separator },
        ]}
      >
        <Icon name={icon} size={36} color={focused ? c.accent : c.textSecondary} />
        <TextInput
          accessibilityLabel={label}
          placeholder={placeholder}
          placeholderTextColor={c.textTertiary}
          secureTextEntry={hidden}
          keyboardType={keyboard}
          value={value}
          onChangeText={onChange}
          onSubmitEditing={onSubmit}
          textContentType={secure ? 'password' : undefined}
          autoComplete={secure ? 'current-password' : undefined}
          autoCapitalize="none"
          autoCorrect={false}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={[
            type.body,
            styles.input,
            { color: c.text },
            (Platform.OS === 'web' ? { outlineStyle: 'none' } : null) as object,
          ]}
        />
        {secure && (
          <Touchable
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Mostrar senha' : 'Esconder senha'}
            onPress={() => setHidden((h) => !h)}
            style={styles.eye}
          >
            <Icon
              name={hidden ? 'eye-outline' : 'eye-off-outline'}
              size={36}
              color={c.textSecondary}
            />
          </Touchable>
        )}
      </View>
    </View>
  );
}

/** Campos com a mesma altura da pílula "Entrar"; cantos de 28 (arredondados, sem virar pílula). */
const FIELD_H = 100;
const FIELD_R = 28;

const styles = StyleSheet.create({
  page: { flex: 1 },
  // Celular: marca em cima (centralizada no espaço que sobra) e ações na parte de baixo, ao
  // alcance do polegar. Multimídia: marca à esquerda e as ações num cartão à direita.
  layoutPhone: { flex: 1, paddingHorizontal: 48 },
  brandPhone: { flex: 1, justifyContent: 'center' },
  actionsPhone: { paddingBottom: spacing[8] },
  layoutCar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 96,
    paddingHorizontal: 120,
    paddingVertical: spacing[8],
  },
  brandCar: { flex: 1, justifyContent: 'center' },
  actionsCar: {
    width: 660,
    padding: 48,
    borderRadius: 56,
    borderWidth: 2,
    justifyContent: 'center',
  },
  titlePhone: { fontSize: 56, lineHeight: 62, letterSpacing: -0.8 },
  titleCar: { fontSize: 64, lineHeight: 70, letterSpacing: -1 },
  text: { fontSize: 30, lineHeight: 39 },
  center: { textAlign: 'center' },
  morph: { height: FIELD_H, borderWidth: 2, overflow: 'hidden' },
  morphButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[3],
  },
  morphField: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[4],
    paddingLeft: spacing[6],
    paddingRight: spacing[3],
  },
  label: { fontSize: 24, lineHeight: 30, paddingLeft: spacing[2] },
  field: {
    height: FIELD_H,
    borderRadius: FIELD_R,
    borderWidth: 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[4],
    paddingLeft: spacing[6],
    paddingRight: spacing[3],
  },
  input: { flex: 1, minWidth: 0, height: '100%', fontSize: 30 },
  eye: { width: 76, height: 76, alignItems: 'center', justifyContent: 'center' },
  links: { flexDirection: 'row', justifyContent: 'space-between' },
  link: { height: 72, justifyContent: 'center', paddingHorizontal: spacing[2] },
  legalText: { fontSize: 24, lineHeight: 30 },
  legal: { flexDirection: 'row', justifyContent: 'center', gap: spacing[8] },
  qrBlock: { alignItems: 'center', gap: spacing[5] },
  qr: { padding: 24, borderRadius: concentric(56, 24), backgroundColor: '#FFFFFF' },
});
