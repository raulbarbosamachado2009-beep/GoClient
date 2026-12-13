import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { spacing, useColors } from '../theme';
import { Icon, Text, Touchable } from '../ui/primitives';
import { sendPairing } from './pairing';
import { getSession, rememberRefreshToken } from './session';
import { requestPairingCode } from './supabase';

type Status = 'idle' | 'sending' | 'ok' | 'invalid' | 'offline';

const MESSAGE: Record<Exclude<Status, 'idle' | 'sending'>, string> = {
  ok: 'Pronto! A multimídia já vai entrar na sua conta.',
  invalid: 'Esse código não é o da multimídia do GoClient.',
  offline: 'Sem internet para falar com a multimídia. Tente de novo.',
};

/**
 * Ajustes do celular → Conectar a multimídia: lê o código QR da tela de login do carro e manda
 * a conta para lá (ver `auth/pairing.ts`). A multimídia entra sozinha.
 */
export function ScanPairing() {
  const c = useColors();
  const [perm, ask] = useCameraPermissions();
  const [status, setStatus] = useState<Status>('idle');
  const busy = useRef(false);

  const onScan = async (data: string) => {
    if (busy.current || status === 'ok') return;
    busy.current = true;
    setStatus('sending');
    const code = await requestPairingCode(getSession().refreshToken, rememberRefreshToken);
    const r = code.ok ? await sendPairing(data, code.tokenHash) : code.reason;
    setStatus(r);
    // Código errado ou sem internet: libera para ler de novo depois de um instante.
    if (r !== 'ok') setTimeout(() => (busy.current = false), 1500);
  };

  return (
    <View style={{ gap: spacing[5], paddingTop: spacing[4] }}>
      <Text variant="body" tone="secondary">
        Na multimídia do carro, toque em "Entrar com o celular" e aponte a câmera para o código.
      </Text>
      {!perm?.granted ? (
        <Touchable
          accessibilityRole="button"
          onPress={() => ask()}
          style={[styles.button, { backgroundColor: c.accent }]}
        >
          <Icon name="camera" size={40} color="#FFFFFF" />
          <Text variant="headline" color="#FFFFFF">
            Permitir a câmera
          </Text>
        </Touchable>
      ) : (
        <View style={[styles.frame, { borderColor: status === 'ok' ? c.success : c.separator }]}>
          {status !== 'ok' && (
            <CameraView
              style={StyleSheet.absoluteFill}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              onBarcodeScanned={(r) => void onScan(r.data)}
            />
          )}
          {status === 'ok' && (
            <View style={styles.done}>
              <Icon name="checkmark-circle" size={120} color={c.success} />
            </View>
          )}
        </View>
      )}
      {status === 'sending' ? (
        <ActivityIndicator color={c.textSecondary} />
      ) : status !== 'idle' ? (
        <Text
          variant="headline"
          style={{ textAlign: 'center', color: status === 'ok' ? c.success : c.danger }}
        >
          {MESSAGE[status]}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 96,
    borderRadius: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[3],
  },
  frame: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 40,
    borderWidth: 3,
    overflow: 'hidden',
  },
  done: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
