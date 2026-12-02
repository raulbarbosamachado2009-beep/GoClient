import { Slot, usePathname } from 'expo-router';
import { type ComponentRef, useCallback, useEffect, useMemo, useRef } from 'react';
import { Animated, Platform, StyleSheet, View, type ViewStyle } from 'react-native';
import { warmVoice } from '../../havena/voice';
import { WakeListener } from '../../havena/wake';
import { KyteAgentHost } from '../../kyte/agent';
import { pollKyteSales, restoreKyteCache } from '../../kyte/store';
import {
  SystemInsetsProvider,
  usePhone,
  useSystemInsets,
  useTabBarSpace,
} from '../../layout/form-factor';
import { OfflineEngineHost } from '../../map/offline/engine-host';
import { StopsProvider } from '../../map/stops';
import { usePrototype } from '../../prototype/state';
import { setBadge, setCurrentApp } from '../../shell/badges';
import { Dock } from '../../shell/dock';
import { DynamicIsland } from '../../shell/dynamic-island';
import { isKept, KeptScreens, type KeptSection } from '../../shell/kept-screens';
import { MessageBanner } from '../../shell/message-banner';
import { PageBackdrop } from '../../shell/page-backdrop';

import { TabBar } from '../../shell/tab-bar';
import { layout, useColors } from '../../theme';
import { BlurArea, BlurTargetProvider } from '../../ui/blur-target';
import { ScreenTransition, usePageTransition } from '../../ui/motion';
import { PortalHost } from '../../ui/portal';
import { simulateIncoming } from '../../whatsapp/notify';
import { useLiveCall } from '../../whatsapp/sim/call';
import { CALL_BAR_H, CallBar, CallScreen } from '../../whatsapp/sim/call-layer';
import { CHATS } from '../../whatsapp/sim/data';

/**
 * Estrutura das telas principais. Multimídia (ou celular deitado): ilha dinâmica colada no
 * cabeçalho + conteúdo + menu no rodapé (desde 02/12/2026; antes, barra lateral). Celular em pé: conteúdo + barra de abas embaixo. As rotas são as mesmas, então
 * girar o celular mantém a tela aberta.
 */
export default function MainLayout() {
  const c = useColors();
  const { overlay } = usePrototype();
  const pathname = usePathname();
  // A transição acontece por seção (subpáginas trocam o conteúdo sem refazê-la).
  const section = pathname.split('/')[1] ?? '';
  // Áreas de desfoque no Android (ver ui/blur-target.tsx): a barra lateral desfoca o
  // conteúdo; janelas e o Lucas desfocam o conteúdo + a barra lateral.
  const content = useRef<ComponentRef<typeof View>>(null);
  const screen = useRef<ComponentRef<typeof View>>(null);
  const screenNode = useCallback(() => screen.current, []);
  const phone = usePhone();
  const outer = useSystemInsets();
  // Celular com ligação minimizada: a faixa da ligação fica no alto e todas as páginas
  // descem para ela caber (como no WhatsApp do iPhone).
  const call = useLiveCall();
  const callBar = phone && !!call?.minimized;
  const system = useMemo(
    () => (callBar ? { ...outer, top: outer.top + CALL_BAR_H } : outer),
    [callBar, outer],
  );
  const tabSpace = useTabBarSpace();
  // Margens de cada seção. O Mapa passa por baixo da barra (lateral ou de abas), que é
  // translúcida. No celular, o Kyte também vai até o rodapé, por trás da barra de abas
  // flutuante. O WhatsApp do celular também é tela cheia: passa por trás da barra de abas e
  // vai até a borda de cima, afastando só o próprio conteúdo (no app, as telas de conectar e
  // o WhatsApp Web original põem a própria margem: ver screens/whatsapp.tsx).
  const frame = (s: string): ViewStyle => {
    const underBar = s === 'mapa';
    const waFull = phone && s === 'whatsapp';
    // Ajustes (celular): a lista vai até o rodapé, passando por trás da barra de abas (01/12).
    const fullHeight = underBar || s === 'kyte' || waFull || (phone && s === 'configuracoes');
    // Multimídia: as outras páginas ficam numa moldura de cantos arredondados abaixo do
    // cabeçalho (ilha dinâmica) e vão até o pé da tela, por trás do menu do rodapé (pedido de
    // 02/12/2026): as listas rolam por baixo dele e terminam com folga para o último item
    // aparecer (`useTabBarSpace`). O WhatsApp, que tem a barra de escrever embaixo, para
    // acima do menu.
    if (!phone && !underBar)
      return {
        top: layout.headerHeight,
        bottom: 0,
        right: layout.gutter,
        left: layout.gutter,
        borderTopLeftRadius: layout.pageRadius,
        borderTopRightRadius: layout.pageRadius,
        overflow: 'hidden',
        borderWidth: 1,
        borderBottomWidth: 0,
        borderColor: c.material.border,
        backgroundColor: c.background,
        paddingBottom: s === 'whatsapp' ? layout.dockHeight : 0,
      };
    return {
      marginBottom: phone && !fullHeight ? tabSpace : 0,
      // Celular: o fundo vai até a borda de cima; o conteúdo desce da câmera/entalhe.
      // (O Mapa vai inteiro até a borda e afasta só os próprios controles.)
      paddingTop: phone && !underBar && s !== 'kyte' && !waFull ? system.top : 0,
    };
  };
  // Liga o motor de voz logo ao abrir o app: a primeira resposta do Lucas já sai na hora.
  useEffect(warmVoice, []);
  // Dados do Kyte já lidos antes (arquivo do aparelho): as telas do Kyte abrem com eles na hora.
  useEffect(() => {
    void restoreKyteCache();
  }, []);
  // Preview: o WhatsApp simulado começa com conversas não lidas (bolinha no menu).
  useEffect(() => {
    if (Platform.OS === 'web') setBadge('whatsapp', CHATS.filter((x) => x.unread).length);
  }, []);
  // Preview: uma mensagem "chega" alguns segundos depois de abrir, para mostrar o aviso do
  // WhatsApp descendo do topo (no app, os avisos vêm das conversas reais: live/store.ts).
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const t = setTimeout(simulateIncoming, 8000);
    return () => clearTimeout(t);
  }, []);
  // Bolinhas do menu: abrir um app limpa a dele.
  useEffect(() => setCurrentApp(section), [section]);
  // Vendas novas no Kyte (feitas por outra pessoa da equipe) acendem a bolinha do Kyte.
  useEffect(() => {
    const t = setInterval(pollKyteSales, 3 * 60_000);
    return () => clearInterval(t);
  }, []);
  // Fundo desfocado da multimídia: a moldura da página aberta (rota atual ou tela mantida).
  const slotNode = useRef<ComponentRef<typeof View>>(null);
  const keptNodes = useRef<Partial<Record<KeptSection, ComponentRef<typeof View> | null>>>({});
  const framed = !phone && section !== 'mapa';
  const page = usePageTransition();
  return (
    <StopsProvider>
      {/* Ao chegar do login, o painel entra em foco (mesma transição das páginas). */}
      <Animated.View style={[styles.root, { backgroundColor: c.background }, page.style]}>
        {/* Janela invisível do Kyte, usada pelo Lucas e pelo Início (só no app Android). */}
        <KyteAgentHost />
        {/* Motor do mapa sem internet (rota e busca), só enquanto há trabalho. */}
        <OfflineEngineHost />
        {/* Ativação por voz ("olá Lucas", "bom dia", "oh IA"…), com o Lucas fechado. */}
        <WakeListener />
        {framed && (
          <PageBackdrop
            page={section}
            target={() => (isKept(section) ? keptNodes.current[section] : slotNode.current) ?? null}
          />
        )}
        <SystemInsetsProvider value={system}>
          <BlurArea targetRef={screen} style={StyleSheet.absoluteFill}>
            {/* Área do conteúdo: ocupa a tela toda; cada camada (a rota atual e as telas
              mantidas) põe a própria margem, conforme a seção dela. */}
            <BlurArea targetRef={content} style={{ flex: 1 }}>
              {/* Dentro das telas não há área definida: cada tela define a sua (ex.: o Mapa). */}
              <BlurTargetProvider value={null}>
                <View
                  ref={slotNode}
                  collapsable={false}
                  style={[
                    StyleSheet.absoluteFill,
                    frame(section),
                    { zIndex: isKept(section) ? 0 : 2 },
                  ]}
                  pointerEvents="box-none"
                >
                  <ScreenTransition routeKey={section}>
                    <Slot />
                  </ScreenTransition>
                </View>
                {/* Mapa, Kyte e WhatsApp ficam abertos por trás: trocar de aba é instantâneo. */}
                <KeptScreens
                  section={section}
                  frame={frame}
                  nodeRef={(s, n) => {
                    keptNodes.current[s] = n;
                  }}
                />
              </BlurTargetProvider>
            </BlurArea>
            <BlurTargetProvider value={content}>{phone ? <TabBar /> : <Dock />}</BlurTargetProvider>
          </BlurArea>
        </SystemInsetsProvider>
        {/* Ligação do WhatsApp minimizada: faixa no alto (celular). Na multimídia a ligação
            fica na ilha dinâmica. */}
        {phone && <CallBar onWhatsApp={section === 'whatsapp'} />}
        {/* Celular: a ligação abre em tela cheia, por cima da barra de abas. */}
        {phone && <CallScreen />}
        {/* Folhas ("Enviar para"...): por cima das barras, com a tela toda escurecida. */}
        <PortalHost />
        {/* Mensagem nova do WhatsApp: no celular, aviso que desce do alto (desfoca a tela
            atrás); na multimídia, a ilha dinâmica do cabeçalho mostra o aviso. */}
        {phone ? <MessageBanner behind={screenNode} /> : <DynamicIsland />}
        {/* Lucas e janelas: sempre por cima de tudo (botões, cartões, barra de abas e barra
            lateral). No Android, a ordem de desenho vem da elevação: a barra de abas tem 50 e
            os cartões têm sombra, então esta camada precisa de elevação maior. collapsable
            impede o Android de "achatar" esta View (aí ela perdia o zIndex e o Lucas ficava
            atrás dos elementos da página, 01/12/2026). */}
        {overlay && (
          <BlurTargetProvider value={screen}>
            <View collapsable={false} style={[StyleSheet.absoluteFill, styles.overlay]}>
              {overlay}
            </View>
          </BlurTargetProvider>
        )}
      </Animated.View>
    </StopsProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  overlay: { zIndex: 1000, elevation: 1000 },
});
