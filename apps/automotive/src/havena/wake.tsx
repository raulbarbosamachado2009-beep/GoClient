import { matchWakePhrase } from '@goclient/core';
import { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import { isLucasOpen, openLucas } from '../shell/island';
import { useContinuousListener } from './listener';
import { watchLocalLlm } from './local-llm';
import { mic } from './mic';
import { useWakeEnabled } from './settings';

/**
 * Ativação por voz: com o app aberto e o Lucas fechado, o microfone fica ouvindo só para
 * reconhecer uma das chamadas (qualquer cumprimento + "Lucas": "olá Lucas", "boa tarde Lucas", "salve Lucas"; "bom dia", "oh IA", "olá
 * inteligência artificial"; regras em `matchWakePhrase`, @goclient/core). Ao ouvir, abre o
 * Lucas, que já responde ao que veio junto ("olá Lucas, que horas são").
 *
 * Nada do que é ouvido aqui sai do aparelho além do próprio reconhecimento de voz do
 * sistema; frases sem a chamada são descartadas. Liga e desliga em Ajustes.
 */
export function WakeListener() {
  const [enabled] = useWakeEnabled();
  // IA offline: carrega sozinha quando a internet cai e solta a memória quando ela volta.
  useEffect(() => watchLocalLlm(), []);
  const listener = useContinuousListener('wake', {
    onUtterance: (text) => {
      const m = matchWakePhrase(text);
      if (!m) return;
      // O Lucas abre dentro da ilha dinâmica (multimídia e, desde 03/12/2026, também no
      // celular, igual ao toque no botão dele).
      if (!isLucasOpen()) openLucas(m);
    },
  });
  const ref = useRef(listener);
  ref.current = listener;

  useEffect(() => {
    if (Platform.OS === 'web' || !enabled) {
      ref.current.release();
      return;
    }
    const sync = () => {
      const active = AppState.currentState === 'active';
      // O Lucas aberto (por toque ou voz) tem o microfone; quando ele fecha, volta a ouvir.
      if (active && mic.owner() === null) {
        ref.current.start();
      } else if (!active) ref.current.release();
    };
    sync();
    const unMic = mic.subscribe(() => {
      // Espera o reconhecimento do Lucas fechar antes de reabrir.
      if (mic.owner() === null) setTimeout(sync, 400);
    });
    const app = AppState.addEventListener('change', sync);
    return () => {
      unMic();
      app.remove();
      ref.current.release();
    };
  }, [enabled]);

  return null;
}
