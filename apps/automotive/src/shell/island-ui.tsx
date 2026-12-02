import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, ReactNode } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  type TextStyle,
  View,
  type ViewStyle,
} from 'react-native';
import { FONT, layout } from '../theme';

/**
 * Peças da ilha dinâmica aberta, no Design System da Apple (02/12/2026, rodada 2: o usuário
 * pediu o conteúdo da ilha refeito "100% Apple", sem reaproveitar os cartões antigos).
 *
 * - Cores de sistema do modo escuro do iOS (a ilha é sempre preta): rótulo branco,
 *   secundário/terciário em branco translúcido, preenchimentos cinza do sistema, azul,
 *   verde e vermelho do sistema.
 * - Tipografia SF Pro nos estilos de texto do iOS (Title 2, Headline, Body, Subheadline,
 *   Footnote), em escala de carro (1 pt ≈ 1,6 unidade da tela de 1600×900).
 * - Botões em cápsula (como nas Live Activities), linhas agrupadas com separador fino e
 *   bordas concêntricas com a ilha.
 */
export const pt = (v: number) => Math.round(v * 1.6);

export const IOS = {
  label: '#FFFFFF',
  secondary: 'rgba(235,235,245,0.6)',
  tertiary: 'rgba(235,235,245,0.3)',
  separator: 'rgba(84,84,88,0.65)',
  /** Fundo das linhas agrupadas e dos botões (secondarySystemBackground). */
  group: '#1C1C1E',
  /** Botões em cápsula (tertiarySystemFill sobre preto). */
  fill: '#2C2C2E',
  blue: '#0A84FF',
  blueSoft: 'rgba(10,132,255,0.28)',
  green: '#30D158',
  red: '#FF453A',
  orange: '#FF9F0A',
} as const;

/** Margem interna da ilha aberta e raio dela: tudo dentro é concêntrico com isso. */
export const ISLAND_PAD = pt(15);
export const ISLAND_R = layout.pageRadius;
/** Raio das peças de dentro (concêntrico: raio da ilha − margem). */
export const INNER_R = ISLAND_R - ISLAND_PAD;
/** Altura máxima do conteúdo aberto (até perto do menu do rodapé). */
export const ISLAND_MAX = layout.height - layout.dockHeight - 40;

export const T = StyleSheet.create({
  largeTitle: {
    fontFamily: FONT.displayBold,
    fontSize: pt(28),
    lineHeight: pt(34),
    color: IOS.label,
  },
  title2: { fontFamily: FONT.displayBold, fontSize: pt(22), lineHeight: pt(28), color: IOS.label },
  title3: {
    fontFamily: FONT.displaySemibold,
    fontSize: pt(20),
    lineHeight: pt(25),
    color: IOS.label,
  },
  headline: {
    fontFamily: FONT.displaySemibold,
    fontSize: pt(17),
    lineHeight: pt(22),
    color: IOS.label,
  },
  body: { fontFamily: FONT.displayRegular, fontSize: pt(17), lineHeight: pt(22), color: IOS.label },
  subhead: {
    fontFamily: FONT.displayRegular,
    fontSize: pt(15),
    lineHeight: pt(20),
    color: IOS.secondary,
  },
  footnote: {
    fontFamily: FONT.textRegular,
    fontSize: pt(13),
    lineHeight: pt(18),
    color: IOS.secondary,
  },
  footnoteStrong: {
    fontFamily: FONT.textSemibold,
    fontSize: pt(13),
    lineHeight: pt(18),
    color: IOS.secondary,
  },
});

type IconName = ComponentProps<typeof Ionicons>['name'];

/** Botão em cápsula (largo), com ícone e texto, como os das Live Activities. */
export function Capsule({
  label,
  icon,
  leading,
  onPress,
  tint = IOS.fill,
  color = IOS.label,
  height = pt(44),
  style,
  accessibilityLabel,
}: {
  label: string;
  icon?: IconName;
  /** Ícone próprio (ex.: logo do WhatsApp) no lugar do símbolo. */
  leading?: ReactNode;
  onPress: () => void;
  tint?: string;
  color?: string;
  height?: number;
  style?: ViewStyle;
  accessibilityLabel?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.capsule,
        { height, borderRadius: height / 2, backgroundColor: tint, opacity: pressed ? 0.7 : 1 },
        style,
      ]}
    >
      {leading ?? (icon ? <Ionicons name={icon} size={pt(19)} color={color} /> : null)}
      <Text numberOfLines={1} style={[T.headline, { color }]}>
        {label}
      </Text>
    </Pressable>
  );
}

/** Botão redondo só com ícone (voltar, fechar, setas). */
export function Round({
  icon,
  onPress,
  label,
  size = pt(36),
  tint = IOS.fill,
  color = IOS.label,
  iconSize,
}: {
  icon: IconName;
  onPress: () => void;
  label: string;
  size?: number;
  tint?: string;
  color?: string;
  iconSize?: number;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [
        styles.round,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: tint },
        pressed && { opacity: 0.7 },
      ]}
    >
      <Ionicons name={icon} size={iconSize ?? Math.round(size * 0.5)} color={color} />
    </Pressable>
  );
}

/** Cabeçalho de uma tela dentro da ilha: voltar (opcional), título e ação à direita. */
export function IslandHeader({
  title,
  subtitle,
  onBack,
  right,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  right?: ReactNode;
}) {
  return (
    <View style={styles.header}>
      {onBack && <Round icon="chevron-back" label="Voltar" onPress={onBack} />}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={1} style={T.title2}>
          {title}
        </Text>
        {subtitle ? (
          <Text numberOfLines={1} style={T.subhead}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right}
    </View>
  );
}

/** Grupo de linhas do iOS (inset grouped) com separadores finos entre elas. */
export function Group({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[styles.group, style]}>{children}</View>;
}

/** Linha de lista do iOS: ícone/foto, título, subtítulo e acessório (chevron por padrão). */
export function ListRow({
  title,
  subtitle,
  leading,
  accessory,
  onPress,
  first,
  titleStyle,
}: {
  title: string;
  subtitle?: string;
  leading?: ReactNode;
  accessory?: ReactNode;
  onPress?: () => void;
  first?: boolean;
  titleStyle?: TextStyle;
}) {
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: '#2C2C2E' }]}
    >
      {leading}
      <View style={[styles.rowText, !first && styles.rowLine]}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text numberOfLines={1} style={[T.body, titleStyle]}>
            {title}
          </Text>
          {subtitle ? (
            <Text numberOfLines={2} style={T.subhead}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {accessory ??
          (onPress ? <Ionicons name="chevron-forward" size={pt(17)} color={IOS.tertiary} /> : null)}
      </View>
    </Pressable>
  );
}

/** Ícone de linha no estilo dos Ajustes do iOS: símbolo branco num quadrado arredondado. */
export function RowIcon({ icon, tint }: { icon: IconName; tint: string }) {
  return (
    <View style={[styles.rowIcon, { backgroundColor: tint }]}>
      <Ionicons name={icon} size={pt(18)} color="#FFFFFF" />
    </View>
  );
}

/** Foto redonda (ou iniciais em cinza, como nos Contatos do iOS). */
export function Face({ name, photo, size }: { name: string; photo?: string; size: number }) {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();
  if (photo)
    return (
      <Image
        source={{ uri: photo }}
        style={{ width: size, height: size, borderRadius: size / 2 }}
      />
    );
  return (
    <View
      style={[styles.face, { width: size, height: size, borderRadius: size / 2 }]}
      accessibilityLabel={name}
    >
      <Text
        style={{
          fontFamily: FONT.displaySemibold,
          fontSize: Math.round(size * 0.4),
          color: '#FFFFFF',
        }}
      >
        {initials}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  capsule: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: pt(7),
    paddingHorizontal: pt(16),
  },
  round: { alignItems: 'center', justifyContent: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: pt(10) },
  group: { backgroundColor: IOS.group, borderRadius: INNER_R, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: pt(12),
    paddingLeft: pt(14),
  },
  rowText: {
    flex: 1,
    minHeight: pt(52),
    flexDirection: 'row',
    alignItems: 'center',
    gap: pt(8),
    paddingVertical: pt(9),
    paddingRight: pt(14),
  },
  rowLine: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: IOS.separator },
  rowIcon: {
    width: pt(30),
    height: pt(30),
    borderRadius: pt(7),
    alignItems: 'center',
    justifyContent: 'center',
  },
  face: { backgroundColor: '#636366', alignItems: 'center', justifyContent: 'center' },
});
