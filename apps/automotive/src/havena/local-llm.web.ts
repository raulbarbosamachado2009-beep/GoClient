import type { Message, ModelReply, ToolSpec } from './brain';

/** No Preview (web) não há IA offline que conversa: o Lucas usa a IA de comandos. */
export const localLlmSupported = () => false;
export function warmLocalLlm() {}
export function watchLocalLlm() {}
export async function askLocal(_m: Message[], _t: ToolSpec[]): Promise<ModelReply> {
  throw new Error('IA offline indisponível no Preview');
}
