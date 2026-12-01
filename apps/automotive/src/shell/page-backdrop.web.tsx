import type { ComponentRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { useColors } from '../theme';

/**
 * Web (Preview): fundo atrás das páginas com moldura sem a foto desfocada da página.
 *
 * No aparelho (`page-backdrop.tsx`) o fundo é uma foto pequena da própria página, bem
 * desfocada. No navegador essa foto é feita copiando a página inteira (html-to-image) e cada
 * cópia travava a tela por 0,5 a 1,5 s ao trocar de aba (o WhatsApp e o Kyte são as páginas
 * mais pesadas), além de duas camadas de tela cheia com `blur(24px)`. Medido em 01/12/2026
 * (CPU 4× mais lenta): abrir o WhatsApp caiu de ~1,65 s de trabalho com a tela parada para
 * ~0,57 s. Aqui fica a mesma cor e o mesmo véu do tema, sem custo.
 */
export function PageBackdrop(_props: {
  target: () => ComponentRef<typeof View> | null;
  page: string;
}) {
  const c = useColors();
  const dark = c.mode === 'dark';
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: c.background }]} pointerEvents="none">
      {!dark && (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(255,255,255,0.15)' }]} />
      )}
    </View>
  );
}
