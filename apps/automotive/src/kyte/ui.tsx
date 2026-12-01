import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, ReactNode } from 'react';
import {
  Image,
  Text as RNText,
  type StyleProp,
  StyleSheet,
  TextInput,
  type TextStyle,
  View,
  type ViewStyle,
} from 'react-native';
import { usePhone, useSystemInsets, useTabBarSpace } from '../layout/form-factor';
import { FONT } from '../theme';
import { Touchable } from '../ui/primitives';
import { Spinner } from '../ui/spinner';

/**
 * Peças visuais das telas do Kyte no GoClient. Desde 01/12/2026 seguem o design system da
 * Apple (iOS 26, modo claro): fundo agrupado #F2F2F7, cartões brancos, rótulos com as cores
 * de sistema e o azul do sistema como acento (antes: verde e azul-ardósia do Kyte). Os nomes
 * das chaves ficaram os antigos para não mexer em todas as telas.
 */
export const KY = {
  /** Acento (systemBlue). */
  green: '#007AFF',
  greenInk: '#007AFF',
  /** Superfícies escuras (barra de totais, botão de ação forte): quase preto do iOS. */
  navy: '#1C1C1E',
  night: '#000000',
  /** label / secondaryLabel / tertiaryLabel do iOS, opacos sobre o branco. */
  ink: '#000000',
  sub: '#8A8A8E',
  faint: '#C4C4C7',
  bg: '#F2F2F7',
  card: '#FFFFFF',
  line: '#E5E5EA',
  chip: '#F2F2F7',
  red: '#FF3B30',
  wa: '#25D366',
};

export type IconName = ComponentProps<typeof Ionicons>['name'];

/** Tamanhos de letra e de linha: celular (720 de largura) e multimídia (1600×900). */
export function useKySize() {
  const phone = usePhone();
  return phone
    ? {
        phone,
        // 27/11: um pouco maior no celular (pedido do usuário: "tá bem pequeno").
        title: 44,
        big: 38,
        body: 29,
        row: 31,
        sub: 24,
        small: 22,
        icon: 38,
        rowH: 120,
        thumb: 96,
        pad: 28,
        radius: 18,
      }
    : // Multimídia: tudo bem maior, para tocar com o carro em movimento (alvos de 96+).
      {
        phone,
        title: 50,
        big: 42,
        body: 33,
        row: 40,
        sub: 29,
        small: 24,
        icon: 46,
        // Linhas de lista (produtos, clientes, venda) bem altas: alvo de toque de 148.
        rowH: 148,
        thumb: 116,
        pad: 32,
        radius: 24,
      };
}

export function Text({
  children,
  size,
  weight = 'regular',
  color = KY.ink,
  style,
  lines,
}: {
  children: ReactNode;
  size: number;
  weight?: 'regular' | 'medium' | 'semibold' | 'bold';
  color?: string;
  style?: StyleProp<TextStyle>;
  lines?: number;
}) {
  const family =
    weight === 'bold'
      ? FONT.displayBold
      : weight === 'semibold'
        ? FONT.displaySemibold
        : weight === 'medium'
          ? FONT.displayMedium
          : FONT.displayRegular;
  return (
    <RNText
      numberOfLines={lines}
      style={[{ fontFamily: family, fontSize: size, lineHeight: size * 1.22, color }, style]}
    >
      {children}
    </RNText>
  );
}

export function KIcon({
  name,
  size,
  color = KY.ink,
}: {
  name: IconName;
  size: number;
  color?: string;
}) {
  return <Ionicons name={name} size={size} color={color} />;
}

/** Cabeçalho: ☰ (menu das seções) | título, e ações à direita. */
export function Header({
  title,
  onMenu,
  onBack,
  right,
  dark = false,
}: {
  title: string;
  onMenu?: () => void;
  onBack?: () => void;
  right?: ReactNode;
  dark?: boolean;
}) {
  const s = useKySize();
  // Celular: o cabeçalho começa embaixo da câmera (a tela vai de ponta a ponta).
  const top = useSystemInsets().top;
  const ink = dark ? '#FFFFFF' : KY.ink;
  return (
    <View
      style={[
        styles.header,
        {
          paddingHorizontal: s.pad,
          height: (s.phone ? 96 : 124) + (s.phone ? top : 0),
          paddingTop: s.phone ? top : 0,
        },
      ]}
    >
      {onBack ? (
        // Voltar no azul do sistema, como na barra de navegação do iOS.
        <IconButton
          icon="chevron-back"
          onPress={onBack}
          color={dark ? ink : KY.green}
          label="Voltar"
        />
      ) : onMenu ? (
        <IconButton icon="menu" onPress={onMenu} color={ink} label="Menu do Kyte" />
      ) : null}
      <Text size={s.title} weight="bold" color={ink} lines={1} style={{ flex: 1 }}>
        {title}
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>{right}</View>
    </View>
  );
}

export function IconButton({
  icon,
  onPress,
  color = KY.ink,
  label,
  size,
}: {
  icon: IconName;
  onPress: () => void;
  color?: string;
  label: string;
  size?: number;
}) {
  const s = useKySize();
  const box = s.phone ? 64 : 100;
  return (
    <Touchable
      onPress={onPress}
      accessibilityLabel={label}
      style={{ width: box, height: box, alignItems: 'center', justifyContent: 'center' }}
    >
      <KIcon name={icon} size={size ?? s.icon + 6} color={color} />
    </Touchable>
  );
}

/** Botão verde quadrado (o "+" do Kyte). */
export function PlusButton({ onPress, label }: { onPress: () => void; label: string }) {
  const s = useKySize();
  const box = s.phone ? 72 : 100;
  return (
    <Touchable
      onPress={onPress}
      accessibilityLabel={label}
      style={{
        width: box,
        height: box,
        borderRadius: box / 2,
        backgroundColor: KY.green,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <KIcon name="add" size={s.icon + 14} color="#FFFFFF" />
    </Touchable>
  );
}

export function GreenButton({
  label,
  onPress,
  icon,
  style,
  height,
}: {
  label: string;
  onPress: () => void;
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
  height?: number;
}) {
  const s = useKySize();
  return (
    <Touchable
      onPress={onPress}
      style={[
        {
          height: height ?? (s.phone ? 88 : 128),
          // Cápsula, como os botões do iOS 26.
          borderRadius: 999,
          backgroundColor: KY.green,
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          gap: 12,
        },
        style,
      ]}
    >
      {icon && <KIcon name={icon} size={s.icon} color="#FFFFFF" />}
      <Text size={s.big} weight="semibold" color="#FFFFFF">
        {label}
      </Text>
    </Touchable>
  );
}

export function SearchField({
  value,
  onChange,
  placeholder,
  style,
}: {
  value: string;
  onChange: (t: string) => void;
  placeholder: string;
  style?: StyleProp<ViewStyle>;
}) {
  const s = useKySize();
  return (
    <View
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 14,
          height: s.phone ? 76 : 100,
          borderRadius: 999,
          backgroundColor: 'rgba(118,118,128,0.12)',
          paddingHorizontal: 24,
        },
        style,
      ]}
    >
      <KIcon name="search" size={s.icon} color={KY.sub} />
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={KY.faint}
        autoCorrect={false}
        style={{
          flex: 1,
          minWidth: 0,
          width: 0,
          fontFamily: FONT.textRegular,
          fontSize: s.body,
          color: KY.ink,
          paddingVertical: 0,
        }}
      />
      {value ? (
        <Touchable onPress={() => onChange('')} accessibilityLabel="Limpar busca">
          <KIcon name="close-circle" size={s.icon - 4} color={KY.faint} />
        </Touchable>
      ) : null}
    </View>
  );
}

/** Abas (ITENS / DETALHES ...) como o controle segmentado do iOS: trilho cinza em cápsula. */
export function Tabs<K extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: { key: K; label: string; icon: IconName }[];
  value: K;
  onChange: (k: K) => void;
}) {
  const s = useKySize();
  const h = s.phone ? 72 : 100;
  return (
    <View
      style={{
        flexDirection: 'row',
        backgroundColor: 'rgba(118,118,128,0.12)',
        borderRadius: h / 2,
        padding: 4,
      }}
    >
      {tabs.map((t) => {
        const on = t.key === value;
        return (
          <Touchable
            key={t.key}
            onPress={() => onChange(t.key)}
            scaleTo={0.98}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            style={{
              flex: 1,
              height: h - 8,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              borderRadius: (h - 8) / 2,
              backgroundColor: on ? KY.card : 'transparent',
              shadowColor: '#000',
              shadowOpacity: on ? 0.1 : 0,
              shadowRadius: 6,
              shadowOffset: { width: 0, height: 2 },
              elevation: on ? 2 : 0,
            }}
          >
            <KIcon name={t.icon} size={s.icon - 6} color={KY.ink} />
            <Text size={s.sub} weight={on ? 'semibold' : 'medium'} color={KY.ink}>
              {sentence(t.label)}
            </Text>
          </Touchable>
        );
      })}
    </View>
  );
}

/** "ITENS" → "Itens": o iOS não usa rótulos em caixa alta. */
function sentence(label: string): string {
  return label === label.toUpperCase() ? label.charAt(0) + label.slice(1).toLowerCase() : label;
}

/** Miniatura do produto: a foto, ou o começo do nome num quadrado escuro (como no Kyte). */
export function Thumb({
  image,
  name,
  size,
  radius = 10,
}: {
  image: string;
  name: string;
  size: number;
  /** Raio concêntrico com a linha que contém a miniatura. */
  radius?: number;
}) {
  if (image)
    return (
      <Image
        source={{ uri: image }}
        style={{ width: size, height: size, borderRadius: radius, backgroundColor: KY.line }}
      />
    );
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        backgroundColor: '#AEAEB2',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      <Text size={size * 0.22} color="#FFFFFF" lines={1}>
        {name.split(' ')[0]?.slice(0, 7)}
      </Text>
    </View>
  );
}

/** Barra escura do rodapé (totais). */
export function FooterBar({ children }: { children: ReactNode }) {
  const s = useKySize();
  // Celular: a barra desce até a borda, por trás da barra de abas flutuante.
  const tab = useTabBarSpace();
  return (
    <View
      style={{
        backgroundColor: KY.navy,
        borderRadius: s.phone ? 0 : 16,
        marginHorizontal: s.phone ? 0 : s.pad,
        marginBottom: s.phone ? 0 : 18,
        paddingHorizontal: s.pad + 8,
        paddingTop: s.phone ? 22 : 18,
        paddingBottom: s.phone ? tab + 10 : 18,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 20,
      }}
    >
      {children}
    </View>
  );
}

/** Carregando / erro / vazio, com o caminho de saída. */
export function State({
  loading,
  error,
  empty,
  onRetry,
  onOpenKyte,
}: {
  loading?: boolean;
  error?: string | null;
  empty?: string;
  onRetry?: () => void;
  onOpenKyte?: () => void;
}) {
  const s = useKySize();
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center', padding: 40, gap: 18, flex: 1 }}>
      {loading ? (
        <>
          <Spinner color={KY.green} />
          <Text size={s.body} color={KY.sub}>
            Lendo os dados do Kyte…
          </Text>
        </>
      ) : (
        <>
          <Text size={s.body} color={KY.sub} style={{ textAlign: 'center', maxWidth: 760 }}>
            {error ?? empty}
          </Text>
          <View style={{ flexDirection: 'row', gap: 14 }}>
            {onRetry && <SmallButton label="Tentar de novo" icon="refresh" onPress={onRetry} />}
            {onOpenKyte && (
              <SmallButton label="Abrir no Kyte" icon="open-outline" onPress={onOpenKyte} />
            )}
          </View>
        </>
      )}
    </View>
  );
}

export function SmallButton({
  label,
  icon,
  onPress,
  tone = 'light',
}: {
  label: string;
  icon?: IconName;
  onPress: () => void;
  tone?: 'light' | 'green' | 'dark' | 'danger';
}) {
  const s = useKySize();
  const bg = { light: KY.card, green: KY.green, dark: KY.navy, danger: KY.red }[tone];
  const ink = tone === 'light' ? KY.ink : '#FFFFFF';
  return (
    <Touchable
      onPress={onPress}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingHorizontal: s.phone ? 24 : 32,
        height: s.phone ? 68 : 96,
        borderRadius: 999,
        backgroundColor: bg,
        borderWidth: tone === 'light' ? 1 : 0,
        borderColor: KY.line,
      }}
    >
      {icon && <KIcon name={icon} size={s.icon - 6} color={ink} />}
      <Text size={s.sub} weight="semibold" color={ink}>
        {label}
      </Text>
    </Touchable>
  );
}

export const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  divider: { width: 2, height: 60, marginRight: 6 },
});
