import { BlurTargetView } from 'expo-blur';
import {
  type ComponentRef,
  createContext,
  type ReactNode,
  type RefObject,
  useContext,
} from 'react';
import { Platform, type StyleProp, View, type ViewStyle } from 'react-native';

/**
 * Desfoque no Android (expo-blur): cada efeito de desfoque precisa apontar para a área que
 * fica atrás dele, marcada com um BlurTargetView. Sem isso o Android mostra só a cor por
 * cima (era o que acontecia). Na Web e no iOS o desfoque vem do sistema e isto não muda nada.
 *
 * Regra: um desfoque nunca pode estar DENTRO da área que ele desfoca. Por isso:
 * - a barra lateral desfoca a área do conteúdo (irmã dela);
 * - janelas e a Havena (camada por cima) desfocam o conteúdo + a barra lateral;
 * - os cartões do Mapa desfocam só o mapa;
 * - dentro das telas, sem uma área própria, o desfoque usa a cor de reserva do material.
 */
/**
 * Desfoque ao vivo no Android: desligado. Ele redesenha a área de trás (com o mapa e as
 * páginas, que são janelas web) a cada quadro e deixava o app travando em celulares comuns.
 * No Android os vidros viram uma cor quase opaca; na Web e no iOS nada muda.
 */
export const LIVE_BLUR = Platform.OS !== 'android';

/**
 * Só o desfoque do rodapé (atrás do menu) volta no Android, e só no Android 12 ou mais (nível
 * 31): lá o desfoque é feito pela placa de vídeo (RenderEffect), sem copiar a tela quadro a
 * quadro como o de antes, que era o que travava o mapa. Antes do Android 12 o rodapé fica sem
 * o efeito. Um só desfoque, numa faixa baixa: custa pouco.
 */
export const DOCK_BLUR = LIVE_BLUR || (Platform.OS === 'android' && Number(Platform.Version) >= 31);

export type BlurTargetRef = RefObject<ComponentRef<typeof View> | null>;

const BlurTargetContext = createContext<BlurTargetRef | null>(null);

/** Área que os efeitos de desfoque deste trecho da árvore vão desfocar. */
export const useBlurTarget = () => {
  const t = useContext(BlurTargetContext);
  return LIVE_BLUR ? t : null;
};

/** Área desfocada pelo rodapé (o mesmo alvo dos outros desfoques, mas sem ser desligado no Android). */
export const useDockBlurTarget = () => {
  const t = useContext(BlurTargetContext);
  return DOCK_BLUR ? t : null;
};

export function BlurTargetProvider({
  value,
  children,
}: {
  value: BlurTargetRef | null;
  children: ReactNode;
}) {
  return <BlurTargetContext.Provider value={value}>{children}</BlurTargetContext.Provider>;
}

/** Marca uma área como "o que fica atrás" para os desfoques que apontam para ela. */
export function BlurArea({
  targetRef,
  style,
  dock = false,
  children,
}: {
  targetRef: BlurTargetRef;
  style?: StyleProp<ViewStyle>;
  /** Área que o desfoque do rodapé usa (vale também no Android com o desfoque ao vivo desligado). */
  dock?: boolean;
  children: ReactNode;
}) {
  const on = LIVE_BLUR || (dock && DOCK_BLUR);
  if (!on || Platform.OS !== 'android') {
    return (
      <View ref={targetRef} style={style}>
        {children}
      </View>
    );
  }
  return (
    <BlurTargetView ref={targetRef} style={style}>
      {children}
    </BlurTargetView>
  );
}
