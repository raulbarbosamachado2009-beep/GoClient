import * as Network from 'expo-network';
import { forceOfflinePref } from '../settings/prefs';

/**
 * Internet para o Lucas: o app percebe sozinho quando fica sem internet e passa a usar o
 * cérebro offline (`offline-brain.ts`); quando a internet volta, volta para a nuvem.
 *
 * Duas fontes: o estado de rede do aparelho (avisa na hora quando cai o Wi‑Fi/dados) e as
 * falhas reais da nuvem (às vezes há "rede", mas a internet não chega, como num 4G fraco).
 * Depois de uma falha da nuvem, o Lucas fica offline por um tempo e tenta a nuvem de novo.
 */
const CLOUD_RETRY_MS = 45_000;

/** Internet do aparelho (o que a rede diz). */
let network = true;
/** O que o app usa: sem internet também quando o Modo offline dos Ajustes está ligado. */
let online = true;
let cloudDownUntil = 0;
const subs = new Set<(online: boolean) => void>();

function update() {
  const next = network && !forceOfflinePref.get();
  if (next === online) return;
  online = next;
  if (next) cloudDownUntil = 0;
  for (const s of subs) s(next);
}

function set(next: boolean) {
  network = next;
  update();
}

forceOfflinePref.subscribe(update);

const reachable = (s: Network.NetworkState) =>
  !!s.isConnected && s.isInternetReachable !== false && s.type !== Network.NetworkStateType.NONE;

let started = false;
/** Começa a acompanhar a rede (uma vez, ao abrir o app). */
export function watchConnectivity() {
  if (started) return;
  started = true;
  Network.getNetworkStateAsync()
    .then((s) => set(reachable(s)))
    .catch(() => {});
  try {
    Network.addNetworkStateListener((s) => set(reachable(s)));
  } catch {}
}

/** A nuvem deve ser usada agora? */
export function cloudUsable(): boolean {
  watchConnectivity();
  return online && Date.now() >= cloudDownUntil;
}

/** A nuvem falhou (sem resposta): usa o cérebro offline por um tempo. */
export function markCloudDown() {
  cloudDownUntil = Date.now() + CLOUD_RETRY_MS;
}

export function isOnline() {
  watchConnectivity();
  return online;
}

export function onConnectivity(fn: (online: boolean) => void): () => void {
  watchConnectivity();
  subs.add(fn);
  return () => subs.delete(fn);
}
