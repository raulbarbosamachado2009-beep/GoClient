import { ExpoSpeechRecognitionModule } from 'expo-speech-recognition';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

/**
 * Reconhecimento de voz sem internet. O Android só reconhece offline se o pacote de voz
 * pt-BR do Google estiver instalado no aparelho. Quando ele está instalado e o aparelho fica
 * sem internet, o Lucas força o reconhecimento no aparelho (`requiresOnDeviceRecognition`),
 * que não espera a rede para responder.
 *
 * Com internet, o app pede o pacote uma vez sozinho (no Android 14+ o download é silencioso;
 * no 13 abre a janela do sistema). Em Ajustes → Lucas → "Voz sem internet" dá para pedir de novo.
 */
const LOCALE = 'pt-BR';
const ON_DEVICE_SERVICE = 'com.google.android.as';

export type OfflineVoice = 'ready' | 'missing' | 'unsupported';

let state: OfflineVoice | null = null;

async function readOfflineVoice(): Promise<OfflineVoice> {
  if (Platform.OS !== 'android') return 'unsupported';
  try {
    if (!ExpoSpeechRecognitionModule.supportsOnDeviceRecognition()) return 'unsupported';
    const { installedLocales } = await ExpoSpeechRecognitionModule.getSupportedLocales({
      androidRecognitionServicePackage: ON_DEVICE_SERVICE,
    });
    const has = installedLocales.some((l) => l.replace('_', '-').toLowerCase() === 'pt-br');
    return has ? 'ready' : 'missing';
  } catch {
    return 'unsupported';
  }
}

export async function checkOfflineVoice(): Promise<OfflineVoice> {
  state = await readOfflineVoice();
  return state;
}

/** Já sabido (sem esperar): o pacote offline está instalado? */
export const offlineVoiceReady = () => state === 'ready';

/** Pede ao Android o pacote de voz pt-BR para usar sem internet. */
export async function downloadOfflineVoice(): Promise<'started' | 'failed'> {
  if (Platform.OS !== 'android' || Number(Platform.Version) < 33) return 'failed';
  try {
    await ExpoSpeechRecognitionModule.androidTriggerOfflineModelDownload({ locale: LOCALE });
    return 'started';
  } catch {
    return 'failed';
  }
}

let autoAsked = false;
/** Uma vez por abertura do app: verifica e, se faltar e houver internet, pede o pacote. */
export function prepareOfflineVoice(online: boolean) {
  if (autoAsked || Platform.OS !== 'android') return;
  autoAsked = true;
  void checkOfflineVoice().then((s) => {
    // No Android 13 o pedido abre uma janela; só pede sozinho no 14+ (download silencioso).
    if (online && s === 'missing' && Number(Platform.Version) >= 34) void downloadOfflineVoice();
  });
}

export function useOfflineVoice() {
  const [s, setS] = useState<OfflineVoice | null>(state);
  useEffect(() => {
    void checkOfflineVoice().then(setS);
  }, []);
  return {
    state: s,
    download: async () => {
      await downloadOfflineVoice();
      setS(await checkOfflineVoice());
    },
  };
}
