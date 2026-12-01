import { type ReactNode, useEffect, useId, useSyncExternalStore } from 'react';
import { StyleSheet, View } from 'react-native';

/**
 * Camada de folhas por cima da tela inteira (pedido do usuário, 01/12/2026: com a janela
 * "Enviar para" aberta, a tela toda escurece, inclusive a barra lateral e a barra de abas, e
 * a janela fica dentro da moldura da tela). Uma tela usa `<Portal>` onde quiser; o conteúdo
 * aparece no `PortalHost` do layout principal, acima das barras e abaixo do Lucas.
 */
const layers = new Map<string, ReactNode>();
let snapshot: [string, ReactNode][] = [];
const listeners = new Set<() => void>();
function emit() {
  snapshot = [...layers.entries()];
  for (const l of listeners) l();
}

export function Portal({ children }: { children: ReactNode }) {
  const id = useId();
  // A cada render da tela, o conteúdo da camada é atualizado (estado e props em dia).
  useEffect(() => {
    layers.set(id, children);
    emit();
  });
  useEffect(
    () => () => {
      layers.delete(id);
      emit();
    },
    [id],
  );
  return null;
}

export function PortalHost() {
  const list = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => snapshot,
    () => snapshot,
  );
  if (!list.length) return null;
  return (
    <View
      collapsable={false}
      pointerEvents="box-none"
      style={[StyleSheet.absoluteFill, styles.host]}
    >
      {list.map(([id, node]) => (
        <View key={id} pointerEvents="box-none" style={StyleSheet.absoluteFill}>
          {node}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  // Acima da barra de abas (elevação 50) e dos cartões; abaixo do Lucas (1000).
  host: { zIndex: 900, elevation: 900 },
});
