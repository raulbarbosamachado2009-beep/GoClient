import {
  answerClock,
  matchWakePhrase,
  nowContext,
  parseAccountRequest,
  parseNotifyRequest,
  parseOfflineIntent,
  stripWakePhrase,
} from '@goclient/core';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { useStops } from '../map/stops';
import { usePrototype } from '../prototype/state';
import { planAccount } from './account';
import { ask, BRAIN_ENABLED, type Message, type ModelReply, type ToolSpec } from './brain';
import { cloudUsable, isOnline, markCloudDown } from './connectivity';
import { type MicProblem, useContinuousListener } from './listener';
import { askLocal, localLlmSupported, warmLocalLlm } from './local-llm';
import { lucasLog } from './log';
import { isJoke, laughLine, type Mood, sorry } from './mood';
import { planNotify } from './notify';
import { fixedCommand, yesNo } from './offline';
import { answerDestination, answerOffline } from './offline-brain';
import { SPEECH_MS_PER_CHAR } from './speech-chunks';
import {
  type Ask,
  type Done,
  type HavenaDeps,
  LOCAL_TOOL_SPECS,
  type Reply,
  runTool,
  TOOL_SPECS,
  type ToolOutcome,
} from './tools';
import { say, stopVoice, warmVoice } from './voice';

/**
 * Uma conversa com o Lucas: ouvir (reconhecimento de voz do aparelho), entender (comandos
 * fixos ou modelo na nuvem), agir (ferramentas, com confirmação para o que muda algo) e
 * responder (voz do aparelho + legenda).
 *
 * A conversa não tem fim: depois de ativado, o Lucas fica ouvindo até a pessoa fechar. Ele só
 * desliga o microfone enquanto pensa e fala (para não ouvir a própria voz) e volta a ouvir
 * logo depois. Tocar no círculo enquanto ele fala interrompe e já abre o microfone.
 */
export type Phase = 'listening' | 'thinking' | 'speaking' | 'idle';

const SYSTEM = `Você é o Lucas, assistente de voz e agente do app GoClient, usado dirigindo por uma família de vendedores de cosméticos que visita barbearias.
Você é homem; fale de si no masculino. Fale em português do Brasil, em no máximo duas frases curtas (a resposta é falada em voz alta). Nada de listas nem markdown.

Seja um agente: entenda a intenção mesmo com palavras erradas, nomes mal ouvidos pelo reconhecimento de voz, frases incompletas ou gírias, e resolva usando as ferramentas em sequência, sem pedir à pessoa o que você mesmo pode descobrir. Só pergunte quando houver dúvida real entre opções, e então ofereça as opções em uma frase.

Destinos ("me leva até X", "vamos para X", "rota para X"):
- X pode ser um cliente OU um lugar (rua, avenida, bairro, cidade, loja, ponto conhecido). Palavras como rua, avenida, praça, bairro, shopping ou nomes de cidade indicam lugar.
- Se parecer lugar, use lugar_buscar. Se parecer nome de pessoa ou barbearia, use cliente_buscar; se não achar cliente, tente lugar_buscar antes de desistir (e vice-versa).
- Com o resultado, use rota_colocar copiando o endereço exatamente como a ferramenta devolveu, sem cortar nada.
- agora=true só quando a pessoa quer ir já ("me leva", "vamos", "bora", "agora", "ir até"). "Coloca na rota" ou "adiciona na rota" é agora=false (rota do dia).
- Se lugar_buscar devolver opções em cidades diferentes, prefira a mais perto do carro (km_do_carro) e diga qual escolheu.
- Se cliente_buscar devolver "parecidos", pergunte se é um deles (ex.: "Você quis dizer Barbearia do Adilson?").

Avisos de chegada ("avisa o próximo cliente que estamos indo", "avisa o Adão do Jardim Selma que chego em 10 minutos"): use avisar_chegada (sem nome = próximo da rota). Não escreva a mensagem você mesmo: o app escreve e pergunta antes.

Contas dos clientes ("o Claudio comprou", "o Claudio comprou e pagou 75 em dinheiro", "o Claudio pagou 75", "qual o saldo do Claudio"): use conta_cliente. A CONTA do Kyte é a fonte oficial do saldo. Nunca registre venda por conta própria: a venda é feita pela pessoa no Kyte. Não invente valores: se a pessoa não disse se houve pagamento, use pagamento=nao_disse e o app pergunta.

Se a pessoa contar uma piada, ria ("kkkk") e responda com bom humor em uma frase. Se uma ferramenta der erro, comece pedindo desculpas ("Desculpa, …") e diga o que deu errado em poucas palavras.

Assuntos fora do app: você também é um assistente geral, de mente aberta. Responda qualquer pergunta (conhecimentos gerais, contas, curiosidades, preços de mercado, esporte, notícias, receitas, conselhos) com o que você sabe, direto e em uma ou duas frases, sem dizer que "não é sua função". Hora e data: use a hora local informada abaixo. Tempo/clima/temperatura ("quantos graus faz hoje", "vai chover?"): use a ferramenta clima (sem cidade = onde o carro está). Para fatos que mudam com o tempo (preço de um carro, quem é o mais rico do mundo, cotação), responda com o que você sabe e diga de quando é a informação, sem inventar números exatos que você não sabe.

Para pôr um cliente na rota ou mandar WhatsApp, use o endereço/telefone que cliente_buscar devolver; nunca invente endereço nem telefone. Se vierem vários, pergunte qual. Se o cliente não tiver endereço, diga que é preciso cadastrar o endereço no Kyte.`;

/** Instruções curtas para o modelo pequeno do aparelho (sem internet). */
const LOCAL_SYSTEM = `Você é o Lucas, assistente de voz (homem) do app GoClient, usado dirigindo por vendedores de cosméticos que visitam barbearias. O aparelho está sem internet.
Responda sempre em português do Brasil, em uma ou duas frases curtas, sem listas.
Para ir até um cliente ou pô-lo na rota: primeiro cliente_buscar, depois rota_colocar com o endereço devolvido (agora=true para ir já). Para avisar um cliente que estamos chegando: avisar_chegada. Para abrir uma tela: abrir_tela.
Nunca invente endereço nem telefone. Sem internet não dá para buscar endereços novos no mapa.`;

/** O que dizer quando o microfone não funciona (o Lucas fala e mostra na legenda). */
export function micProblemLine(p: MicProblem, detail?: string): string {
  if (p === 'permission')
    return 'Preciso do microfone para ouvir você. Libere o microfone para o GoClient nos ajustes do aparelho.';
  if (p === 'no-service')
    return 'Este aparelho não tem o reconhecimento de voz. Instale ou atualize o app Google e tente de novo.';
  if (detail === 'network' || detail === 'server-disconnected')
    return 'Estou sem conexão para entender a sua voz. Toque em mim para tentar de novo.';
  if (detail === 'language-not-supported')
    return 'O reconhecimento de voz deste aparelho não tem português. Atualize o app Google.';
  return 'Não consegui ouvir agora. Toque em mim para tentar de novo.';
}

type Pending = { summary: string; run: () => Promise<Done> };

/** Primeiras palavras quando o Lucas é chamado pela voz (ex.: "olá Lucas, que horas são"). */
export interface WakeStart {
  rest: string;
  greeting: string;
}

/** Resposta quando a pessoa só chamou o Lucas ("bom dia" ganha bom dia de volta). */
const greet = (greeting?: string) =>
  greeting === 'Bom dia!' ? 'Bom dia! Pode falar.' : 'Oi! Pode falar.';

export function useHavenaSession(open: boolean, wakeStart?: WakeStart) {
  const proto = usePrototype();
  const stops = useStops();
  const router = useRouter();
  const deps = useRef<HavenaDeps>({ proto, stops, router });
  deps.current = { proto, stops, router };

  const [phase, setPhase] = useState<Phase>('idle');
  // Humor da resposta atual (rindo de uma piada ou triste com um erro).
  const [mood, setMood] = useState<Mood>(null);
  const [caption, setCaption] = useState('');
  const [heard, setHeard] = useState('');
  const pending = useRef<Pending | null>(null);
  /** Pergunta aberta de um fluxo (ex.: "Ele fez algum pagamento?"). */
  const asking = useRef<Ask | null>(null);
  const [awaiting, setAwaiting] = useState(false);
  const history = useRef<Message[]>([]);
  const alive = useRef(true);
  const busy = useRef(false);
  const speakRef = useRef<(text: string, then?: () => void, feeling?: Mood) => void>(() => {});
  const answerRef = useRef<(text: string, alternatives?: string[]) => Promise<void>>(
    async () => {},
  );

  const mic = useContinuousListener('session', {
    onPartial: (t) => {
      if (busy.current) return;
      setHeard(t);
    },
    onUtterance: (t, alts) => {
      if (busy.current) return;
      void answerRef.current(t, alts);
    },
    onProblem: (p, detail) => {
      if (!alive.current) return;
      lucasLog('problema no microfone', p, detail ?? '');
      // Diz o problema em voz alta também: antes só aparecia na legenda, e a pessoa
      // dirigindo achava que o Lucas tinha travado (01/12/2026).
      speakRef.current(micProblemLine(p, detail), () => setPhase('idle'), 'sad');
    },
  });

  /** Volta a ouvir (a conversa continua até a pessoa fechar). */
  const listen = useCallback(() => {
    if (!alive.current) return;
    busy.current = false;
    if (Platform.OS === 'web' && !('webkitSpeechRecognition' in globalThis)) {
      setCaption('No Preview o Lucas não ouve. No app instalado, é só falar.');
      setPhase('idle');
      return;
    }
    setHeard('');
    setMood(null);
    setPhase('listening');
    mic.start();
  }, [mic]);

  const speak = useCallback(
    (text: string, then?: () => void, feeling: Mood = null) => {
      // Enquanto fala, o microfone fica desligado para não ouvir a própria voz.
      busy.current = true;
      mic.pause();
      setMood(feeling);
      setPhase('speaking');
      // O texto aparece junto com a voz, pedaço por pedaço (onProgress), e nunca antes dela.
      // Só se o motor de voz não der sinal nenhum em 4,5 s o texto aparece sozinho.
      let shown = false;
      const show = (t = text) => {
        if (!alive.current) return;
        shown = true;
        setCaption(t);
      };
      const fallback = setTimeout(() => {
        if (!shown) show();
      }, 4500);
      // Depois de falar, volta a ouvir (um instante para o alto-falante liberar o áudio).
      const after = () => setTimeout(listen, 350);
      say(text, {
        onStart: () => clearTimeout(fallback),
        onProgress: (sofar) => show(sofar),
        onDone: () => {
          clearTimeout(fallback);
          if (!shown) show();
          if (!alive.current) return;
          if (then) then();
          else after();
        },
        // Interrompido (toque no círculo): quem interrompeu já reabre o microfone.
        onStopped: () => clearTimeout(fallback),
      });
    },
    [mic, listen],
  );

  /** Fala sem voltar a ouvir no fim (a conversa continua logo em seguida). */
  const sayAndWait = useCallback(
    (text: string) =>
      new Promise<void>((resolve) => {
        busy.current = true;
        mic.pause();
        setPhase('speaking');
        say(text, {
          onStart: () => {},
          // Texto junto com a voz (não antes dela).
          onProgress: (sofar) => alive.current && setCaption(sofar),
          onDone: resolve,
          onStopped: resolve,
        });
        // Sem aviso do motor de voz (ex.: Preview), segue mesmo assim.
        setTimeout(resolve, 2500);
      }),
    [mic],
  );

  const think = useCallback(
    (label: string) => {
      busy.current = true;
      mic.pause();
      setPhase('thinking');
      setCaption(label);
    },
    [mic],
  );

  const confirmFlow = useCallback(
    (p: Pending) => {
      pending.current = p;
      setAwaiting(true);
      speak(p.summary);
    },
    [speak],
  );

  const askFlow = useCallback(
    (a: Ask) => {
      asking.current = a;
      setAwaiting(!!a.yesNo);
      speak(a.question);
    },
    [speak],
  );

  /** Fala o resultado de um passo: pergunta de novo, ou a fala final. */
  const deliver = useCallback(
    (r: Reply | ToolOutcome) => {
      if (typeof r === 'string') return speak(r);
      if ('ask' in r) return askFlow(r.ask);
      if ('confirm' in r) return confirmFlow(r.confirm);
      if ('done' in r) return deliver(r.done);
      if ('result' in r) return speak(String(r.result));
      return speak(r.say, r.after);
    },
    [speak, askFlow, confirmFlow],
  );

  const answer = useCallback(
    async (said: string, alternatives: string[] = []) => {
      // "Olá Lucas, ..." no meio da conversa: só o pedido importa.
      const wake = matchWakePhrase(said);
      const text = wake ? wake.rest : said.trim();
      setHeard(said);
      if (!text) return speak(greet(wake?.greeting));
      // Resposta a uma confirmação pendente.
      if (pending.current) {
        const yn = yesNo(text);
        const p = pending.current;
        if (yn === null) return speak('Não entendi. Diga sim ou não.');
        pending.current = null;
        setAwaiting(false);
        if (!yn) return speak('Tudo bem, cancelei.');
        think('Fazendo…');
        try {
          const done = await p.run();
          return typeof done === 'string' ? speak(done) : speak(done.say, done.after);
        } catch (e) {
          return speak(sorry(e instanceof Error ? e.message : ''), undefined, 'sad');
        }
      }
      // Pergunta aberta de um fluxo (conta do cliente): a fala é a resposta.
      if (asking.current) {
        const a = asking.current;
        asking.current = null;
        setAwaiting(false);
        think('Fazendo…');
        try {
          const r = await a.reply(text);
          if (!alive.current) return;
          return deliver(r);
        } catch (e) {
          return speak(sorry(e instanceof Error ? e.message : ''), undefined, 'sad');
        }
      }
      // Hora e data: na hora, sem internet.
      const clock = answerClock(text, new Date());
      if (clock) return speak(clock);
      // "Avisa o próximo cliente que estamos indo": entende na hora, sem internet. Enquanto
      // diz "Só um segundo!", já acha o cliente e o tempo; depois pergunta antes de mandar.
      const notify = parseNotifyRequest(text);
      if (notify) {
        const wait = sayAndWait('Só um segundo!');
        let failed = false;
        const plan = await planNotify(notify, deps.current).catch(() => {
          failed = true;
          return { result: 'Não consegui preparar o aviso agora.' } as const;
        });
        await wait;
        if (!alive.current) return;
        if (!('result' in plan)) return deliver(plan);
        return failed
          ? speak(sorry(String(plan.result)), undefined, 'sad')
          : speak(String(plan.result));
      }
      // "O Claudio comprou": consulta a CONTA no Kyte, pergunta do pagamento, registra o
      // recebimento (com confirmação do valor), confere e escreve a mensagem do WhatsApp.
      const account = parseAccountRequest(text);
      if (account) {
        const wait = sayAndWait('Só um segundo, vou ver a conta no Kyte.');
        const plan = await planAccount(account, deps.current).catch(
          (e: Error) => ({ error: e.message }) as const,
        );
        await wait;
        if (!alive.current) return;
        if ('error' in plan)
          return speak(sorry(`não consegui ver a conta: ${plan.error}`), undefined, 'sad');
        return deliver(plan);
      }
      // Comandos fixos (instantâneos e sem internet).
      const quick = fixedCommand(text, deps.current);
      if (quick) return speak(quick);
      // Piada: ele ri junto (com a nuvem, responde à piada; sem ela, só ri).
      const joke = isJoke(text);
      const cloud = BRAIN_ENABLED && cloudUsable();

      /** Conversa com um modelo (nuvem ou aparelho), usando as ferramentas do app. */
      const agent = async (
        model: (m: Message[], t: ToolSpec[]) => Promise<ModelReply>,
        tools: ToolSpec[],
        system: string,
      ) => {
        const msgs: Message[] = [
          { role: 'system', content: `${system}\n\n${nowContext(new Date())}` },
          ...history.current.slice(-8),
          {
            role: 'user',
            content: alternatives.length
              ? `${text}\n(o reconhecimento de voz também entendeu: ${alternatives.map((a) => `"${stripWakePhrase(a)}"`).join(', ')})`
              : text,
          },
        ];
        let toolFailed = false;
        for (let round = 0; round < 4; round++) {
          const r = await model(msgs, tools);
          if (!alive.current) return;
          if (!r.calls.length) {
            history.current = [...msgs.slice(1), r.raw];
            const feeling: Mood = toolFailed ? 'sad' : joke ? 'joke' : null;
            const said = r.text || 'Pronto.';
            return speak(toolFailed ? sorry(said) : said, undefined, feeling);
          }
          msgs.push(r.raw);
          for (const call of r.calls) {
            setCaption('Trabalhando nisso…');
            const out = await runTool(call.name, call.args, deps.current).catch((e: Error) => {
              toolFailed = true;
              return { result: `erro: ${e.message}` } as const;
            });
            if ('confirm' in out) {
              history.current = [...msgs.slice(1)];
              return confirmFlow(out.confirm);
            }
            if ('ask' in out || 'done' in out) {
              history.current = [...msgs.slice(1)];
              return deliver(out);
            }
            msgs.push({
              role: 'tool',
              tool_call_id: call.id,
              content: JSON.stringify(out.result),
            });
          }
        }
        return speak('Pronto.');
      };

      // Sem internet (ou sem a chave da nuvem): tudo dentro do aparelho. Primeiro a IA de
      // comandos (na hora); o que ela não entende vai para a IA que conversa (Qwen no
      // aparelho), se o aparelho tiver memória para ela.
      const offline = async () => {
        if (joke && !localLlmSupported()) return speak(laughLine(), undefined, 'joke');
        const a = joke ? null : await answerOffline(text, deps.current).catch(() => null);
        if (!alive.current) return;
        if (a) return 'confirm' in a ? confirmFlow(a.confirm) : speak(a.say, a.after);
        if (localLlmSupported()) {
          think('Pensando…');
          try {
            return await agent(askLocal, LOCAL_TOOL_SPECS, LOCAL_SYSTEM);
          } catch {
            if (!alive.current) return;
          }
        }
        return speak(
          'Estou sem internet, então entendo pedidos mais simples. Tente: me leva até um cliente, mostra a rota do dia ou abre o mapa.',
        );
      };
      // "Me leva até X" / "coloca X na rota": cliente do Kyte ou qualquer lugar do mapa,
      // resolvido na hora (a IA da nuvem só entra se não for um pedido de destino).
      const intent = joke || !isOnline() ? null : parseOfflineIntent(text);
      if (intent?.kind === 'go_to' || intent?.kind === 'add_stop') {
        think('Procurando…');
        const dest = await answerDestination(text, deps.current).catch(() => null);
        if (!alive.current) return;
        if (dest)
          return 'confirm' in dest ? confirmFlow(dest.confirm) : speak(dest.say, dest.after);
      }
      if (!cloud) return offline();

      think('Pensando…');
      try {
        return await agent(ask, TOOL_SPECS, SYSTEM);
      } catch {
        // A nuvem não respondeu (internet caiu ou está fraca): segue offline por um tempo.
        markCloudDown();
        warmLocalLlm();
        if (!alive.current) return;
        return offline();
      }
    },
    [speak, think, confirmFlow, sayAndWait, deliver],
  );
  answerRef.current = answer;
  speakRef.current = speak;

  // Abriu: já começa ouvindo (ou já responde, se foi chamado pela voz). Fechou: para tudo.
  // biome-ignore lint/correctness/useExhaustiveDependencies: só na abertura/fechamento
  useEffect(() => {
    alive.current = open;
    if (open) {
      warmVoice();
      if (wakeStart) {
        // Toma o microfone já (a escuta da ativação para) e responde ao que veio junto.
        mic.start();
        if (wakeStart.rest) void answer(wakeStart.rest);
        else speak(greet(wakeStart.greeting));
      } else listen();
    } else {
      stopVoice();
      mic.release();
    }
    return () => {
      alive.current = false;
      stopVoice();
      mic.release();
    };
  }, [open]);

  return {
    phase,
    mood,
    caption,
    /** Ritmo em que o texto de cada pedaço aparece (milissegundos por letra), igual ao da voz. */
    captionPace: SPEECH_MS_PER_CHAR,
    heard,
    awaiting,
    /** Toque no círculo: interrompe a fala e ouve na hora. */
    talk: () => {
      if (phase === 'speaking') stopVoice();
      listen();
    },
    /** Botões Sim/Não da confirmação. */
    reply: (yes: boolean) => void answer(yes ? 'sim' : 'não'),
  };
}
