import { ExpoSpeechRecognitionModule } from 'expo-speech-recognition';

/**
 * O microfone (reconhecimento de voz do aparelho) é um só. Dois usuários disputam ele:
 * a conversa com o Lucas (`session`) e a escuta da palavra de ativação (`wake`). Quem
 * "tem" o microfone recebe os eventos; o outro ignora. A conversa tem prioridade: ao abrir,
 * ela toma o microfone; ao fechar, devolve, e a escuta da ativação volta.
 *
 * Um terceiro usuário é a página do WhatsApp Web (`web`), quando a pessoa grava um áudio:
 * ela passa na frente de todos, porque o reconhecimento de voz aberto ao mesmo tempo deixa
 * a gravação muda ou faz o WhatsApp dizer que não achou o microfone.
 *
 * Mas a pessoa abrir o Lucas (toque ou voz) sempre ganha: se a página do WhatsApp pediu o
 * microfone e nunca avisou que soltou, o Lucas ficava surdo para sempre (01/12/2026). Pelo
 * mesmo motivo, a ativação por voz volta depois de um tempo longo sem a página soltar.
 */
/** Depois disto com o microfone "preso" pela página, a ativação por voz volta a ouvir. */
export const WEB_STALE_MS = 10 * 60_000;
export type MicUser = 'session' | 'wake' | 'web';

let owner: MicUser | null = null;
let since = 0;
const listeners = new Set<() => void>();

export const mic = {
  owner: () => owner,
  owns: (u: MicUser) => owner === u,
  /** Toma o microfone. Devolve se trocou de dono (aí o reconhecimento anterior foi fechado). */
  claim(u: MicUser, now = Date.now()): 'same' | 'switched' | 'denied' {
    if (u === 'wake' && owner === 'session') return 'denied';
    if (u === 'wake' && owner === 'web' && now - since < WEB_STALE_MS) return 'denied';
    if (owner === u) return 'same';
    const had = owner;
    owner = u;
    since = now;
    if (had) ExpoSpeechRecognitionModule.abort?.();
    for (const l of listeners) l();
    return had ? 'switched' : 'same';
  },
  release(u: MicUser) {
    if (owner !== u) return;
    owner = null;
    for (const l of listeners) l();
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
};
