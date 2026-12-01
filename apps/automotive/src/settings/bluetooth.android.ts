import { PermissionsAndroid, Platform } from 'react-native';

/** Permissão "Dispositivos por perto" (Bluetooth, Android 12+) para a impressora. */
const BT = 'android.permission.BLUETOOTH_CONNECT' as Parameters<
  typeof PermissionsAndroid.request
>[0];
const needsAsk = () => Number(Platform.Version) >= 31;

export async function bluetoothStatus(): Promise<'granted' | 'ask' | 'blocked' | 'unavailable'> {
  if (!needsAsk()) return 'granted';
  return (await PermissionsAndroid.check(BT)) ? 'granted' : 'ask';
}

export async function requestBluetooth(): Promise<'granted' | 'ask' | 'blocked' | 'unavailable'> {
  if (!needsAsk()) return 'granted';
  const r = await PermissionsAndroid.request(BT);
  if (r === PermissionsAndroid.RESULTS.GRANTED) return 'granted';
  return r === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN ? 'blocked' : 'ask';
}
