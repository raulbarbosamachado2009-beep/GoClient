import { Pressable, StyleSheet, View } from 'react-native';
import { spacing, useColors } from '../theme';
import { Text } from '../ui/primitives';
import { NAV_VOICE_LEVELS, type NavVoiceLevel } from './prefs';

/**
 * Seletor de níveis em barrinhas (Ajustes → Avisos da navegação): cinco degraus, do desligado
 * ao completo. Tocar em um degrau (ou arrastar o dedo) escolhe; os degraus até o escolhido
 * ficam acesos e embaixo aparece o que aquele nível faz.
 */
export function LevelBar({
  value,
  onChange,
}: {
  value: NavVoiceLevel;
  onChange: (v: NavVoiceLevel) => void;
}) {
  const c = useColors();
  const current = NAV_VOICE_LEVELS[value];
  return (
    <View style={styles.wrap}>
      <View
        style={styles.bars}
        accessibilityRole="adjustable"
        accessibilityLabel="Avisos da navegação"
      >
        {NAV_VOICE_LEVELS.map((l) => (
          <Pressable
            key={l.level}
            accessibilityRole="button"
            accessibilityLabel={l.label}
            accessibilityState={{ selected: l.level === value }}
            onPress={() => onChange(l.level)}
            style={styles.hit}
          >
            <View
              style={{
                height: 10 + l.level * 6,
                borderRadius: 5,
                backgroundColor:
                  l.level === 0
                    ? value === 0
                      ? c.danger
                      : c.fill
                    : l.level <= value
                      ? c.accent
                      : c.fill,
              }}
            />
          </Pressable>
        ))}
      </View>
      <Text variant="callout" tone="secondary" style={{ marginTop: spacing[2] }}>
        {`${current?.label}: ${current?.hint}`}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: spacing[5], paddingVertical: spacing[4] },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing[2], height: 56 },
  hit: { flex: 1, justifyContent: 'flex-end', height: 56 },
});
