import Ionicons from '@expo/vector-icons/Ionicons';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, Text as RNText, StyleSheet, View } from 'react-native';
import { FONT } from '../../theme';
import type { SimMessage } from './data';
import { simNow } from './outbox';

/**
 * Mensagem de voz do WhatsApp simulado (Preview): grava de verdade pelo microfone do navegador
 * (getUserMedia + MediaRecorder) e toca de volta na bolha. Se o navegador não deixar usar o
 * microfone (ou a página de visualização bloquear), a gravação é simulada: o cronômetro e as
 * ondas andam igual, e a bolha toca em silêncio. Nada sai do navegador.
 */
export interface VoiceClip {
  /** Áudio gravado (blob: do navegador); null quando a gravação foi simulada. */
  url: string | null;
  /** Duração em segundos. */
  dur: number;
  /** Ondas da bolha (0–1), tiradas do volume real da gravação. */
  wave: number[];
}

const BARS = 28;
const clips = new Map<string, VoiceClip>();

export const fmtDur = (s: number) => {
  const t = Math.max(0, Math.round(s));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
};

/** Mensagem pronta para a conversa, com o áudio guardado para a bolha tocar. */
export function voiceMessage(clip: VoiceClip): SimMessage {
  const id = `v${Date.now()}`;
  clips.set(id, clip);
  return { id, out: true, text: fmtDur(clip.dur), time: simNow(), day: 'Hoje', kind: 'audio' };
}

/** Reduz os volumes medidos às barras da bolha, normalizados para o mais alto valer 1. */
function toWave(levels: number[]): number[] {
  if (!levels.length)
    return Array.from({ length: BARS }, (_, i) => 0.3 + 0.5 * Math.abs(Math.sin(i * 1.7)));
  const out: number[] = [];
  for (let i = 0; i < BARS; i++) {
    const a = Math.floor((i * levels.length) / BARS);
    const b = Math.max(a + 1, Math.floor(((i + 1) * levels.length) / BARS));
    let m = 0;
    for (let j = a; j < b && j < levels.length; j++) m = Math.max(m, levels[j] ?? 0);
    out.push(m);
  }
  const top = Math.max(...out, 0.05);
  return out.map((v) => Math.max(0.12, v / top));
}

/** Volume de mentira para a gravação simulada (parece fala: sobe e desce). */
const fakeLevel = (t: number) =>
  Math.max(0.08, 0.45 + 0.35 * Math.sin(t / 2.3) * Math.sin(t / 0.7) + (Math.random() - 0.5) * 0.3);

type Rec = {
  stream: MediaStream | null;
  recorder: MediaRecorder | null;
  chunks: Blob[];
  ctx: AudioContext | null;
  analyser: AnalyserNode | null;
  timer: ReturnType<typeof setInterval> | null;
  started: number;
  levels: number[];
};

/**
 * Gravador da conversa. `start` pede o microfone (o navegador pergunta na primeira vez);
 * `finish` devolve o áudio para enviar; `cancel` joga fora (lixeira).
 */
export function useVoiceRecorder() {
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [live, setLive] = useState<number[]>([]);
  const rec = useRef<Rec | null>(null);

  const cleanup = useCallback(() => {
    const r = rec.current;
    rec.current = null;
    if (!r) return;
    if (r.timer) clearInterval(r.timer);
    for (const t of r.stream?.getTracks() ?? []) t.stop();
    void r.ctx?.close().catch(() => {});
  }, []);
  useEffect(() => cleanup, [cleanup]);

  const start = useCallback(async () => {
    if (rec.current) return;
    const r: Rec = {
      stream: null,
      recorder: null,
      chunks: [],
      ctx: null,
      analyser: null,
      timer: null,
      started: Date.now(),
      levels: [],
    };
    rec.current = r;
    setRecording(true);
    setElapsed(0);
    setLive([]);
    try {
      const md = typeof navigator !== 'undefined' ? navigator.mediaDevices : undefined;
      if (!md?.getUserMedia || typeof MediaRecorder === 'undefined')
        throw new Error('sem microfone');
      const stream = await md.getUserMedia({ audio: true });
      if (rec.current !== r) {
        for (const t of stream.getTracks()) t.stop();
        return;
      }
      r.stream = stream;
      r.recorder = new MediaRecorder(stream);
      r.recorder.ondataavailable = (e) => {
        if (e.data.size) r.chunks.push(e.data);
      };
      r.recorder.start();
      try {
        r.ctx = new AudioContext();
        r.analyser = r.ctx.createAnalyser();
        r.analyser.fftSize = 512;
        r.ctx.createMediaStreamSource(stream).connect(r.analyser);
      } catch {
        r.analyser = null;
      }
    } catch {
      // Microfone negado ou indisponível: segue como gravação simulada.
    }
    r.started = Date.now();
    const buf = new Uint8Array(512);
    r.timer = setInterval(() => {
      const t = (Date.now() - r.started) / 1000;
      let level: number;
      if (r.analyser) {
        r.analyser.getByteTimeDomainData(buf);
        let sum = 0;
        for (const v of buf) sum += ((v - 128) / 128) ** 2;
        level = Math.min(1, Math.sqrt(sum / buf.length) * 6);
      } else level = fakeLevel(t * 10);
      r.levels.push(level);
      setElapsed(t);
      setLive((cur) => [...cur.slice(-(BARS - 1)), level]);
    }, 100);
  }, []);

  const cancel = useCallback(() => {
    const r = rec.current;
    if (r?.recorder && r.recorder.state !== 'inactive') r.recorder.stop();
    cleanup();
    setRecording(false);
  }, [cleanup]);

  const finish = useCallback(async (): Promise<VoiceClip | null> => {
    const r = rec.current;
    if (!r) return null;
    const dur = Math.max(1, (Date.now() - r.started) / 1000);
    const wave = toWave(r.levels);
    let url: string | null = null;
    const recorder = r.recorder;
    if (recorder && recorder.state !== 'inactive') {
      url = await new Promise<string | null>((done) => {
        recorder.onstop = () => {
          const blob = new Blob(r.chunks, { type: recorder.mimeType || 'audio/webm' });
          done(blob.size ? URL.createObjectURL(blob) : null);
        };
        recorder.stop();
      });
    }
    cleanup();
    setRecording(false);
    return { url, dur, wave };
  }, [cleanup]);

  return { recording, elapsed, live, start, cancel, finish };
}

/** Bolinha vermelha piscando + cronômetro + ondas ao vivo (no lugar do campo de texto). */
export function RecordingStrip({
  elapsed,
  live,
  px,
  ink,
  sub,
  red,
}: {
  elapsed: number;
  live: number[];
  px: (pt: number) => number;
  ink: string;
  sub: string;
  red: string;
}) {
  const blink = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(blink, {
          toValue: 0.2,
          duration: 500,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(blink, {
          toValue: 1,
          duration: 500,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [blink]);
  const bars = [...Array.from({ length: Math.max(0, BARS - live.length) }, () => 0), ...live];
  return (
    <View
      accessibilityLabel={`Gravando áudio, ${fmtDur(elapsed)}`}
      style={{
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: px(10),
        paddingHorizontal: px(8),
      }}
    >
      <Animated.View
        style={{
          width: px(10),
          height: px(10),
          borderRadius: px(5),
          backgroundColor: red,
          opacity: blink,
        }}
      />
      <RNText
        style={{ fontFamily: FONT.displayRegular, fontSize: px(16), color: ink, minWidth: px(40) }}
      >
        {fmtDur(elapsed)}
      </RNText>
      <View
        style={[styles.wave, { gap: px(2), height: px(26), flex: 1, justifyContent: 'flex-end' }]}
      >
        {bars.map((v, i) => (
          <View
            // biome-ignore lint/suspicious/noArrayIndexKey: barras em posição fixa
            key={i}
            style={{
              width: px(2.5),
              height: Math.max(px(3), px(24) * v),
              borderRadius: px(2),
              backgroundColor: v ? sub : 'transparent',
            }}
          />
        ))}
      </View>
    </View>
  );
}

/* ---------------- Tocar na bolha ---------------- */

/** Só um áudio toca por vez: começar outro para o anterior. */
let stopCurrent: (() => void) | null = null;

const parseDur = (text: string) => {
  const m = /^(\d+):(\d{2})$/.exec(text.trim());
  return m ? Number(m[1]) * 60 + Number(m[2]) : 8;
};
const SAMPLE_WAVE = toWave([]);

/** Bolha de áudio com play/pausa, ondas que se pintam com o andamento e o tempo. */
export function VoiceBubble({
  msg,
  px,
  ink,
  sub,
  green,
}: {
  msg: SimMessage;
  px: (pt: number) => number;
  ink: string;
  sub: string;
  green: string;
}) {
  const clip = clips.get(msg.id);
  const dur = clip?.dur ?? parseDur(msg.text);
  const wave = clip?.wave ?? SAMPLE_WAVE;
  const [playing, setPlaying] = useState(false);
  const [pos, setPos] = useState(0);
  const audio = useRef<HTMLAudioElement | null>(null);
  const tick = useRef<ReturnType<typeof setInterval> | null>(null);

  const stop = useCallback((reset: boolean) => {
    if (tick.current) clearInterval(tick.current);
    tick.current = null;
    audio.current?.pause();
    setPlaying(false);
    if (reset) {
      setPos(0);
      if (audio.current) audio.current.currentTime = 0;
    }
  }, []);
  useEffect(
    () => () => {
      if (tick.current) clearInterval(tick.current);
      audio.current?.pause();
    },
    [],
  );

  const toggle = () => {
    if (playing) {
      stop(false);
      stopCurrent = null;
      return;
    }
    stopCurrent?.();
    stopCurrent = () => stop(false);
    setPlaying(true);
    const from = pos >= dur ? 0 : pos;
    if (clip?.url && typeof Audio !== 'undefined') {
      if (!audio.current) audio.current = new Audio(clip.url);
      const a = audio.current;
      a.currentTime = from;
      a.onended = () => stop(true);
      void a.play().catch(() => stop(false));
      tick.current = setInterval(() => setPos(a.currentTime), 80);
    } else {
      // Gravação simulada ou áudio de exemplo: o andamento corre no relógio.
      const t0 = Date.now() - from * 1000;
      tick.current = setInterval(() => {
        const p = (Date.now() - t0) / 1000;
        if (p >= dur) stop(true);
        else setPos(p);
      }, 80);
    }
  };

  const done = pos / dur;
  return (
    <View style={[styles.wave, { gap: px(10), paddingTop: px(2) }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={playing ? 'Pausar áudio' : 'Ouvir áudio'}
        onPress={toggle}
        hitSlop={px(10)}
      >
        <Ionicons name={playing ? 'pause' : 'play'} size={px(26)} color={sub} />
      </Pressable>
      <View style={[styles.wave, { gap: px(2), height: px(26) }]}>
        {wave.map((v, i) => {
          const on = (i + 0.5) / wave.length <= done;
          return (
            <View
              // biome-ignore lint/suspicious/noArrayIndexKey: barras em posição fixa
              key={i}
              style={{
                width: px(2.5),
                height: Math.max(px(3), px(24) * v),
                borderRadius: px(2),
                backgroundColor: on ? green : sub,
                opacity: on ? 1 : 0.6,
              }}
            />
          );
        })}
      </View>
      <RNText
        style={{ fontFamily: FONT.displayRegular, fontSize: px(13), color: playing ? ink : sub }}
      >
        {fmtDur(playing || pos > 0 ? pos : dur)}
      </RNText>
    </View>
  );
}

const styles = StyleSheet.create({
  wave: { flexDirection: 'row', alignItems: 'center' },
});
