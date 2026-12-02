import { useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

/**
 * Quadradinhos 3×3 que se acendem em sequência, com um brilho leve (o "carregando" do vídeo
 * de referência da ilha). Desde 02/12/2026 (rodada 2) só aparece durante um processo:
 * calculando a rota, o Lucas pensando, enviando uma mensagem.
 */
const RING = [0, 1, 2, 5, 8, 7, 6, 3];
const TICK_MS = 140;

function level(i: number, t: number): number {
  if (i === 4) return 0.35 + 0.3 * Math.abs(Math.sin(t / 3));
  const back = (t % 8) - RING.indexOf(i);
  const k = (back + 8) % 8;
  return k === 0 ? 1 : k === 1 ? 0.6 : k === 2 ? 0.32 : 0.12;
}

export function PixelIcon({ color = '#0A84FF', cell = 7 }: { color?: string; cell?: number }) {
  const [t, setT] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setT((v) => (v + 1) % 840), TICK_MS);
    return () => clearInterval(id);
  }, []);
  const gap = Math.max(1, Math.round(cell / 3.5));
  const size = cell * 3 + gap * 2;
  return (
    <View
      accessibilityLabel="Carregando"
      style={[
        styles.grid,
        { width: size, height: size, gap },
        Platform.OS === 'web'
          ? ({ filter: `drop-shadow(0 0 5px ${color}99)` } as object)
          : { shadowColor: color, shadowOpacity: 0.7, shadowRadius: 5 },
      ]}
    >
      {Array.from({ length: 9 }, (_, i) => (
        <View
          // biome-ignore lint/suspicious/noArrayIndexKey: grade fixa de 9 quadradinhos
          key={i}
          style={{
            width: cell,
            height: cell,
            borderRadius: cell * 0.22,
            backgroundColor: color,
            opacity: level(i, t),
          }}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
});
