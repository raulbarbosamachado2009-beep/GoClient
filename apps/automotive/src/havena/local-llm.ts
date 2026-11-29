import { initLlama, type LlamaContext } from 'llama.rn';
import { Platform } from 'react-native';
import type { Message, ModelReply, ToolSpec } from './brain';
import { isOnline, onConnectivity } from './connectivity';
import {
  deviceSupportsLocalLlm,
  localModelPath,
  onModelReady,
  watchModelDownload,
} from './offline-model';

/**
 * IA que conversa sem internet (escolha do usuário em 28/11/2026): Qwen 2.5 0,5B Instruct
 * (Q4_K_M, ~390 MB) rodando no próprio aparelho com o llama.cpp (`llama.rn`). Desde 29/11/2026
 * o modelo não vem no APK: é baixado depois de instalar (`offline-model.ts`, Ajustes → Lucas).
 * Sem o modelo baixado, o Lucas usa só a IA de comandos quando fica sem internet.
 *
 * - Só em Android 64 bits com RAM suficiente (o modelo ocupa ~600 MB quando carregado).
 *   Abaixo disso, o Lucas fica com a IA de comandos (`offline-brain.ts`).
 * - Carrega quando a internet cai (para já estar pronto ao falar) e solta a memória alguns
 *   minutos depois que a internet volta.
 */
const RELEASE_AFTER_MS = 3 * 60_000;

let ctx: LlamaContext | null = null;
let loading: Promise<LlamaContext | null> | null = null;
let failed = false;
let releaseTimer: ReturnType<typeof setTimeout> | null = null;

/** O aparelho roda a IA offline que conversa (e o modelo já foi baixado)? */
export function localLlmSupported(): boolean {
  if (Platform.OS !== 'android' || failed) return false;
  return deviceSupportsLocalLlm() && !!localModelPath();
}

async function load(): Promise<LlamaContext | null> {
  if (ctx) return ctx;
  if (loading) return loading;
  const path = localLlmSupported() ? localModelPath() : null;
  if (!path) return null;
  loading = (async () => {
    try {
      ctx = await initLlama({
        model: path,
        n_ctx: 2048,
        n_batch: 256,
        n_threads: 4,
        use_mlock: false,
        n_gpu_layers: 0,
      });
      return ctx;
    } catch {
      failed = true;
      return null;
    } finally {
      loading = null;
    }
  })();
  return loading;
}

/** Já deixa o modelo pronto (ex.: a internet acabou de cair). */
export function warmLocalLlm() {
  if (releaseTimer) clearTimeout(releaseTimer);
  releaseTimer = null;
  void load();
}

function scheduleRelease() {
  if (releaseTimer) clearTimeout(releaseTimer);
  releaseTimer = setTimeout(() => {
    releaseTimer = null;
    const c = ctx;
    ctx = null;
    void c?.release().catch(() => {});
  }, RELEASE_AFTER_MS);
}

let watching = false;
/**
 * Acompanha a internet: sem ela, carrega o modelo; com ela de volta, solta a memória. Também
 * liga o download da IA offline (botão em Ajustes e download sozinho no Wi‑Fi).
 */
export function watchLocalLlm() {
  if (watching || !deviceSupportsLocalLlm()) return;
  watching = true;
  watchModelDownload();
  onConnectivity((online) => {
    if (!localLlmSupported()) return;
    if (online) scheduleRelease();
    else warmLocalLlm();
  });
  // Terminou de baixar já sem internet: deixa pronto na hora.
  onModelReady(() => {
    failed = false;
    if (!isOnline()) warmLocalLlm();
  });
}

/** Mesma conversa da nuvem (`brain.ask`), mas no aparelho. */
export async function askLocal(messages: Message[], tools: ToolSpec[]): Promise<ModelReply> {
  const c = await load();
  if (!c) throw new Error('IA offline indisponível');
  if (releaseTimer) clearTimeout(releaseTimer);
  releaseTimer = null;
  const r = await c.completion({
    messages: messages as never,
    tools: tools.map((t) => ({ type: 'function', function: t })),
    tool_choice: 'auto',
    jinja: true,
    n_predict: 160,
    temperature: 0.2,
    top_p: 0.9,
    stop: ['<|im_end|>', '<|endoftext|>'],
  });
  const calls = (r.tool_calls ?? []).map((tc, i) => {
    let args: Record<string, unknown> = {};
    try {
      args = JSON.parse(tc.function.arguments || '{}');
    } catch {}
    return { id: tc.id ?? `local-${Date.now()}-${i}`, name: tc.function.name, args };
  });
  const text = (r.content ?? r.text ?? '').replace(/<\/?tool_call>[\s\S]*/g, '').trim();
  return {
    text,
    calls,
    raw: {
      role: 'assistant',
      content: text || null,
      tool_calls: calls.length
        ? calls.map((k) => ({
            id: k.id,
            type: 'function' as const,
            function: { name: k.name, arguments: JSON.stringify(k.args) },
          }))
        : undefined,
    },
  };
}
