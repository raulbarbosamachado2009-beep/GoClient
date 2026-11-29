import { requireOptionalNativeModule } from 'expo';

/**
 * Modelo de IA offline do Lucas, baixado depois de instalar (só Android). No Preview (web) e em
 * compilações sem o módulo, `LlmModel` é null e o Lucas usa só a IA de comandos sem internet.
 */
export interface ModelProgress {
  state: 'downloading' | 'verifying' | 'ready';
  received: number;
  total: number;
}

interface LlmModelModule {
  totalMemory(): number;
  availableMemory(): number;
  is64Bit(): boolean;
  freeSpace(): number;
  /** Caminho do modelo baixado e conferido; null se ainda não está pronto. */
  modelPath(name: string): string | null;
  partialSize(name: string): number;
  isDownloading(): boolean;
  cancel(): void;
  remove(name: string): void;
  /** Baixa (continuando de onde parou), confere o SHA-256 e devolve o caminho. */
  download(name: string, urls: string[], sha256: string, size: number): Promise<string>;
  addListener(event: 'onModelProgress', fn: (p: ModelProgress) => void): { remove(): void };
}

export const LlmModel = requireOptionalNativeModule<LlmModelModule>('LlmModel');
