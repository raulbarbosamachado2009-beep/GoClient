import { type ReactNode, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { usePhone, useSystemInsets } from '../layout/form-factor';
import { spacing, useColors } from '../theme';
import { LogoMark } from '../ui/brand';
import { Morph, useSpring } from '../ui/motion';
import { Text, Touchable } from '../ui/primitives';
import { AuroraBackground } from './aurora';
import { SCENE_H, SCENE_W } from './scenes';

/** Raio da folha de baixo (celular) e da lateral (multimídia). */
const SHEET_R = 72;
/** Fio azul na borda da folha (o fio colorido da referência). */
const RIM = 3;

/**
 * Molde do onboarding refeito em 02/12/2026 a partir da referência enviada pelo usuário:
 * fundo escuro, logo pequeno no topo, cartões soltos e grandes no meio e uma folha com a
 * borda de cima arredondada e um fio colorido, com os pontos de página, título grande,
 * subtítulo cinza e o botão grande. No celular a folha sobe de baixo; na multimídia ela
 * fica na direita, inteira na altura, com tudo grande.
 *
 * `morph`: as cenas e os textos trocam no lugar (a cena sai e a próxima entra com mola; os
 * textos trocam desfocando), para o passo a passo parecer uma tela só.
 */
export function OnboardingStage({
  stepKey,
  scene,
  title,
  text,
  dots,
  actions,
  onSkip,
}: {
  stepKey: string;
  scene: ReactNode;
  title: string;
  text: string;
  dots?: { index: number; count: number };
  actions: ReactNode;
  onSkip?: () => void;
}) {
  const c = useColors();
  const phone = usePhone();
  const insets = useSystemInsets();

  const hero = (
    <View style={{ flex: 1 }}>
      <View style={[styles.top, phone ? styles.topPhone : styles.topCar]}>
        <LogoMark size={phone ? 76 : 72} />
      </View>
      <Fit>
        <Morph id={stepKey} mode="scene" style={{ flex: 1 }}>
          {scene}
        </Morph>
      </Fit>
    </View>
  );

  const sheet = (
    <View
      style={[
        styles.sheet,
        {
          backgroundColor: phone ? c.grouped : c.background,
          borderColor: phone ? c.accent : c.separator,
        },
        phone
          ? [styles.sheetPhone, { paddingBottom: insets.bottom + spacing[8] }]
          : styles.sheetCar,
      ]}
    >
      {!phone && onSkip ? (
        <View style={styles.skipCar}>
          <SkipButton onPress={onSkip} />
        </View>
      ) : null}
      <View style={[styles.copy, !phone && { flex: 1, justifyContent: 'center' }]}>
        {dots && dots.count > 1 ? <Dots index={dots.index} count={dots.count} /> : null}
        <Morph id={stepKey} mode="text">
          <Text
            variant="largeTitle"
            style={[phone ? styles.titlePhone : styles.titleCar, phone && styles.center]}
          >
            {title}
          </Text>
        </Morph>
        <Morph id={stepKey} mode="text" delay={60}>
          <Text
            variant="body"
            tone="secondary"
            style={[phone ? styles.textPhone : styles.textCar, phone && styles.center]}
          >
            {text}
          </Text>
        </Morph>
      </View>
      <View style={styles.actions}>{actions}</View>
    </View>
  );

  return (
    <View style={[styles.page, { backgroundColor: c.background, paddingTop: insets.top }]}>
      {!phone && <AuroraBackground />}
      {phone ? (
        <>
          {onSkip ? (
            <View style={[styles.skipPhone, { marginTop: insets.top }]}>
              <SkipButton onPress={onSkip} />
            </View>
          ) : null}
          {hero}
          {sheet}
        </>
      ) : (
        <View style={styles.row}>
          {hero}
          {sheet}
        </View>
      )}
    </View>
  );
}

/** Reduz a cena (560 × 460) por igual para caber no espaço que sobrar. */
function Fit({ children }: { children: ReactNode }) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const k = Math.min((size.w - 32) / SCENE_W, (size.h - 16) / SCENE_H, 1.5);
  return (
    <View
      style={styles.fit}
      onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
    >
      {k > 0 ? (
        <View style={{ width: SCENE_W, height: SCENE_H, transform: [{ scale: k }] }}>
          {children}
        </View>
      ) : null}
    </View>
  );
}

/** Pontos de página: o atual vira uma pílula (a largura anda por mola). */
function Dots({ index, count }: { index: number; count: number }) {
  const phone = usePhone();
  return (
    <View style={[styles.dots, { justifyContent: phone ? 'center' : 'flex-start' }]}>
      {Array.from({ length: count }, (_, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: páginas fixas
        <Dot key={i} active={i === index} />
      ))}
    </View>
  );
}

function Dot({ active }: { active: boolean }) {
  const c = useColors();
  const w = useSpring(active ? 1 : 0);
  return (
    <Animated.View
      style={[
        styles.dot,
        {
          backgroundColor: active ? c.text : c.textTertiary,
          transform: [{ scaleX: w.interpolate({ inputRange: [0, 1], outputRange: [1, 3] }) }],
          marginHorizontal: active ? 14 : 0,
        },
      ]}
    />
  );
}

function SkipButton({ onPress }: { onPress: () => void }) {
  return (
    <Touchable accessibilityRole="button" onPress={onPress} style={styles.skip}>
      <Text variant="headline" tone="secondary" style={{ fontSize: 28, lineHeight: 34 }}>
        Pular
      </Text>
    </Touchable>
  );
}

/**
 * Botão grande da folha. `primary` = branco sobre o escuro (como "Get Started" da
 * referência); `plain` = só o texto, para a segunda opção ("Agora não").
 */
export function StageButton({
  label,
  onPress,
  variant = 'primary',
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'plain';
}) {
  const c = useColors();
  const phone = usePhone();
  const height = phone ? 112 : 108;
  const primary = variant === 'primary';
  return (
    <Touchable
      accessibilityRole="button"
      onPress={onPress}
      scaleTo={0.97}
      style={[
        styles.button,
        {
          height: primary ? height : 80,
          // Concêntrico com a folha: raio dela menos o espaçamento até o botão.
          borderRadius: primary ? Math.min(height / 2, SHEET_R - 24) : 40,
          backgroundColor: primary ? c.text : 'transparent',
        },
      ]}
    >
      <Text
        variant="title2"
        color={primary ? c.background : c.textSecondary}
        style={{ fontSize: 32, lineHeight: 38 }}
      >
        {label}
      </Text>
    </Touchable>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  row: { flex: 1, flexDirection: 'row' },
  top: { alignItems: 'center' },
  topPhone: { paddingTop: spacing[4], height: 110, justifyContent: 'center' },
  topCar: { position: 'absolute', top: spacing[8], left: spacing[8], zIndex: 1 },
  fit: { flex: 1, alignItems: 'center', justifyContent: 'center', overflow: 'visible' },
  sheet: { gap: spacing[8] },
  sheetPhone: {
    borderTopLeftRadius: SHEET_R,
    borderTopRightRadius: SHEET_R,
    borderTopWidth: RIM,
    borderLeftWidth: RIM,
    borderRightWidth: RIM,
    paddingHorizontal: 48,
    paddingTop: spacing[10],
  },
  sheetCar: {
    width: 640,
    margin: spacing[6],
    borderRadius: 56,
    borderWidth: 2,
    paddingHorizontal: 56,
    paddingVertical: spacing[8],
  },
  copy: { gap: spacing[5], alignItems: 'stretch' },
  center: { textAlign: 'center' },
  titlePhone: { fontSize: 58, lineHeight: 64, letterSpacing: -0.8, minHeight: 128 },
  titleCar: { fontSize: 52, lineHeight: 58, letterSpacing: -0.8, minHeight: 116 },
  textPhone: { fontSize: 30, lineHeight: 40, minHeight: 80 },
  textCar: { fontSize: 28, lineHeight: 38, minHeight: 114 },
  actions: { gap: spacing[2] },
  dots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    height: 24,
  },
  dot: { width: 12, height: 12, borderRadius: 6 },
  skip: { height: 80, paddingHorizontal: 24, justifyContent: 'center' },
  skipPhone: { position: 'absolute', top: spacing[4] + 15, right: 24, zIndex: 2 },
  skipCar: { position: 'absolute', top: spacing[6], right: spacing[6], zIndex: 2 },
  button: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing[8] },
});
