import Ionicons from '@expo/vector-icons/Ionicons';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import {
  type ComponentProps,
  createContext,
  type ReactNode,
  useContext,
  useRef,
  useState,
} from 'react';
import {
  Animated,
  Platform,
  Pressable,
  type PressableProps,
  Text as RNText,
  type TextProps as RNTextProps,
  type StyleProp,
  StyleSheet,
  TextInput,
  View,
  type ViewProps,
  type ViewStyle,
} from 'react-native';
import { usePhone } from '../layout/form-factor';
import { layout, nativeDriver, spacing, type TypeVariant, type, useColors } from '../theme';
import { LIVE_BLUR, useBlurTarget } from './blur-target';
import { useSpring, useTween } from './motion';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export function Icon({
  name,
  size = 30,
  color,
}: {
  name: IconName;
  size?: number;
  color?: string;
}) {
  const c = useColors();
  return <Ionicons name={name} size={size} color={color ?? c.text} />;
}

/* ---------------- Texto ---------------- */

type Tone = 'primary' | 'secondary' | 'tertiary' | 'accent' | 'success' | 'danger';

export interface TextProps extends RNTextProps {
  variant?: TypeVariant;
  tone?: Tone;
  color?: string;
}

export function Text({ variant = 'body', tone = 'primary', color, style, ...rest }: TextProps) {
  const c = useColors();
  const toneColor = {
    primary: c.text,
    secondary: c.textSecondary,
    tertiary: c.textTertiary,
    accent: c.accent,
    success: c.success,
    danger: c.danger,
  }[tone];
  return <RNText style={[type[variant], { color: color ?? toneColor }, style]} {...rest} />;
}

/* ---------------- Toque ---------------- */

/**
 * Área tocável com a resposta do CarPlay: leve redução por mola ao pressionar e retorno
 * elástico ao soltar.
 */
export function Touchable({
  style,
  children,
  scaleTo = 0.96,
  ...rest
}: PressableProps & {
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
  scaleTo?: number;
}) {
  const s = useRef(new Animated.Value(1)).current;
  const to = (v: number) =>
    Animated.spring(s, {
      toValue: v,
      damping: 18,
      stiffness: 420,
      useNativeDriver: nativeDriver,
    }).start();
  return (
    <AnimatedPressable
      {...rest}
      onPressIn={(e) => {
        to(scaleTo);
        rest.onPressIn?.(e);
      }}
      onPressOut={(e) => {
        to(1);
        rest.onPressOut?.(e);
      }}
      style={[style, { transform: [{ scale: s }] }]}
    >
      {children}
    </AnimatedPressable>
  );
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/* ---------------- Botões ---------------- */

type ButtonVariant = 'filled' | 'tinted' | 'gray' | 'plain' | 'destructive';

export function Button({
  label,
  icon,
  variant = 'filled',
  size = 'lg',
  style,
  ...rest
}: Omit<PressableProps, 'style' | 'children'> & {
  label: string;
  icon?: IconName;
  variant?: ButtonVariant;
  /** `xl`: ícone e texto maiores, para botões grandes de toque no carro. */
  size?: 'md' | 'lg' | 'xl';
  style?: StyleProp<ViewStyle>;
}) {
  const c = useColors();
  const look: Record<ButtonVariant, { bg: string; fg: string }> = {
    filled: { bg: c.accent, fg: c.onAccent },
    tinted: {
      bg: c.mode === 'dark' ? 'rgba(10,132,255,0.22)' : 'rgba(0,122,255,0.12)',
      fg: c.accent,
    },
    gray: { bg: c.fill, fg: c.text },
    plain: { bg: 'transparent', fg: c.accent },
    destructive: {
      bg: c.mode === 'dark' ? 'rgba(255,69,58,0.2)' : 'rgba(255,59,48,0.12)',
      fg: c.danger,
    },
  };
  const l = look[variant];
  return (
    <Touchable
      accessibilityRole="button"
      {...rest}
      style={[
        styles.button,
        {
          height: size === 'md' ? layout.touch - 4 : 84,
          // iOS 26: botões em cápsula.
          borderRadius: size === 'md' ? (layout.touch - 4) / 2 : 42,
          backgroundColor: l.bg,
          opacity: rest.disabled ? 0.4 : 1,
        },
        style,
      ]}
    >
      {icon && (
        <Icon name={icon} size={size === 'xl' ? 44 : size === 'lg' ? 32 : 28} color={l.fg} />
      )}
      <Text
        variant="headline"
        color={l.fg}
        style={size === 'xl' ? { fontSize: 34, lineHeight: 40 } : undefined}
      >
        {label}
      </Text>
    </Touchable>
  );
}

export function IconButton({
  icon,
  size = layout.touch,
  iconSize = 32,
  variant = 'plain',
  color,
  style,
  ...rest
}: Omit<PressableProps, 'style' | 'children'> & {
  icon: IconName;
  size?: number;
  iconSize?: number;
  variant?: 'plain' | 'gray' | 'inverse';
  color?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const c = useColors();
  const bg = variant === 'gray' ? c.fill : variant === 'inverse' ? c.text : 'transparent';
  const fg = color ?? (variant === 'inverse' ? (c.mode === 'dark' ? '#000' : '#FFF') : c.text);
  return (
    <Touchable
      accessibilityRole="button"
      scaleTo={0.9}
      {...rest}
      style={[
        { width: size, height: size, borderRadius: size / 2, backgroundColor: bg },
        styles.center,
        style,
      ]}
    >
      <Icon name={icon} size={iconSize} color={fg} />
    </Touchable>
  );
}

/* ---------------- Identidade ---------------- */

/** Avatar no estilo do app Contatos: iniciais brancas sobre degradê cinza. */
export function Avatar({
  name,
  size = 64,
  square = false,
  radius,
  colors = ['#A6ABB8', '#858994'],
}: {
  name: string;
  size?: number;
  square?: boolean;
  /** Raio dos cantos (para seguir as bordas concêntricas de quem o contém). */
  radius?: number;
  /** Degradê do fundo (padrão: cinza). */
  colors?: readonly [string, string];
}) {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();
  return (
    <LinearGradient
      colors={colors}
      style={[
        styles.center,
        {
          width: size,
          height: size,
          borderRadius: radius ?? (square ? size * 0.26 : size / 2),
        },
      ]}
    >
      <RNText
        style={[
          type.headline,
          { color: '#FFFFFF', fontSize: size * 0.38, lineHeight: size * 0.46 },
        ]}
      >
        {initials}
      </RNText>
    </LinearGradient>
  );
}

/** Ícone de app (squircle colorido com glifo branco), como no CarPlay e nos Ajustes. */
export function AppIcon({
  icon,
  color,
  size = 64,
  glyph = '#FFFFFF',
}: {
  icon: IconName;
  color: string;
  size?: number;
  glyph?: string;
}) {
  return (
    <LinearGradient
      colors={[lighten(color, 0.18), color]}
      style={[styles.center, { width: size, height: size, borderRadius: size * 0.235 }]}
    >
      <Ionicons name={icon} size={size * 0.56} color={glyph} />
    </LinearGradient>
  );
}

/* ---------------- Controles ---------------- */

export function Chip({
  label,
  icon,
  selected = false,
  accent,
  onAccent,
  onPress,
}: {
  label: string;
  icon?: IconName;
  selected?: boolean;
  accent?: string;
  onAccent?: string;
  onPress?: () => void;
}) {
  const c = useColors();
  const bg = selected ? (accent ?? c.text) : c.fill;
  const fg = selected ? (onAccent ?? (c.mode === 'dark' ? '#000' : '#FFF')) : c.text;
  return (
    <Touchable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.chip, { backgroundColor: bg }]}
    >
      {icon && <Icon name={icon} size={30} color={fg} />}
      <Text variant="bodyStrong" color={fg} style={{ fontSize: 28, lineHeight: 34 }}>
        {label}
      </Text>
    </Touchable>
  );
}

export function SearchField({
  placeholder,
  style,
  background,
  foreground,
  compact = false,
  value,
  onChangeText,
}: {
  placeholder: string;
  value?: string;
  onChangeText?: (text: string) => void;
  style?: StyleProp<ViewStyle>;
  background?: string;
  foreground?: string;
  /** Tamanho menor (busca em listas). */
  compact?: boolean;
}) {
  const c = useColors();
  const fg = foreground ?? c.text;
  return (
    <View
      style={[
        styles.search,
        { backgroundColor: background ?? c.fill },
        compact && { height: 72, borderRadius: 36 },
        style,
      ]}
    >
      <Icon
        name="search"
        size={compact ? 28 : 34}
        color={foreground ? `${foreground}99` : c.textSecondary}
      />
      <TextInput
        placeholder={placeholder}
        value={value}
        onChangeText={onChangeText}
        returnKeyType="search"
        placeholderTextColor={foreground ? `${foreground}88` : c.textSecondary}
        style={[
          type.body,
          { flex: 1, color: fg, height: '100%', fontSize: compact ? 24 : 28 },
          webNoOutline,
        ]}
      />
    </View>
  );
}

/** Tira o contorno de foco do navegador; no Android/iOS não se aplica. */
const webNoOutline = (Platform.OS === 'web' ? { outlineStyle: 'none' } : null) as object;

/** Controle segmentado do iOS, com o "polegar" deslizando entre as opções. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  segmentWidth = 170,
}: {
  options: { value: T; label?: string; icon?: IconName }[];
  value: T;
  onChange: (value: T) => void;
  segmentWidth?: number;
}) {
  const c = useColors();
  const index = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );
  const x = useSpring(index * segmentWidth);
  return (
    <View
      style={[
        styles.segmented,
        { backgroundColor: c.fill, width: segmentWidth * options.length + 8 },
      ]}
    >
      <Animated.View
        style={[
          styles.thumb,
          {
            width: segmentWidth,
            backgroundColor: c.mode === 'dark' ? '#636366' : '#FFFFFF',
            transform: [{ translateX: x }],
          },
        ]}
      />
      {options.map((o) => (
        <Pressable
          key={o.value}
          accessibilityRole="button"
          accessibilityState={{ selected: o.value === value }}
          onPress={() => onChange(o.value)}
          style={[styles.segment, { width: segmentWidth }]}
        >
          {o.icon && <Icon name={o.icon} size={30} />}
          {o.label && (
            <Text
              variant="subhead"
              numberOfLines={1}
              style={
                segmentWidth < 150
                  ? { fontSize: 21, lineHeight: 26 }
                  : { fontSize: 31, lineHeight: 37 }
              }
            >
              {o.label}
            </Text>
          )}
        </Pressable>
      ))}
    </View>
  );
}

/** Interruptor do iOS com o botão deslizando por mola. */
export function Switch({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  const c = useColors();
  const phone = usePhone();
  // Multimídia: interruptor maior (132 × 80).
  const x = useSpring(value ? (phone ? 44 : 60) : 0);
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      style={[
        styles.switch,
        !phone && styles.switchCar,
        { backgroundColor: value ? c.success : c.fillStrong },
      ]}
    >
      <Animated.View
        style={[styles.knob, !phone && styles.knobCar, { transform: [{ translateX: x }] }]}
      />
    </Pressable>
  );
}

/* ---------------- Listas (inset grouped) ---------------- */

export function Group({
  children,
  style,
  inset = 24,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Recuo do separador (alinha com o texto quando há ícone/avatar à esquerda). */
  inset?: number;
}) {
  const c = useColors();
  const phone = usePhone();
  const items = (Array.isArray(children) ? children : [children]).filter(Boolean);
  return (
    <View
      style={[
        {
          backgroundColor: c.grouped,
          // iOS 26: listas agrupadas com cantos bem arredondados. Na multimídia o raio segue
          // a moldura da página (48 − 24 de margem), para as bordas ficarem concêntricas.
          borderRadius: phone ? GROUP_RADIUS_PHONE : layout.radius.lg,
          overflow: 'hidden',
        },
        style,
      ]}
    >
      {items.map((child, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: filhos estáticos
        <View key={i}>
          {i > 0 && <Separator inset={inset} />}
          {child}
        </View>
      ))}
    </View>
  );
}

export function Row({
  leading,
  title,
  subtitle,
  value,
  trailing,
  chevron,
  onPress,
  titleColor,
  footer,
}: {
  leading?: ReactNode;
  title: string;
  subtitle?: string;
  /** Abaixo do subtítulo (ex.: barra de progresso de um download). */
  footer?: ReactNode;
  value?: string;
  trailing?: ReactNode;
  chevron?: boolean;
  onPress?: () => void;
  titleColor?: string;
}) {
  const c = useColors();
  const phone = usePhone();
  const [pressed, setPressed] = useState(false);
  const t = phone ? rowTextPhone : rowText;
  const content = (
    <>
      {leading}
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="body" color={titleColor} numberOfLines={1} style={t.title}>
          {title}
        </Text>
        {subtitle && (
          <Text variant="caption" tone="secondary" numberOfLines={1} style={t.subtitle}>
            {subtitle}
          </Text>
        )}
        {footer}
      </View>
      {value && (
        <Text
          variant="body"
          tone="secondary"
          numberOfLines={1}
          style={[t.title, phone && { maxWidth: 200 }]}
        >
          {value}
        </Text>
      )}
      {trailing}
      {chevron && <Icon name="chevron-forward" size={phone ? 32 : 46} color={c.textTertiary} />}
    </>
  );
  // Sem ação, a linha é só um contêiner: controles dentro dela (interruptor, seletor)
  // continuam recebendo toques normalmente.
  const rowStyle = [styles.row, phone ? styles.rowPhone : styles.rowCar];
  if (!onPress) return <View style={rowStyle}>{content}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={[rowStyle, pressed && { backgroundColor: c.fill }]}
    >
      {content}
    </Pressable>
  );
}

/** Barra de progresso fina e arredondada (download da IA offline). */
export function ProgressBar({ value }: { value: number }) {
  const c = useColors();
  const phone = usePhone();
  const h = phone ? 6 : 10;
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}
      style={{
        height: h,
        borderRadius: h / 2,
        backgroundColor: c.fillStrong,
        overflow: 'hidden',
        marginTop: phone ? 6 : 10,
      }}
    >
      <View
        style={{
          width: `${Math.max(0, Math.min(1, value)) * 100}%`,
          height: h,
          borderRadius: h / 2,
          backgroundColor: c.accent,
        }}
      />
    </View>
  );
}

export function SectionHeader({ title, action }: { title: string; action?: ReactNode }) {
  const phone = usePhone();
  return (
    <View style={styles.sectionHeader}>
      <Text
        variant="subhead"
        tone="secondary"
        style={phone ? { fontSize: 25, lineHeight: 31 } : { fontSize: 32, lineHeight: 38 }}
      >
        {title}
      </Text>
      {action}
    </View>
  );
}

export function Separator({ inset = 0 }: { inset?: number }) {
  const c = useColors();
  return (
    <View
      style={{ height: StyleSheet.hairlineWidth, backgroundColor: c.separator, marginLeft: inset }}
    />
  );
}

/**
 * Cabeçalho de página com título grande, como no iOS: só o título, em SF Pro Display
 * Bold, com as ações à direita. O subtítulo (contexto da página) fica para leitores de
 * tela, sem poluir o topo.
 */
export function PageHeader({
  title,
  subtitle,
  right,
}: {
  title: string;
  subtitle?: string;
  right?: ReactNode;
}) {
  const phone = usePhone();
  return (
    <View style={styles.header}>
      <View style={{ flex: 1 }} accessibilityLabel={subtitle ? `${title}. ${subtitle}` : title}>
        <Text
          variant="largeTitle"
          accessibilityRole="header"
          numberOfLines={1}
          style={phone ? styles.largeTitlePhone : undefined}
        >
          {title}
        </Text>
      </View>
      {right}
    </View>
  );
}

/**
 * Desfoque do que está atrás. Na Web usa `backdrop-filter` com raio forte (o expo-blur
 * limita a ~20 px); no Android/iOS usa o BlurView nativo na intensidade máxima.
 */
export function Blur({ radius = 40, tint }: { radius?: number; tint: 'dark' | 'light' }) {
  if (Platform.OS === 'web') {
    const f = `blur(${radius.toFixed(1)}px) saturate(${100 + (80 * Math.min(radius, 40)) / 40}%)`;
    return (
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { backdropFilter: f, WebkitBackdropFilter: f } as object]}
      />
    );
  }
  // Android: sem desfoque ao vivo (ver LIVE_BLUR); quem usa já tem a cor de reserva.
  if (!LIVE_BLUR) return null;
  return <NativeBlur radius={radius} tint={tint} />;
}

/** Android/iOS: BlurView nativo apontando para a área de trás (ver ui/blur-target.tsx). */
function NativeBlur({ radius, tint }: { radius: number; tint: 'dark' | 'light' }) {
  const target = useBlurTarget();
  return (
    <BlurView
      tint={tint}
      intensity={Math.min(100, (radius / 40) * 100)}
      blurTarget={target ?? undefined}
      blurMethod={target ? 'dimezisBlurView' : 'none'}
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
    />
  );
}

/**
 * Material translúcido (estilo iOS): desfoque forte + camada de cor quase opaca, como na
 * referência do cartão do cliente. Usado sobre o mapa e na barra lateral.
 */
export function Material({
  style,
  children,
  radius = 44,
  ...rest
}: ViewProps & { radius?: number }) {
  const c = useColors();
  return (
    <View
      style={[{ overflow: 'hidden', borderWidth: 1, borderColor: c.material.border }, style]}
      {...rest}
    >
      <Blur radius={radius} tint={c.material.tint} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: c.material.fallback }]} />
      {children}
    </View>
  );
}

/** Fundo de janelas e pop-ups: desfoca toda a tela atrás (referência: imagem 1). */
/**
 * Fundo de janelas e pop-ups: desfoca a tela atrás (referência: imagem 1).
 * `progress` (0→1) aumenta o raio do desfoque e o tom aos poucos, para que o desfoque
 * entre e saia numa transição — e não de uma vez.
 */
export function BlurBackdrop({
  onPress,
  to = 1,
  duration = 340,
}: {
  onPress?: () => void;
  /** Para onde o desfoque caminha (1 = aberto, 0 = fechando), com a curva de `useTween`. */
  to?: number;
  duration?: number;
}) {
  const c = useColors();
  // O passo a passo do desfoque fica só aqui dentro: a janela por cima não é redesenhada
  // a cada quadro (importante na multimídia, que tem pouco processador).
  const progress = useTween(to, duration);
  const tint =
    c.mode === 'dark' ? `rgba(0,0,0,${0.35 * progress})` : `rgba(200,200,206,${0.35 * progress})`;
  return (
    <Pressable accessibilityLabel="Fechar janela" onPress={onPress} style={StyleSheet.absoluteFill}>
      <Blur radius={22 * progress} tint={c.material.tint} />
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: tint }]} />
    </Pressable>
  );
}

function lighten(hex: string, amount: number): string {
  const n = Number.parseInt(hex.slice(1), 16);
  const ch = (shift: number) => {
    const v = (n >> shift) & 0xff;
    return Math.round(v + (255 - v) * amount)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${ch(16)}${ch(8)}${ch(0)}`;
}

/** Raio das listas agrupadas no celular (≈ 26 pt do iOS 26 na tela de 720). */
const GROUP_RADIUS_PHONE = 44;

/** Textos das linhas de lista, maiores para tocar e ler no carro. */
const rowText = StyleSheet.create({
  title: { fontSize: 38, lineHeight: 46 },
  subtitle: { fontSize: 29, lineHeight: 36 },
});
/** Celular em pé: medidas do iOS (corpo 17 pt, legenda 15 pt) na tela de 720. */
const rowTextPhone = StyleSheet.create({
  title: { fontSize: 31, lineHeight: 38 },
  subtitle: { fontSize: 26, lineHeight: 32 },
});

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[3],
    paddingHorizontal: spacing[8],
    borderRadius: layout.radius.md,
  },
  chip: {
    height: 80,
    paddingHorizontal: spacing[8],
    borderRadius: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  // Campo de busca em cápsula, como no iOS 26.
  search: {
    height: 88,
    borderRadius: 44,
    paddingHorizontal: spacing[6],
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
  },
  // iOS 26: controle segmentado em cápsula, com o polegar também em cápsula (concêntrico).
  segmented: { height: 84, borderRadius: 42, padding: 4, flexDirection: 'row' },
  thumb: {
    position: 'absolute',
    top: 4,
    left: 4,
    bottom: 4,
    borderRadius: 38,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  segment: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[2],
  },
  switch: { width: 112, height: 68, borderRadius: 34, padding: 4 },
  switchCar: { width: 152, height: 92, borderRadius: 46 },
  knobCar: { width: 84, height: 84, borderRadius: 42 },
  knob: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[6],
    minHeight: 112,
    paddingHorizontal: spacing[6],
    paddingVertical: spacing[4],
  },
  // Celular: altura de célula do iOS (44 pt sem subtítulo; cresce com ele).
  rowPhone: { minHeight: 96, paddingVertical: spacing[3], gap: spacing[5] },
  // Multimídia: linhas mais altas (Ajustes e listas).
  rowCar: { minHeight: 168, paddingHorizontal: spacing[8] },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingHorizontal: spacing[6],
    marginBottom: spacing[2],
  },
  header: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing[6] },
  // Título grande do iOS (34 pt) na tela de 720 do celular.
  largeTitlePhone: { fontSize: 62, lineHeight: 74, letterSpacing: 0.4 },
});
