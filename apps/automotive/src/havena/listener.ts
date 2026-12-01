import { commitSegment, joinTranscript } from '@goclient/core';
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { useCallback, useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { isOnline } from './connectivity';
import { lucasLog } from './log';
import { type MicUser, mic } from './mic';
import { offlineVoiceReady, prepareOfflineVoice } from './offline-voice';

/**
 * Escuta contínua com o reconhecimento de voz do aparelho, usada pela conversa com o Lucas
 * e pela palavra de ativação.
 *
 * - Modo contínuo: o microfone não fecha sozinho depois de uma frase (no Android 13+ ele
 *   também não apita a cada vez). Se o aparelho fechar mesmo assim (silêncio longo, erro de
 *   rede), reabre logo em seguida, enquanto a escuta estiver ligada.
 * - Frase completa: no modo contínuo cada trecho chega como "final" separado ("bom", depois
 *   "dia"). Os trechos são juntados e a frase só é entregue depois de um instante de silêncio,
 *   então "bom dia" chega inteiro, e não só "bom".
 */
const SILENCE_MS = 1100;
const RESTART_MS = 250;
const MAX_FAILS = 6;

/**
 * - permission: a pessoa não deu o microfone;
 * - no-service: o aparelho não tem serviço de reconhecimento de voz (falta o app Google);
 * - unavailable: o serviço existe, mas falhou várias vezes seguidas (`detail` = último erro).
 */
export type MicProblem = 'permission' | 'no-service' | 'unavailable';

const GOOGLE = 'com.google.android.googlequicksearchbox';
let service: { pkg?: string; ok: boolean } | null = null;

/**
 * Qual serviço de reconhecimento usar no Android. Muitos aparelhos (Xiaomi, Realme, Oppo,
 * Samsung…) vêm com o serviço da própria marca como padrão, que não entende pt-BR direito ou
 * não funciona com outros apps: o Lucas não ouvia nada (01/12/2026). Se o do Google estiver
 * instalado, o Lucas usa ele; senão, o padrão do aparelho. Sem nenhum, avisa a pessoa.
 */
function recognitionService() {
  if (service) return service;
  if (Platform.OS !== 'android') {
    service = { ok: true };
    return service;
  }
  try {
    const list = ExpoSpeechRecognitionModule.getSpeechRecognitionServices() ?? [];
    const def = ExpoSpeechRecognitionModule.getDefaultRecognitionService()?.packageName ?? '';
    const available = ExpoSpeechRecognitionModule.isRecognitionAvailable();
    lucasLog('serviços de voz', JSON.stringify({ list, def, available }));
    if (list.includes(GOOGLE)) service = { pkg: GOOGLE, ok: true };
    else service = { ok: available || list.length > 0 };
  } catch (e) {
    lucasLog('serviços de voz: erro', String(e));
    service = { ok: true };
  }
  return service;
}

/**
 * Permissão do microfone. Só abre o pedido do sistema quando ela ainda falta e quem pediu foi
 * a pessoa (abrir o Lucas). A escuta de ativação só confere: pedir abre uma janela do sistema
 * por cima do app (mesmo com a permissão já dada), o que pausa o app; ao voltar, a ativação
 * religava e pedia de novo, num laço sem fim que deixava o app inteiro sem responder ao toque
 * (travamento no celular, 29/11/2026).
 */
async function micPermission(ask: boolean) {
  const now = await ExpoSpeechRecognitionModule.getPermissionsAsync().catch(() => null);
  if (now?.granted || !ask || now?.canAskAgain === false) return now;
  return ExpoSpeechRecognitionModule.requestPermissionsAsync().catch(() => null);
}

export function useContinuousListener(
  user: MicUser,
  handlers: {
    /** Frase em andamento (para a legenda acompanhar a fala). */
    onPartial?: (text: string) => void;
    /** Frase completa, com as outras formas que o reconhecimento entendeu. */
    onUtterance: (text: string, alternatives: string[]) => void;
    onProblem?: (p: MicProblem, detail?: string) => void;
  },
) {
  const h = useRef(handlers);
  h.current = handlers;
  const wanted = useRef(false);
  const running = useRef(false);
  const committed = useRef<string[]>([]);
  const partial = useRef('');
  const alts = useRef<string[]>([]);
  const silence = useRef<ReturnType<typeof setTimeout> | null>(null);
  const restart = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fails = useRef(0);
  const lastError = useRef('');
  const retry = useRef<() => void>(() => {});

  const clearTimers = useCallback(() => {
    if (silence.current) clearTimeout(silence.current);
    if (restart.current) clearTimeout(restart.current);
    silence.current = null;
    restart.current = null;
  }, []);

  const reset = useCallback(() => {
    committed.current = [];
    partial.current = '';
    alts.current = [];
  }, []);

  const flush = useCallback(() => {
    if (silence.current) clearTimeout(silence.current);
    silence.current = null;
    const text = joinTranscript(committed.current, partial.current);
    const others = alts.current;
    reset();
    if (text) h.current.onUtterance(text, others);
  }, [reset]);

  const begin = useCallback(async () => {
    if (!wanted.current || running.current || !mic.owns(user)) return;
    // Marca já como ligado: duas chamadas seguidas não abrem o microfone duas vezes.
    running.current = true;
    const perm = await micPermission(user !== 'wake');
    if (!perm?.granted) {
      lucasLog(user, 'sem permissão do microfone', JSON.stringify(perm));
      running.current = false;
      wanted.current = false;
      h.current.onProblem?.('permission');
      return;
    }
    if (!wanted.current || !mic.owns(user)) {
      running.current = false;
      return;
    }
    const svc = recognitionService();
    if (!svc.ok) {
      running.current = false;
      wanted.current = false;
      h.current.onProblem?.('no-service');
      return;
    }
    // Sem internet e com o pacote pt-BR no aparelho: reconhece no próprio aparelho.
    const onDevice = !isOnline() && offlineVoiceReady();
    prepareOfflineVoice(isOnline());
    try {
      ExpoSpeechRecognitionModule.start({
        lang: 'pt-BR',
        requiresOnDeviceRecognition: onDevice,
        androidRecognitionServicePackage: onDevice ? undefined : svc.pkg,
        interimResults: true,
        continuous: true,
        addsPunctuation: true,
        // Outras formas de entender a mesma fala (nomes e ruas costumam sair errados).
        maxAlternatives: 3,
        // Ativação e nome do assistente: ajudam o reconhecimento a escrever certo (iOS).
        contextualStrings: [
          'Lucas',
          'olá Lucas',
          'oi Lucas',
          'boa tarde Lucas',
          'boa noite Lucas',
          'bom dia Lucas',
          'oh IA',
          'inteligência artificial',
          'Kyte',
        ],
      });
    } catch (e) {
      lucasLog(user, 'start falhou', String(e));
      lastError.current = String(e);
      fails.current += 1;
      running.current = false;
      if (fails.current >= MAX_FAILS) {
        wanted.current = false;
        h.current.onProblem?.('unavailable', lastError.current);
      } else retry.current();
    }
  }, [user]);

  const scheduleRestart = useCallback(
    (delay?: number) => {
      if (!wanted.current || restart.current) return;
      // Depois de vários erros seguidos (sem internet, serviço ocupado), espera mais.
      const wait = delay ?? RESTART_MS * (fails.current > 2 ? 8 : 1);
      restart.current = setTimeout(() => {
        restart.current = null;
        void begin();
      }, wait);
    },
    [begin],
  );

  retry.current = () => scheduleRestart();

  // Outro tomou o microfone: esta escuta para (sem mexer no reconhecimento, que agora é dele).
  useEffect(
    () =>
      mic.subscribe(() => {
        if (mic.owns(user)) return;
        wanted.current = false;
        running.current = false;
        clearTimers();
        reset();
      }),
    [user, reset, clearTimers],
  );

  /** Liga a escuta (toma o microfone para `user`). */
  const start = useCallback(() => {
    const got = mic.claim(user);
    if (got === 'denied') return;
    wanted.current = true;
    fails.current = 0;
    if (running.current) return;
    // Trocou de dono: espera o reconhecimento anterior fechar antes de abrir de novo.
    if (got === 'switched') scheduleRestart(400);
    else void begin();
  }, [user, begin, scheduleRestart]);

  /** Desliga a escuta (ex.: enquanto o Lucas fala, para não ouvir a própria voz). */
  const pause = useCallback(() => {
    wanted.current = false;
    clearTimers();
    reset();
    if (running.current && mic.owns(user)) ExpoSpeechRecognitionModule.abort?.();
    running.current = false;
  }, [user, reset, clearTimers]);

  /** Desliga e devolve o microfone. */
  const release = useCallback(() => {
    pause();
    mic.release(user);
  }, [pause, user]);

  useSpeechRecognitionEvent('result', (e) => {
    if (!mic.owns(user) || !wanted.current) return;
    fails.current = 0;
    const t = e.results[0]?.transcript ?? '';
    if (e.isFinal) {
      committed.current = commitSegment(committed.current, t);
      partial.current = '';
      alts.current = e.results
        .slice(1)
        .map((r) => r.transcript.trim())
        .filter((a) => a && a !== t.trim());
    } else {
      partial.current = t;
    }
    const text = joinTranscript(committed.current, partial.current);
    if (!text) return;
    h.current.onPartial?.(text);
    if (silence.current) clearTimeout(silence.current);
    silence.current = setTimeout(flush, e.isFinal ? SILENCE_MS - 300 : SILENCE_MS);
  });

  useSpeechRecognitionEvent('end', () => {
    if (!mic.owns(user)) return;
    running.current = false;
    // O aparelho fechou o microfone: entrega o que já ouviu e reabre.
    if (joinTranscript(committed.current, partial.current)) flush();
    if (wanted.current) scheduleRestart();
  });

  useSpeechRecognitionEvent('start', () => {
    if (mic.owns(user)) lucasLog(user, 'ouvindo');
  });

  useSpeechRecognitionEvent('error', (e) => {
    if (!mic.owns(user)) return;
    if (e.error !== 'no-speech' && e.error !== 'aborted')
      lucasLog(user, 'erro do reconhecimento', e.error, e.message);
    if (e.error === 'not-allowed') {
      wanted.current = false;
      h.current.onProblem?.('permission');
      return;
    }
    // Silêncio e cancelamento não são falhas: o 'end' reabre o microfone.
    if (e.error === 'no-speech' || e.error === 'speech-timeout' || e.error === 'aborted') return;
    lastError.current = e.error;
    // O serviço do Google não serviu (sem pt-BR, desativado): volta para o padrão do aparelho.
    if (
      service?.pkg &&
      (e.error === 'language-not-supported' || e.error === 'service-not-allowed')
    ) {
      lucasLog(user, 'trocando para o serviço de voz padrão do aparelho');
      service = { ok: true };
    }
    // Serviço de voz ocupado (outro app ou um reconhecimento anterior ainda fechando):
    // fecha o nosso e espera mais antes de reabrir.
    if (e.error === 'busy') ExpoSpeechRecognitionModule.abort?.();
    fails.current += 1;
    if (fails.current >= MAX_FAILS) {
      wanted.current = false;
      h.current.onProblem?.('unavailable', lastError.current);
    }
  });

  useEffect(
    () => () => {
      clearTimers();
      if (mic.owns(user)) {
        wanted.current = false;
        ExpoSpeechRecognitionModule.abort?.();
        mic.release(user);
      }
    },
    [user, clearTimers],
  );

  return { start, pause, release, isOn: () => wanted.current };
}
