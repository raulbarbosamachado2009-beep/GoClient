import { StyleSheet, View } from 'react-native';
import { usePhone } from '../layout/form-factor';
import { spacing, useColors } from '../theme';
import { Presence } from '../ui/motion';
import { Text } from '../ui/primitives';
import { Spinner } from '../ui/spinner';

const RADIUS = { car: 56, phone: 44 };
const PAD = { car: spacing[10], phone: spacing[8] };

/**
 * Pop-up "Calculando a melhor rota" (pedido de 29/11/2026): aparece ao tocar em "Ir" em
 * "Começar rota?", com o indicador de carregamento azul, e some quando a rota fica pronta
 * e a navegação começa. Cobre a tela toda (nada atrás recebe toque enquanto calcula).
 */
export function RouteLoading({ show }: { show: boolean }) {
  const c = useColors();
  const phone = usePhone();
  const r = phone ? RADIUS.phone : RADIUS.car;
  const pad = phone ? PAD.phone : PAD.car;
  return (
    <Presence show={show} distance={0} style={StyleSheet.absoluteFill}>
      <View
        accessibilityViewIsModal
        accessibilityLiveRegion="polite"
        style={[
          styles.scrim,
          { backgroundColor: c.mode === 'dark' ? 'rgba(0,0,0,0.45)' : 'rgba(0,0,0,0.18)' },
        ]}
      >
        {/* Cartão sólido (não translúcido): o texto fica legível sobre o mapa e as rotas. */}
        <View
          style={[
            styles.card,
            {
              borderRadius: r,
              padding: pad,
              backgroundColor: c.elevated,
              borderColor: c.material.border,
            },
          ]}
        >
          <View style={[styles.spot, { width: phone ? 120 : 148, height: phone ? 120 : 148 }]}>
            <Spinner color={c.accent} size={phone ? 72 : 92} />
          </View>
          <Text
            variant="title2"
            style={[
              styles.label,
              phone ? { fontSize: 30, lineHeight: 36 } : { fontSize: 38, lineHeight: 46 },
            ]}
          >
            Calculando a melhor rota
          </Text>
        </View>
      </View>
    </Presence>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  card: {
    alignItems: 'center',
    gap: spacing[5],
    maxWidth: 640,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 40,
    shadowOffset: { width: 0, height: 16 },
    elevation: 12,
  },
  spot: { alignItems: 'center', justifyContent: 'center' },
  label: { textAlign: 'center' },
});
