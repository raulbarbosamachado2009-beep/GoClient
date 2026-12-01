/** Fora do Android não há impressora Bluetooth. */
export async function bluetoothStatus(): Promise<'granted' | 'ask' | 'blocked' | 'unavailable'> {
  return 'unavailable';
}

export async function requestBluetooth(): Promise<'granted' | 'ask' | 'blocked' | 'unavailable'> {
  return 'unavailable';
}
