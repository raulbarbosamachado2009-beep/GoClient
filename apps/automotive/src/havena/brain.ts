import { getAccessToken } from '../auth/session';
import { SUPABASE_KEY, SUPABASE_URL } from '../auth/supabase';
import { BRAIN_VIA_SERVER, NVIDIA_API_KEY } from '../integrations/env';

/**
 * Cérebro da Havena: um modelo de linguagem na nuvem (NVIDIA, plano gratuito) que entende o
 * pedido e chama **ferramentas** do app. As ferramentas estão em `tools.ts`; aqui só a
 * conversa com o modelo.
 *
 * Modelo escolhido pelo teste real com a chave (workflow "NVIDIA check", 22/11/2026):
 * Nemotron 3.5 Super acertou 4/4 ações em ~3,5 s; Mistral Large 4 também 4/4 (~6 s), fica de
 * reserva. Sem internet ou sem chave, a Havena usa os comandos fixos (`offline.ts`).
 */
const BASE = 'https://integrate.api.nvidia.com/v1';
const MODELS = ['nvidia/nemotron-3.5-super-vl-120b-a12b', 'mistralai/mistral-large-4-1t-a52b'];

export { BRAIN_ENABLED } from '../integrations/env';

export interface ToolSpec {
  name: string;
  description: string;
  parameters: { type: 'object'; properties: Record<string, unknown>; required?: string[] };
}

export type Message =
  | { role: 'system' | 'user'; content: string }
  | {
      role: 'assistant';
      content: string | null;
      tool_calls?: {
        id: string;
        type: 'function';
        function: { name: string; arguments: string };
      }[];
    }
  | { role: 'tool'; tool_call_id: string; content: string };

export interface ModelReply {
  text: string;
  calls: { id: string; name: string; args: Record<string, unknown> }[];
  raw: Message;
}

export async function ask(messages: Message[], tools: ToolSpec[]): Promise<ModelReply> {
  let lastError: Error | null = null;
  for (const model of MODELS) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 25000);
      const payload = JSON.stringify({
        model,
        temperature: 0.2,
        max_tokens: 500,
        messages,
        tools: tools.map((t) => ({ type: 'function', function: t })),
        tool_choice: 'auto',
      });
      let call: Promise<Response>;
      if (BRAIN_VIA_SERVER) {
        // Pelo servidor: ele acrescenta a chave (guardada lá) e repassa para a NVIDIA.
        const token = await getAccessToken();
        if (!token) {
          clearTimeout(timer);
          throw new Error('IA: entre na sua conta de novo.');
        }
        call = fetch(`${SUPABASE_URL}/functions/v1/brain`, {
          method: 'POST',
          signal: ctrl.signal,
          headers: {
            apikey: SUPABASE_KEY,
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: payload,
        });
      } else {
        call = fetch(`${BASE}/chat/completions`, {
          method: 'POST',
          signal: ctrl.signal,
          headers: {
            Authorization: `Bearer ${NVIDIA_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: payload,
        });
      }
      const res = await call.finally(() => clearTimeout(timer));
      if (!res.ok) throw new Error(`IA: erro ${res.status}`);
      const json = (await res.json()) as {
        choices?: {
          message?: {
            content?: string | null;
            tool_calls?: { id: string; function?: { name?: string; arguments?: string } }[];
          };
        }[];
      };
      const msg = json.choices?.[0]?.message;
      const calls =
        msg?.tool_calls?.map((c) => {
          let args: Record<string, unknown> = {};
          try {
            args = JSON.parse(c.function?.arguments || '{}');
          } catch {}
          return { id: c.id, name: c.function?.name ?? '', args };
        }) ?? [];
      return {
        text: stripThinking(msg?.content ?? ''),
        calls,
        raw: {
          role: 'assistant',
          content: msg?.content ?? null,
          tool_calls: msg?.tool_calls?.map((c) => ({
            id: c.id,
            type: 'function' as const,
            function: { name: c.function?.name ?? '', arguments: c.function?.arguments ?? '{}' },
          })),
        },
      };
    } catch (e) {
      lastError = e instanceof Error ? e : new Error(String(e));
    }
  }
  throw lastError ?? new Error('IA indisponível');
}

/** Alguns modelos mandam o raciocínio entre <think>…</think>: não é para falar em voz alta. */
function stripThinking(t: string) {
  return t.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
}
