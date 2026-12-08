import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { endIslandTask, startIslandTask } from '../shell/island';
import { Capsule, IOS, pt, T } from '../shell/island-ui';
import { PixelIcon } from '../shell/pixel-icon';
import { HavenaCaption } from './caption';
import { LucasCloud, type LucasState } from './cloud';
import { useHavenaSession, type WakeStart } from './session';

/** Largura da ilha com o Lucas e da legenda dentro dela. */
export const LUCAS_W = 680;
const CAPTION_W = LUCAS_W - pt(15) * 2;

/**
 * Lucas dentro da ilha dinâmica (multimídia, pedido de 02/12/2026): tocar na nuvem do menu
 * (ou na ilha em repouso, ou chamar pela voz) maximiza a ilha com a nuvem no meio e, embaixo
 * dela, o que a pessoa fala e o que o Lucas responde. Quando ele precisa de uma permissão ou
 * de uma escolha ("Posso enviar?"), as opções aparecem na própria ilha em cápsulas. Pensando,
 * aparecem os quadradinhos de carregamento.
 *
 * No app instalado é a sessão de verdade (`useHavenaSession`). No Preview, uma conversa de
 * exemplo mostra os momentos: ouvindo, pensando, falando e pedindo confirmação.
 */
export function LucasIsland({
  wakeStart,
  compact,
  onWide,
}: {
  wakeStart?: WakeStart;
  /** Celular: unidades de tela por pt do aparelho; liga o formato pequeno (só a nuvem). */
  compact?: number;
  /** Celular: avisa quando a ilha precisa alargar (Lucas falando ou pedindo uma escolha). */
  onWide?: (wide: boolean) => void;
}) {
  const live = Platform.OS !== 'web';
  const session = useHavenaSession(live, wakeStart);
  const demo = useDemo(!live);

  const state: LucasState = live
    ? session.phase === 'listening'
      ? 'listen'
      : session.phase === 'thinking'
        ? 'think'
        : session.mood === 'joke' && session.phase === 'speaking'
          ? 'joke'
          : session.mood === 'sad'
            ? 'sad'
            : session.phase === 'speaking'
              ? 'speak'
              : 'idle'
    : demo.state;
  const userLine = live
    ? (session.phase === 'listening' || session.phase === 'thinking') && !!session.heard
    : demo.user;
  const text = live
    ? userLine
      ? session.heard
      : session.phase === 'listening'
        ? 'Pode falar…'
        : session.caption
    : demo.text;
  const thinking = state === 'think';
  const options =
    live && session.awaiting && session.phase !== 'thinking'
      ? [
          { label: 'Sim', primary: true, onPress: () => session.reply(true) },
          { label: 'Não', primary: false, onPress: () => session.reply(false) },
        ]
      : demo.options;

  // Celular: a fala da pessoa continua visível (em cinza, acima) quando o Lucas responde.
  const lastUser = useRef('');
  if (userLine && text) lastUser.current = text;
  else if (state === 'listen' && !userLine) lastUser.current = '';
  const heardLine = !userLine ? lastUser.current : '';
  const wide =
    !!compact &&
    (!!options?.length || state === 'speak' || !!userLine || (!!text && state !== 'listen'));
  useEffect(() => {
    if (compact) onWide?.(wide);
  }, [compact, wide, onWide]);
  if (compact) {
    const u = compact;
    return (
      <View
        style={{
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8 * u,
          // Ouvindo/pensando: nuvem no meio do quadrado (150 × 129 pt, ver dynamic-island).
          minHeight: wide ? 0 : 129 * u - pt(15) * 2,
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Lucas (toque para falar)"
          onPress={live ? session.talk : demo.restart}
        >
          <LucasCloud size={(wide ? 52 : 76) * u} state={state} />
        </Pressable>
        {wide && !!heardLine && (
          <Text
            numberOfLines={2}
            style={{
              width: 290 * u,
              textAlign: 'center',
              color: 'rgba(255,255,255,0.55)',
              fontSize: 13 * u,
              lineHeight: 17 * u,
            }}
          >
            {heardLine}
          </Text>
        )}
        {wide && (
          <HavenaCaption
            width={290 * u}
            text={text}
            instant={userLine}
            msPerChar={live && !userLine ? session.captionPace : undefined}
          />
        )}
        {wide && options && (
          <View style={[styles.options, { gap: 8 * u }]}>
            {options.map((o) => (
              <Capsule
                key={o.label}
                label={o.label}
                tint={o.primary ? IOS.blue : IOS.fill}
                onPress={o.onPress}
                style={{ flex: 1 }}
                height={40 * u}
              />
            ))}
          </View>
        )}
      </View>
    );
  }
  return (
    <View style={styles.wrap}>
      <View style={styles.top}>
        {/* Sem o nome "LUCAS" no alto (pedido de 02/12/2026): só o estado, à direita. */}
        <View />
        {thinking ? (
          <View style={styles.status}>
            <PixelIcon color={IOS.blue} cell={6} />
            <Text style={T.footnote}>{demo.busy ?? 'Pensando…'}</Text>
          </View>
        ) : (
          <Text style={T.footnote}>
            {state === 'listen' ? 'Ouvindo' : state === 'idle' ? 'Toque na nuvem para falar' : ''}
          </Text>
        )}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Lucas (toque para falar)"
        onPress={live ? session.talk : demo.restart}
      >
        <LucasCloud size={176} state={state} />
      </Pressable>
      <View style={styles.caption}>
        <HavenaCaption
          width={CAPTION_W}
          text={text}
          instant={userLine}
          msPerChar={live && !userLine ? session.captionPace : undefined}
        />
      </View>
      {options && (
        <View style={styles.options}>
          {options.map((o) => (
            <Capsule
              key={o.label}
              label={o.label}
              tint={o.primary ? IOS.blue : IOS.fill}
              onPress={o.onPress}
              style={{ flex: 1 }}
              height={pt(50)}
            />
          ))}
        </View>
      )}
    </View>
  );
}

type DemoOption = { label: string; primary: boolean; onPress: () => void };

/**
 * Preview: conversa de exemplo (dados fictícios) que passa por todos os estados da ilha.
 * "Avisa o próximo cliente" → pensando → mensagem escrita e "Posso enviar?" → Sim/Não.
 */
function useDemo(on: boolean) {
  const [step, setStep] = useState(0);
  const [answer, setAnswer] = useState<'yes' | 'no' | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const go = (next: number, ms: number) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setStep(next), ms);
  };
  // biome-ignore lint/correctness/useExhaustiveDependencies: avança só na troca de passo
  useEffect(() => {
    if (!on) return;
    if (step === 0) go(1, 1600);
    else if (step === 1) go(2, 2600);
    else if (step === 2) go(3, 1800);
    else if (step === 5) {
      startIslandTask({ id: 'lucas-demo', sub: 'WhatsApp', title: 'Enviando para Rocha Concept' });
      go(6, 1800);
    } else if (step === 6) {
      endIslandTask('lucas-demo');
      go(0, 4200);
    } else if (step === 7) go(0, 3600);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [on, step]);
  useEffect(() => () => endIslandTask('lucas-demo'), []);
  const restart = () => {
    setAnswer(null);
    setStep(0);
  };
  const steps: Record<
    number,
    { state: LucasState; text: string; user?: boolean; busy?: string; options?: DemoOption[] }
  > = {
    0: { state: 'listen', text: 'Pode falar…' },
    1: { state: 'listen', text: 'Lucas, avisa o próximo cliente que estamos chegando', user: true },
    2: {
      state: 'think',
      text: 'Lucas, avisa o próximo cliente que estamos chegando',
      user: true,
    },
    3: {
      state: 'speak',
      text: 'Escrevi para a Rocha Concept Store: "Olá! Chegamos em uns 6 minutos." Posso enviar?',
      options: [
        {
          label: 'Enviar',
          primary: true,
          onPress: () => {
            setAnswer('yes');
            setStep(5);
          },
        },
        {
          label: 'Não enviar',
          primary: false,
          onPress: () => {
            setAnswer('no');
            setStep(7);
          },
        },
      ],
    },
    5: { state: 'think', text: 'Enviar', user: true, busy: 'Enviando a mensagem…' },
    6: { state: 'speak', text: 'Enviado!' },
    7: { state: 'idle', text: 'Tudo bem, não enviei.' },
  };
  const s = steps[step] ?? steps[0];
  return {
    state: s?.state ?? 'idle',
    text: s?.text ?? '',
    user: !!s?.user,
    busy: s?.busy,
    options: s?.options,
    answer,
    restart,
  };
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: pt(6), paddingBottom: pt(4) },
  top: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: pt(22),
  },
  status: { flexDirection: 'row', alignItems: 'center', gap: pt(8) },
  caption: { width: CAPTION_W, alignItems: 'center' },
  options: { alignSelf: 'stretch', flexDirection: 'row', gap: pt(10), marginTop: pt(4) },
});
