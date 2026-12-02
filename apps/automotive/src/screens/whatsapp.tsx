import { usePathname } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppState, Image, Platform, StyleSheet, View } from 'react-native';
import { usePhone, useSystemInsets, useTabBarSpace } from '../layout/form-factor';
import { setBadge } from '../shell/badges';
import { concentric, layout, useColors } from '../theme';
import { AppIntro, type IntroFeature } from '../ui/app-intro';
import { Appear, Presence } from '../ui/motion';
import { Icon, Text, Touchable } from '../ui/primitives';
import { Spinner } from '../ui/spinner';
import { WA_GREEN, WhatsAppLogo } from '../whatsapp/brand';
import type { WhatsAppMessage } from '../whatsapp/bridge';
import { setLiveActive, setRawWhatsApp, useLive, useRawWhatsApp } from '../whatsapp/live/store';
import { WhatsAppSim } from '../whatsapp/sim/simulated';
import {
  currentDraft,
  type Draft,
  noteWhatsAppLinked,
  setDraft,
  subscribeDraft,
  whatsappLinked,
} from '../whatsapp/store';
import { WhatsAppWindow } from '../whatsapp/window';

const FEATURES: IntroFeature[] = [
  {
    icon: 'chatbubbles',
    title: 'Todas as conversas',
    text: 'O WhatsApp da equipe, completo, dentro do GoClient: conversas, áudios e fotos.',
  },
  {
    icon: 'mic',
    title: 'O Lucas avisa o cliente',
    text: 'Diga "Lucas, avisa o próximo cliente que estamos indo": ele escreve a mensagem com o tempo de chegada.',
  },
  {
    icon: 'shield-checkmark',
    title: 'Do jeito oficial',
    text: 'Você vincula com o QR code, como no computador. Nada sai sem o seu toque em enviar.',
  },
];

/**
 * Aba WhatsApp: o WhatsApp da equipe (número compartilhado) com as telas do próprio GoClient.
 * Por trás, escondido, roda o WhatsApp Web (como o Kyte): as conversas são lidas dele e cada
 * toque da pessoa (enviar, responder, reagir…) vira a ação correspondente lá (pedido do
 * usuário em 01/12/2026: no app instalado aparecia o WhatsApp Web cru). Antes do vínculo,
 * a tela de conectar mostra o QR code do WhatsApp Web no desenho do app. Quando o Lucas
 * prepara um aviso, a conversa abre com a mensagem escrita e uma faixa lembra de tocar em
 * enviar; ao sair a mensagem, o Lucas diz "Enviado!".
 */
export default function WhatsAppScreen() {
  // Preview: WhatsApp simulado, sem login, para refinar o design antes das funções reais.
  if (Platform.OS === 'web') return <WhatsAppSim />;
  return <RealWhatsApp />;
}

function RealWhatsApp() {
  const [open, setOpen] = useState(whatsappLinked);
  const [draft, setLocal] = useState<Draft | null>(currentDraft);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const live = useLive();
  const raw = useRawWhatsApp();
  const phone = usePhone();
  const insets = useSystemInsets();
  const tabSpace = useTabBarSpace();
  useEffect(() => subscribeDraft(setLocal), []);
  // Fora da aba WhatsApp (a tela continua aberta por trás) a página para de ler conversas:
  // só a bolinha de não lidas continua. Deixa o app leve nas outras abas.
  const focused = usePathname().startsWith('/whatsapp');
  const logged = live?.logged === true;
  // App em segundo plano: também para (não gasta bateria nem processador à toa).
  const [awake, setAwake] = useState(AppState.currentState === 'active');
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => setAwake(s === 'active'));
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (logged) setLiveActive(focused && awake);
  }, [focused, awake, logged]);
  // Um aviso do Lucas abre a conversa mesmo antes de passar pela apresentação.
  useEffect(() => {
    if (draft) setOpen(true);
  }, [draft]);
  // "Enviado" fica um instante na faixa e some.
  useEffect(() => {
    if (!sentTo) return;
    const t = setTimeout(() => setSentTo(null), 3200);
    return () => clearTimeout(t);
  }, [sentTo]);
  // Telas que não são as do WhatsApp (apresentação, conectar, página original) põem a margem
  // da câmera e da barra de abas (o WhatsApp do celular é tela cheia).
  // Na multimídia a página vai até o pé da tela; o conteúdo para acima do menu do rodapé.
  const pad = phone
    ? { paddingTop: insets.top, paddingBottom: tabSpace }
    : { paddingTop: layout.headerHeight, paddingBottom: tabSpace };

  if (!open)
    return (
      <View style={[{ flex: 1 }, pad]}>
        <AppIntro
          logo={(size) => <WhatsAppLogo size={size} />}
          title="WhatsApp no GoClient"
          lead="Use o WhatsApp da equipe aqui dentro, no celular e na multimídia."
          features={FEATURES}
          button="Conectar o WhatsApp"
          note="No celular dono do número: WhatsApp › Aparelhos conectados › Conectar um aparelho, e leia o QR code. Cada número aceita até 4 aparelhos."
          accent={WA_GREEN}
          onOpen={() => setOpen(true)}
        />
      </View>
    );

  const onMessage = (m: WhatsAppMessage) => {
    if (m.type === 'wa') {
      noteWhatsAppLinked(m.logged);
      return;
    }
    if (m.type === 'wa-unread') {
      setBadge('whatsapp', m.count);
      return;
    }
    const d = currentDraft();
    if (!d) return;
    setSentTo(d.to);
    setDraft(null);
    d.onSent?.();
  };

  const ready = live?.logged === true;
  // O desenho do GoClient por cima; a página original só aparece se a pessoa pedir.
  const ours = !raw && ready;
  const linking = !raw && !ready;
  return (
    <View style={{ flex: 1 }}>
      <View style={[StyleSheet.absoluteFill, raw && pad]} pointerEvents={raw ? 'auto' : 'none'}>
        <WhatsAppWindow
          url={draft?.url ?? null}
          watchSend={!!draft}
          onMessage={onMessage}
          hidden={!raw}
        />
      </View>
      {ours && <WhatsAppSim />}
      {linking && (
        <View style={[StyleSheet.absoluteFill, pad]}>
          <LinkScreen qr={live?.qr ?? ''} loading={live?.logged == null} />
        </View>
      )}
      {raw && <BackToGoClient top={(phone ? insets.top : layout.headerHeight) + 12} />}
      <Presence show={!!draft || !!sentTo} distance={-16} style={styles.bannerWrap}>
        <DraftBanner draft={draft} sentTo={sentTo} onClose={() => setDraft(null)} />
      </Presence>
    </View>
  );
}

/**
 * Conectar (antes do vínculo): o QR code do WhatsApp Web no desenho do GoClient, com os
 * passos no celular dono do número. Enquanto a página abre, só o indicador de carregando.
 */
function LinkScreen({ qr, loading }: { qr: string; loading: boolean }) {
  const c = useColors();
  const phone = usePhone();
  const size = phone ? 420 : 380;
  const steps = [
    'Abra o WhatsApp no celular dono do número.',
    'Toque em Mais opções (ou Configurações) › Aparelhos conectados.',
    'Toque em Conectar um aparelho e aponte o celular para este código.',
  ];
  return (
    <Appear distance={0} style={[styles.link, { backgroundColor: c.background }]}>
      <View style={[styles.linkBody, phone ? null : { flexDirection: 'row', gap: 72 }]}>
        <View style={{ gap: 28, maxWidth: 640, flexShrink: 1 }}>
          <WhatsAppLogo size={phone ? 96 : 112} />
          <Text variant="title">Conecte o WhatsApp da equipe</Text>
          {steps.map((t, i) => (
            <View key={t} style={{ flexDirection: 'row', gap: 18, alignItems: 'flex-start' }}>
              <View style={[styles.step, { backgroundColor: c.fill }]}>
                <Text variant="headline">{String(i + 1)}</Text>
              </View>
              <Text variant="body" tone="secondary" style={{ flex: 1 }}>
                {t}
              </Text>
            </View>
          ))}
          <Touchable
            accessibilityRole="button"
            accessibilityLabel="Abrir o WhatsApp Web original"
            onPress={() => setRawWhatsApp(true)}
            style={{ alignSelf: 'flex-start', paddingVertical: 8 }}
          >
            <Text variant="callout" style={{ color: WA_GREEN }}>
              Conectar com número de telefone
            </Text>
          </Touchable>
        </View>
        <View
          style={[
            styles.qr,
            { width: size + 48, height: size + 48, borderColor: c.material.border },
          ]}
        >
          {qr && !loading ? (
            <Image
              accessibilityLabel="QR code do WhatsApp"
              source={{ uri: qr }}
              style={{ width: size, height: size }}
              resizeMode="contain"
            />
          ) : (
            <Spinner />
          )}
        </View>
      </View>
    </Appear>
  );
}

/** Pílula sobre o WhatsApp Web original: volta às telas do GoClient. */
function BackToGoClient({ top }: { top: number }) {
  const c = useColors();
  return (
    <View pointerEvents="box-none" style={[styles.bannerWrap, { top }]}>
      <Touchable
        accessibilityRole="button"
        accessibilityLabel="Voltar ao WhatsApp do GoClient"
        onPress={() => setRawWhatsApp(false)}
        scaleTo={0.94}
        style={[
          styles.back,
          { backgroundColor: c.material.fallback, borderColor: c.material.border },
        ]}
      >
        <Icon name="chevron-back" size={30} color={c.text} />
        <Text variant="headline">Voltar ao GoClient</Text>
      </Touchable>
    </View>
  );
}

const BANNER_R = 32;
const BANNER_PAD = 10;

/** Faixa de vidro no topo: "Mensagem pronta para o Adão: toque em enviar". */
function DraftBanner({
  draft,
  sentTo,
  onClose,
}: {
  draft: Draft | null;
  sentTo: string | null;
  onClose: () => void;
}) {
  const c = useColors();
  const phone = usePhone();
  const sent = !draft && !!sentTo;
  const icon = phone ? 52 : 64;
  return (
    <View
      style={[
        styles.banner,
        {
          backgroundColor: c.material.fallback,
          borderColor: c.material.border,
          padding: BANNER_PAD,
          borderRadius: BANNER_R,
        },
      ]}
    >
      <View
        style={{
          width: icon,
          height: icon,
          borderRadius: concentric(BANNER_R, BANNER_PAD),
          backgroundColor: sent ? c.success : WA_GREEN,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon name={sent ? 'checkmark' : 'paper-plane'} size={icon * 0.5} color="#FFFFFF" />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="headline" numberOfLines={1} style={{ fontSize: phone ? 26 : 28 }}>
          {sent ? `Enviado para ${sentTo}` : `Mensagem pronta para ${draft?.to ?? ''}`}
        </Text>
        {!sent && (
          <Text
            variant="caption"
            tone="secondary"
            numberOfLines={1}
            style={{ fontSize: phone ? 21 : 23 }}
          >
            Confira e toque em enviar no WhatsApp.
          </Text>
        )}
      </View>
      {!sent && (
        <Touchable
          accessibilityRole="button"
          accessibilityLabel="Fechar aviso"
          onPress={onClose}
          scaleTo={0.9}
          style={{
            width: icon,
            height: icon,
            borderRadius: concentric(BANNER_R, BANNER_PAD),
            backgroundColor: c.fill,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name="close" size={icon * 0.46} color={c.textSecondary} />
        </Touchable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bannerWrap: { position: 'absolute', top: 16, left: 0, right: 0, alignItems: 'center' },
  link: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 48 },
  linkBody: { alignItems: 'center', gap: 48 },
  step: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  qr: {
    borderRadius: 40,
    borderWidth: 1,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  back: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 16,
    paddingRight: 28,
    height: 72,
    borderRadius: 36,
    borderWidth: StyleSheet.hairlineWidth,
    elevation: 10,
  },
  banner: {
    width: '92%',
    maxWidth: 900,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    borderWidth: StyleSheet.hairlineWidth,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
});
