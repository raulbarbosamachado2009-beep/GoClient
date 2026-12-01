import * as Location from 'expo-location';
import { ExpoSpeechRecognitionModule } from 'expo-speech-recognition';
import { Linking, Platform } from 'react-native';
import { requestPermission } from '../onboarding/permissions';
import { bluetoothStatus, requestBluetooth } from './bluetooth';

/**
 * Permissões do app para Ajustes → Permissões: o estado real de cada uma no aparelho e o
 * pedido (pop-up do sistema). Recusada de vez, o toque abre os ajustes do app no Android.
 */
export type PermKind = 'location' | 'microphone' | 'bluetooth';
/** granted = permitida; ask = dá para pedir; blocked = só pelos ajustes do aparelho. */
export type PermStatus = 'granted' | 'ask' | 'blocked' | 'unavailable';

type Answer = { granted: boolean; canAskAgain?: boolean } | null;
const fromAnswer = (r: Answer): PermStatus =>
  !r ? 'ask' : r.granted ? 'granted' : r.canAskAgain === false ? 'blocked' : 'ask';

async function webStatus(name: 'geolocation' | 'microphone'): Promise<PermStatus> {
  try {
    const r = await navigator.permissions.query({ name: name as PermissionName });
    return r.state === 'granted' ? 'granted' : r.state === 'denied' ? 'blocked' : 'ask';
  } catch {
    return 'ask';
  }
}

export async function permissionStatus(kind: PermKind): Promise<PermStatus> {
  try {
    if (kind === 'bluetooth') return bluetoothStatus();
    if (Platform.OS === 'web') return webStatus(kind === 'location' ? 'geolocation' : 'microphone');
    if (kind === 'location') return fromAnswer(await Location.getForegroundPermissionsAsync());
    return fromAnswer(await ExpoSpeechRecognitionModule.getMicrophonePermissionsAsync());
  } catch {
    return 'ask';
  }
}

/** Pede a permissão; se o sistema não deixa mais pedir, abre os ajustes do app. */
export async function askPermission(kind: PermKind): Promise<PermStatus> {
  const now = await permissionStatus(kind);
  if (now === 'granted' || now === 'unavailable') return now;
  if (now === 'blocked') {
    openAppSettings();
    return now;
  }
  if (kind === 'bluetooth') {
    try {
      return await requestBluetooth();
    } catch {
      return 'ask';
    }
  }
  await requestPermission(kind);
  return permissionStatus(kind);
}

export function openAppSettings() {
  if (Platform.OS === 'web') return;
  Linking.openSettings().catch(() => {});
}
