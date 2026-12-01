import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { Animated, AppState, Image, Platform, StyleSheet, View } from 'react-native';
import { useColors } from '../theme';
import { capturePage } from './page-capture';

/**
 * Fundo da multimídia atrás das páginas com moldura (pedido do usuário em 28/11/2026): uma foto
 * pequena da própria página, ampliada até cobrir a tela toda e bem desfocada, como um
 * "ambiente" da página. A foto é refeita logo ao trocar de página (e a última foto de cada
 * página aparece na hora) e a cada poucos segundos. No tema escuro o fundo fica sempre escuro,
 * mesmo atrás de páginas claras (pedido de 29/11/2026).
 * Sem foto (ou se a captura falhar), fica a cor de fundo da página.
 */
type Node = ComponentRef<typeof View>;

const W = 192;
const H = 112;
/**
 * Foto periódica (para o fundo acompanhar a página parada). No navegador (Preview) não há:
 * lá a captura copia a página inteira (com as fontes embutidas) e travava a tela a cada
 * poucos segundos (01/12/2026). No aparelho, só a cada 15 s.
 */
const EVERY = Platform.OS === 'web' ? 0 : 15_000;
/** Fotos logo depois da troca de página: uma quase na hora e outra quando a transição acaba. */
const AFTER_SWITCH = [90, 520];
/** Troca de foto rápida (antes 600 ms): o fundo acompanha a página quase na hora. */
const FADE_MS = 220;
/** Tema escuro: o desfoque com as cores da página, mas escurecido (páginas claras como o
 * Kyte não deixam o fundo branco atrás da moldura com a barra lateral escura). */
const DARK_VEIL = 0.74;

export function PageBackdrop({ target, page }: { target: () => Node | null; page: string }) {
  const c = useColors();
  const [shots, setShots] = useState<{ a: string | null; b: string | null }>({ a: null, b: null });
  const fade = useRef(new Animated.Value(1)).current;
  const busy = useRef(false);
  const lastShot = useRef<string | null>(null);
  // Última foto de cada página (e tema): ao voltar para uma página, o fundo dela aparece na
  // hora, sem esperar uma nova captura. São poucas fotos minúsculas (192×112).
  const cache = useRef(new Map<string, string>());
  const latest = useRef(target);
  latest.current = target;

  // biome-ignore lint/correctness/useExhaustiveDependencies: page e tema disparam nova foto
  useEffect(() => {
    let alive = true;
    const key = `${c.mode}:${page}`;
    const show = (uri: string | null) => {
      if (uri === lastShot.current) return;
      lastShot.current = uri;
      // A nova entra por cima da anterior (sem piscar). Sem foto, a de cima some e fica a cor
      // de fundo da página, em vez do fundo da página anterior.
      setShots((s) => ({ a: s.b, b: uri }));
      fade.setValue(0);
      Animated.timing(fade, { toValue: 1, duration: FADE_MS, useNativeDriver: true }).start();
    };
    show(cache.current.get(key) ?? null);
    const take = async () => {
      const node = latest.current();
      if (!node || busy.current || AppState.currentState !== 'active') return;
      busy.current = true;
      try {
        const uri = await capturePage(node, W, H);
        if (alive && uri) {
          cache.current.set(key, uri);
          // Página parada: a foto sai igual à anterior e nada é trocado.
          show(uri);
        }
      } catch {
        // Captura indisponível: segue com a cor de fundo.
      } finally {
        busy.current = false;
      }
    };
    const soon = AFTER_SWITCH.map((ms) => setTimeout(take, ms));
    const timer = EVERY ? setInterval(take, EVERY) : undefined;
    return () => {
      alive = false;
      for (const t of soon) clearTimeout(t);
      if (timer) clearInterval(timer);
    };
    // Recomeça a cada troca de página e de tema.
  }, [page, c.mode, fade]);

  const dark = c.mode === 'dark';
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: c.background }]} pointerEvents="none">
      {shots.a && <Image source={{ uri: shots.a }} blurRadius={24} style={styles.shot} />}
      {/* Sem foto nova (página ainda sem captura): a de cima é a cor de fundo, cobrindo a
          foto da página anterior. */}
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { opacity: fade },
          !shots.b && { backgroundColor: c.background },
        ]}
      >
        {shots.b && <Image source={{ uri: shots.b }} blurRadius={24} style={styles.shot} />}
      </Animated.View>
      <View
        style={[
          StyleSheet.absoluteFill,
          dark
            ? { backgroundColor: c.background, opacity: DARK_VEIL }
            : { backgroundColor: 'rgba(255,255,255,0.15)' },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // Um pouco maior que a tela: as bordas do desfoque ficam de fora.
  shot: {
    position: 'absolute',
    top: '-10%',
    left: '-10%',
    width: '120%',
    height: '120%',
    resizeMode: 'cover',
  } as object,
});
