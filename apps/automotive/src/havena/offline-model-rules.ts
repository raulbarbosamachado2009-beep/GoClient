/**
 * Regras do download da IA offline do Lucas (sem dependências nativas, para ter testes).
 */
export const MODEL_FILE = 'lucas-offline.gguf';

/** Manifesto publicado junto com o modelo na página de Releases do repositório. */
export const MODEL_MANIFEST_URL =
  'https://github.com/raulbarbosamachado2009-beep/GoClient/releases/download/lucas-offline-v1/lucas-offline.json';

export interface ModelManifest {
  file: string;
  size: number;
  sha256: string;
  urls: string[];
}

export type ModelStatus =
  | 'unsupported'
  | 'missing'
  | 'downloading'
  | 'verifying'
  | 'paused'
  | 'error'
  | 'ready';

export interface ModelState {
  status: ModelStatus;
  received: number;
  total: number;
  /** Por que parou (sem espaço, sem internet…), em português. */
  error?: string;
}

/** Confere o manifesto vindo da internet antes de usar. */
export function parseManifest(v: unknown): ModelManifest | null {
  if (!v || typeof v !== 'object') return null;
  const m = v as Record<string, unknown>;
  const urls = Array.isArray(m.urls) ? m.urls.filter((u) => typeof u === 'string') : [];
  if (
    typeof m.file !== 'string' ||
    typeof m.size !== 'number' ||
    m.size < 1e8 ||
    typeof m.sha256 !== 'string' ||
    !/^[0-9a-f]{64}$/i.test(m.sha256) ||
    !urls.length ||
    !urls.every((u) => u.startsWith('https://'))
  )
    return null;
  return { file: m.file, size: m.size, sha256: m.sha256.toLowerCase(), urls };
}

/** Começa sozinho? Só com a opção ligada, no Wi‑Fi (ou cabo) e se não foi pausado à mão. */
export function shouldAutoDownload(o: {
  auto: boolean;
  wifi: boolean;
  status: ModelStatus;
  pausedByUser: boolean;
}): boolean {
  if (!o.auto || !o.wifi || o.pausedByUser) return false;
  return o.status === 'missing' || o.status === 'paused' || o.status === 'error';
}

const mb = (b: number) => Math.round(b / 1048576);

/** Texto da linha em Ajustes. */
export function describeModel(s: ModelState): string {
  const pct = s.total ? Math.floor((s.received / s.total) * 100) : 0;
  switch (s.status) {
    case 'unsupported':
      return 'Este aparelho usa a IA de comandos (pouca memória para a IA que conversa).';
    case 'missing':
      return 'Liga sozinho quando a internet cai. Baixe a IA que conversa (~390 MB).';
    case 'downloading':
      return `Baixando… ${pct}% (${mb(s.received)} de ${mb(s.total)} MB)`;
    case 'verifying':
      return 'Conferindo o arquivo…';
    case 'paused':
      return `Pausado em ${pct}%. Toque para continuar.`;
    case 'error':
      return `${s.error ?? 'Não deu para baixar'}. Toque para tentar de novo.`;
    case 'ready':
      return 'Pronta. Liga sozinha quando a internet cai.';
  }
}

/** Fração (0 a 1) para a barra de progresso. */
export const modelFraction = (s: ModelState) =>
  s.status === 'ready' ? 1 : s.total ? Math.min(1, s.received / s.total) : 0;
