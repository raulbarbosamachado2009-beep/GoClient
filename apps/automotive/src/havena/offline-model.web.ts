import { useSyncExternalStore } from 'react';
import type { ModelState } from './offline-model-rules';

/**
 * Preview (web): não há IA que conversa no navegador, mas os Ajustes mostram o botão "Baixar"
 * com a barra de progresso simulada (alguns segundos), para conferir a tela.
 */
const SIZE = 397_812_192;
let state: ModelState = { status: 'missing', received: 0, total: SIZE };
let auto = true;
let timer: ReturnType<typeof setInterval> | null = null;
const listeners = new Set<() => void>();

function set(next: Partial<ModelState>) {
  state = { ...state, ...next };
  for (const l of listeners) l();
}

export const deviceSupportsLocalLlm = () => false;
export const localModelPath = () => null;
export const onModelReady = (_fn: () => void) => () => {};
export function watchModelDownload() {}

export async function downloadModel() {
  if (timer || state.status === 'ready') return;
  set({ status: 'downloading' });
  timer = setInterval(() => {
    const received = Math.min(SIZE, state.received + SIZE / 40);
    if (received < SIZE) return set({ received });
    if (timer) clearInterval(timer);
    timer = null;
    set({ status: 'verifying', received: SIZE });
    setTimeout(() => set({ status: 'ready' }), 900);
  }, 150);
}

export function pauseModel() {
  if (timer) clearInterval(timer);
  timer = null;
  set({ status: 'paused' });
}

export function setAutoDownload(v: boolean) {
  auto = v;
  for (const l of listeners) l();
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function useOfflineModel() {
  const s = useSyncExternalStore(subscribe, () => state);
  const a = useSyncExternalStore(subscribe, () => auto);
  return {
    state: s,
    auto: a,
    setAuto: setAutoDownload,
    download: downloadModel,
    pause: pauseModel,
  };
}
