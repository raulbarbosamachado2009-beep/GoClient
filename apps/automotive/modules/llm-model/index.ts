import { requireOptionalNativeModule } from 'expo';

/**
 * Modelo de IA offline que vem dentro do APK (só Android). No Preview (web) e em compilações
 * sem o módulo, `LlmModel` é null e o Lucas usa só a IA de comandos sem internet.
 */
interface LlmModelModule {
  totalMemory(): number;
  availableMemory(): number;
  hasBundledModel(name: string): boolean;
  /** Caminho do arquivo pronto para o llama.cpp; null se o modelo não veio no APK. */
  prepare(name: string): Promise<string | null>;
}

export const LlmModel = requireOptionalNativeModule<LlmModelModule>('LlmModel');
