import * as Network from 'expo-network';
import * as SecureStore from 'expo-secure-store';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';
import { LlmModel } from '../../modules/llm-model';
import {
  MODEL_FILE,
  MODEL_MANIFEST_URL,
  type ModelState,
  parseManifest,
  shouldAutoDownload,
} from './offline-model-rules';

/**
 * IA offline do Lucas baixada depois de instalar (pedido do usuário em 29/11/2026: o APK volta
 * a ~25 MB). Em Ajustes → Lucas → "Lucas sem internet" há o botão de baixar, a barra de
 * progresso e a opção de baixar sozinho no Wi‑Fi (ligada por padrão).
 *
 * O download em si é nativo (`modules/llm-model`): continua de onde parou e confere o SHA-256
 * do manifesto no fim. O modelo fica na pasta interna do app e sai junto ao desinstalar.
 */
/** Multimídias de 4 GB aparecem com ~3,6 GB de RAM total. */
const MIN_RAM = 3.4 * 1024 ** 3;
const AUTO_KEY = 'lucas.offlineAuto';

/** O aparelho aguenta a IA que conversa (64 bits e memória suficiente)? */
export function deviceSupportsLocalLlm(): boolean {
  if (Platform.OS !== 'android' || !LlmModel) return false;
  try {
    return LlmModel.is64Bit() && LlmModel.totalMemory() >= MIN_RAM;
  } catch {
    return false;
  }
}

/** Caminho do modelo pronto (baixado e conferido); null se ainda não foi baixado. */
export function localModelPath(): string | null {
  try {
    return LlmModel?.modelPath(MODEL_FILE) ?? null;
  } catch {
    return null;
  }
}

function initial(): ModelState {
  if (!deviceSupportsLocalLlm()) return { status: 'unsupported', received: 0, total: 0 };
  if (localModelPath()) return { status: 'ready', received: 1, total: 1 };
  const part = LlmModel?.partialSize(MODEL_FILE) ?? 0;
  return { status: part > 0 ? 'paused' : 'missing', received: part, total: 0 };
}

let state: ModelState | null = null;
let auto = true;
let pausedByUser = false;
let wifi = false;
let startedOnWifiOnly = false;
const listeners = new Set<() => void>();
const readyListeners = new Set<() => void>();

const get = () => {
  if (!state) state = initial();
  return state;
};
function set(next: Partial<ModelState>) {
  state = { ...get(), ...next };
  for (const l of listeners) l();
  if (state.status === 'ready') for (const l of readyListeners) l();
}

/** Avisa quando o modelo fica pronto (para a IA começar a usá-lo sem reabrir o app). */
export function onModelReady(fn: () => void): () => void {
  readyListeners.add(fn);
  return () => readyListeners.delete(fn);
}

async function manifest() {
  const r = await fetch(MODEL_MANIFEST_URL, { headers: { Accept: 'application/json' } });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const m = parseManifest(await r.json());
  if (!m) throw new Error('manifesto inválido');
  return m;
}

/** Baixa (ou continua) o modelo. `byUser` = tocou no botão (vale também nos dados móveis). */
export async function downloadModel(byUser = true) {
  const native = LlmModel;
  const s = get();
  if (!native || s.status === 'unsupported' || s.status === 'ready') return;
  if (s.status === 'downloading' || s.status === 'verifying' || native.isDownloading()) return;
  pausedByUser = false;
  startedOnWifiOnly = !byUser;
  set({ status: 'downloading', error: undefined });
  try {
    const m = await manifest();
    set({ total: m.size });
    if (native.freeSpace() + native.partialSize(MODEL_FILE) < m.size + 50 * 1048576) {
      set({
        status: 'error',
        error: `Falta espaço (precisa de ${Math.round(m.size / 1048576)} MB)`,
      });
      return;
    }
    await native.download(MODEL_FILE, m.urls, m.sha256, m.size);
    set({ status: 'ready', received: m.size, total: m.size });
  } catch (e) {
    const code = (e as { code?: string }).code;
    const msg = String((e as Error).message ?? '');
    if (code === 'cancelled' || code === 'ERR_CANCELLED') set({ status: 'paused' });
    else
      set({
        status: 'error',
        error: /espaço/i.test(msg)
          ? 'Falta espaço no aparelho'
          : /corromp/i.test(msg)
            ? 'O arquivo veio com defeito'
            : 'A internet caiu',
      });
  }
}

/** Pausa o download (continua depois de onde parou). */
export function pauseModel() {
  pausedByUser = true;
  LlmModel?.cancel();
}

function maybeAuto() {
  if (shouldAutoDownload({ auto, wifi, status: get().status, pausedByUser }))
    void downloadModel(false);
}

let started = false;
/** Uma vez, ao abrir o app: progresso nativo, Wi‑Fi e a opção salva de baixar sozinho. */
export function watchModelDownload() {
  if (started || !LlmModel || get().status === 'unsupported') return;
  started = true;
  LlmModel.addListener('onModelProgress', (p) => {
    if (p.state === 'ready') return;
    set({ status: p.state, received: p.received, total: p.total });
  });
  const onNet = (n: Network.NetworkState) => {
    const was = wifi;
    wifi =
      !!n.isConnected &&
      (n.type === Network.NetworkStateType.WIFI || n.type === Network.NetworkStateType.ETHERNET);
    // Começou sozinho no Wi‑Fi e o Wi‑Fi caiu: para, para não gastar os dados móveis.
    if (was && !wifi && startedOnWifiOnly && get().status === 'downloading') LlmModel?.cancel();
    maybeAuto();
  };
  SecureStore.getItemAsync(AUTO_KEY)
    .then((v) => {
      auto = v !== '0';
      for (const l of listeners) l();
    })
    .catch(() => {})
    .finally(() => {
      Network.getNetworkStateAsync()
        .then(onNet)
        .catch(() => {});
      try {
        Network.addNetworkStateListener(onNet);
      } catch {}
    });
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function setAutoDownload(v: boolean) {
  auto = v;
  SecureStore.setItemAsync(AUTO_KEY, v ? '1' : '0').catch(() => {});
  for (const l of listeners) l();
  if (v) pausedByUser = false;
  maybeAuto();
}

export function useOfflineModel() {
  const s = useSyncExternalStore(subscribe, get);
  const a = useSyncExternalStore(subscribe, () => auto);
  return {
    state: s,
    auto: a,
    setAuto: setAutoDownload,
    download: downloadModel,
    pause: pauseModel,
  };
}
