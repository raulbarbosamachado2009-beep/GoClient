import * as Location from 'expo-location';
import { ExpoSpeechRecognitionModule } from 'expo-speech-recognition';
import { Platform } from 'react-native';

/**
 * Pedidos de permissão reais: abrem o pop-up do próprio sistema (Android/iOS) ou do navegador.
 * Devolvem se a pessoa permitiu. Uma recusa não bloqueia o app (dá para mudar depois nos
 * ajustes do aparelho).
 */
export type PermissionKind = 'location' | 'microphone';

export async function requestPermission(kind: PermissionKind): Promise<boolean> {
  try {
    if (kind === 'location') {
      const r = await Location.requestForegroundPermissionsAsync();
      return r.granted;
    }
    if (Platform.OS === 'web') {
      // Navegador (Preview): o pedido do próprio navegador.
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      for (const t of stream.getTracks()) t.stop();
      return true;
    }
    // Android: o mesmo módulo que o Lucas usa para ouvir pede o microfone.
    const r = await ExpoSpeechRecognitionModule.requestMicrophonePermissionsAsync();
    return r.granted;
  } catch {
    return false;
  }
}
