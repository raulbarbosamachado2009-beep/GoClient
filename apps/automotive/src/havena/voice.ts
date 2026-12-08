import { pickAssistantVoice } from '@goclient/core';
import * as Speech from 'expo-speech';
import { Platform } from 'react-native';
import { readingMs, voiceRepliesPref } from '../settings/prefs';
import { lucasLog } from './log';
import { splitSpeech } from './speech-chunks';

/**
 * Voz do Lucas (síntese do próprio aparelho; a voz gerada por IA vem depois). Para a fala
 * sair junto com o texto e com voz de homem:
 * - prefere uma voz pt-BR **masculina e instalada no aparelho** (as "de rede" do Google
 *   demoram para começar, porque baixam o áudio na hora). A escolha está em
 *   `pickAssistantVoice` (@goclient/core), com testes;
 * - se o aparelho só tiver voz feminina, engrossa um pouco a voz padrão (tom mais grave);
 * - "acorda" o motor de voz quando o app abre, antes da primeira resposta.
 */
let voiceId: string | undefined;
let pitch = 1;
let picked: Promise<void> | null = null;

function pickVoice() {
  if (!picked)
    picked = (async () => {
      try {
        const all = await Speech.getAvailableVoicesAsync();
        const r = pickAssistantVoice(all);
        voiceId = r.voice?.identifier;
        pitch = r.male ? 1 : 0.82;
        lucasLog(
          'vozes',
          all.length,
          'pt-BR escolhida:',
          voiceId ?? 'padrão',
          r.male ? 'masc' : '',
        );
      } catch (e) {
        lucasLog('lista de vozes falhou', String(e));
        // Sem lista de vozes: usa a padrão do aparelho, mais grave.
        pitch = 0.82;
      }
    })();
  return picked;
}

/** Prepara o motor de voz (chamar ao abrir o app e o Lucas). */
export function warmVoice() {
  if (Platform.OS === 'web') return;
  // Pedir a lista de vozes já liga o motor de voz do Android (sem tocar nada, para não
  // atrapalhar o microfone, que abre ao mesmo tempo).
  pickVoice().catch(() => {});
}

/** Sem aviso do motor de voz depois disto, a fala é dada como travada e tentada de novo. */
const STALL_MS = 3500;
/** Com a voz padrão, espera mais (o motor de voz pode demorar a acordar na primeira fala). */
const STALL_DEFAULT_MS = 8000;
let token = 0;
/** Fala em andamento: interrompida, avisa quem pediu (onStopped). */
let current: (() => void) | null = null;

/**
 * Fala uma frase. Se a voz escolhida falhar (voz não instalada, motor de voz que não aceita
 * a voz pedida) ou o motor não der sinal de vida, tenta de novo com a voz padrão do aparelho.
 * Antes, uma falha era silenciosa: o Lucas "respondia" só na legenda (01/12/2026).
 */
export function say(
  text: string,
  handlers: {
    onStart: () => void;
    onDone: () => void;
    onStopped: () => void;
    /**
     * A voz chegou a um pedaço da fala: `sofar` é tudo o que já foi dito até o fim dele e
     * `part` só o pedaço. A legenda mostra o texto por aqui, junto com a voz.
     */
    onProgress?: (sofar: string, part: string) => void;
  },
) {
  stopVoice();
  const my = ++token;
  let started = false;
  let finished = false;
  let attempt = 0;
  let stall: ReturnType<typeof setTimeout> | null = null;
  const live = (a = attempt) => my === token && !finished && a === attempt;
  const finish = (cb: () => void, a = attempt) => {
    if (!live(a)) return;
    finished = true;
    if (stall) clearTimeout(stall);
    if (current === interrupt) current = null;
    cb();
  };
  const interrupt = () => finish(handlers.onStopped);
  current = interrupt;
  // Ajustes → "Respostas por voz" desligado: só a legenda, pelo tempo de leitura.
  if (!voiceRepliesPref.get()) {
    started = true;
    handlers.onStart();
    handlers.onProgress?.(text, text);
    stall = setTimeout(() => finish(handlers.onDone), readingMs(text));
    return;
  }
  const go = (withVoice: boolean) => {
    if (my !== token) return;
    const a = ++attempt;
    const retry = () => {
      if (!live(a)) return;
      if (withVoice && voiceId) {
        lucasLog('voz falhou; usando a voz padrão do aparelho', voiceId);
        // A voz escolhida não funciona neste aparelho: não usa mais.
        voiceId = undefined;
        pitch = 0.82;
        // Muda a tentativa antes de parar: o "parou" da fala anterior não conta mais.
        attempt++;
        Speech.stop();
        go(false);
      } else finish(handlers.onDone, a);
    };
    if (stall) clearTimeout(stall);
    stall = setTimeout(
      () => {
        if (!started) {
          lucasLog('motor de voz sem resposta');
          retry();
        }
      },
      withVoice ? STALL_MS : STALL_DEFAULT_MS,
    );
    // Pedaços curtos: o primeiro começa mais cedo e os outros entram na fila do motor de voz
    // assim que o primeiro toca. A legenda acompanha cada pedaço (onProgress).
    const parts = splitSpeech(text);
    const speakPart = (k: number) => {
      const last = k === parts.length - 1;
      Speech.speak(parts[k] as string, {
        language: 'pt-BR',
        voice: withVoice ? voiceId : undefined,
        pitch,
        // Um pouco mais rápida que o normal: respostas curtas, ditas dirigindo.
        rate: 1.05,
        onStart: () => {
          if (!live(a)) return;
          if (k === 0) {
            started = true;
            if (stall) clearTimeout(stall);
            handlers.onStart();
          }
          handlers.onProgress?.(parts.slice(0, k + 1).join(' '), parts[k] as string);
          // Primeiro pedaço tocando: os outros entram na fila do motor de voz.
          if (k === 0) for (let j = 1; j < parts.length; j++) speakPart(j);
        },
        onDone: () => {
          if (last) finish(handlers.onDone, a);
        },
        onStopped: () => finish(handlers.onStopped, a),
        onError: (e) => {
          if (!live(a)) return;
          lucasLog('erro do motor de voz', String(e?.message ?? e));
          if (!started) retry();
          else finish(handlers.onDone, a);
        },
      });
    };
    speakPart(0);
  };
  // A primeira fala espera a voz masculina ser escolhida (é rápido; só acontece uma vez).
  if (Platform.OS === 'web') go(false);
  else
    pickVoice()
      .catch(() => {})
      .then(() => go(!!voiceId));
}

export function stopVoice() {
  const c = current;
  current = null;
  c?.();
  Speech.stop();
}
