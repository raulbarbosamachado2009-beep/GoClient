import { WHATSAPP_WEB_URL } from '@goclient/core';
import { ExpoSpeechRecognitionModule } from 'expo-speech-recognition';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { guardNavigation, isTrustedUrl } from '../auth/webview-guard';
import { mic } from '../havena/mic';
import { DESKTOP_USER_AGENT } from '../kyte/config';
import { perfRecord } from '../perf';
import { Spinner } from '../ui/spinner';
import { WHATSAPP_MIC_SCRIPT, WHATSAPP_SCRIPT, type WhatsAppMessage } from './bridge';
import { WHATSAPP_LIVE_SCRIPT } from './live/script';
import { handleLiveMessage, resetLive, setLiveInjector } from './live/store';

/**
 * WhatsApp Web dentro do GoClient (Android: WebView do sistema), como o Kyte. A pessoa usa o
 * WhatsApp normalmente; o primeiro acesso é pelo QR code (ou código do número), lido no
 * celular dono do número em Aparelhos conectados. Cookies e dados ficam salvos no aparelho,
 * então o vínculo continua valendo. O WhatsApp só mostra a versão web a navegadores de
 * computador, por isso a janela se apresenta como Chrome de desktop.
 *
 * Áudio (mensagem de voz): o Android só deixa a página gravar se o app tiver RECORD_AUDIO e
 * MODIFY_AUDIO_SETTINGS (plugin `with-webview-mic`); o pedido de microfone da página vira o
 * pop-up do sistema na primeira vez (react-native-webview). Enquanto a página grava, a escuta
 * do Lucas fica desligada (`mic`, usuário `web`), senão os dois disputam o microfone.
 *
 * `url` troca a página (ex.: a conversa com a mensagem pronta, `/send?phone=…&text=…`).
 */
export function WhatsAppWindow({
  url,
  watchSend,
  onMessage,
  hidden,
}: {
  url: string | null;
  /**
   * Janela escondida: o GoClient mostra as próprias telas (conversas reais lidas daqui) e a
   * página só trabalha por trás. Ela continua do tamanho da área para o WhatsApp Web
   * montar a lista e as mensagens como de costume.
   */
  hidden?: boolean;
  /** Conversa aberta pelo Lucas: avisa quando a mensagem sair. */
  watchSend: boolean;
  onMessage: (m: WhatsAppMessage) => void;
}) {
  const web = useRef<ComponentRef<typeof WebView>>(null);
  // Se o Android fechar a janela (falta de memória), ela é montada de novo.
  const [gen, setGen] = useState(0);
  // Tempo até o WhatsApp Web abrir (para o Tempo de resposta, em Ajustes).
  const started = useRef(Date.now());
  const timed = useRef(false);
  // biome-ignore lint/correctness/useExhaustiveDependencies: recomeça o cronômetro a cada página
  useEffect(() => {
    started.current = Date.now();
    timed.current = false;
  }, [url, gen]);
  // Saiu do WhatsApp no meio de uma gravação: devolve o microfone ao Lucas.
  useEffect(() => () => mic.release('web'), []);
  // Telas do GoClient → ações na página (ver live/script.ts).
  useEffect(() => {
    setLiveInjector((js) => web.current?.injectJavaScript(js));
    return () => {
      setLiveInjector(null);
      resetLive();
    };
  }, []);
  useEffect(() => {
    if (watchSend)
      web.current?.injectJavaScript('window.__gcWatchSend && window.__gcWatchSend(); true;');
  }, [watchSend]);
  return (
    <WebView
      key={gen}
      ref={web}
      source={{ uri: url ?? WHATSAPP_WEB_URL }}
      onRenderProcessGone={() => {
        mic.release('web');
        resetLive();
        setGen((g) => g + 1);
      }}
      userAgent={DESKTOP_USER_AGENT}
      domStorageEnabled
      javaScriptEnabled
      // Sessão salva no aparelho (cookies, localStorage e IndexedDB, onde o WhatsApp Web guarda
      // o vínculo): o QR code só aparece na primeira vez ou se o vínculo cair.
      incognito={false}
      cacheEnabled
      sharedCookiesEnabled
      thirdPartyCookiesEnabled
      setSupportMultipleWindows={false}
      onShouldStartLoadWithRequest={guardNavigation('whatsapp')}
      // Áudios recebidos tocam ao toque, sem pedir mais nada.
      mediaPlaybackRequiresUserAction={false}
      // Microfone (gravar áudio) e câmera: o pedido da página passa pelo do sistema.
      mediaCapturePermissionGrantType="grant"
      injectedJavaScriptBeforeContentLoaded={WHATSAPP_MIC_SCRIPT}
      injectedJavaScript={WHATSAPP_SCRIPT + WHATSAPP_LIVE_SCRIPT}
      onLoadEnd={() => {
        if (watchSend)
          web.current?.injectJavaScript('window.__gcWatchSend && window.__gcWatchSend(); true;');
      }}
      onMessage={(e) => {
        if (!isTrustedUrl('whatsapp', e.nativeEvent.url)) return;
        try {
          const m = JSON.parse(e.nativeEvent.data) as WhatsAppMessage;
          if (handleLiveMessage(m)) return;
          if (m.type === 'wa-mic') {
            if (m.on) mic.claim('web');
            else mic.release('web');
            if (m.denied) void askMicrophone();
            return;
          }
          if (m.type === 'wa' && m.logged && !timed.current) {
            timed.current = true;
            perfRecord(
              url ? 'WhatsApp: abrir conversa do Lucas' : 'WhatsApp: conversas prontas',
              Date.now() - started.current,
            );
          }
          onMessage(m);
        } catch {
          // Mensagem que não é do GoClient: ignora.
        }
      }}
      startInLoadingState
      renderLoading={() => (
        <View style={styles.loading}>
          <Spinner />
        </View>
      )}
      style={[styles.web, hidden && styles.hidden]}
      containerStyle={hidden ? styles.hidden : undefined}
    />
  );
}

/**
 * O WhatsApp não conseguiu o microfone porque o Android não deixou: pede de novo (pop-up do
 * sistema) ou, se a pessoa marcou "não perguntar de novo", abre os ajustes do app.
 */
async function askMicrophone() {
  try {
    // O mesmo módulo que o Lucas usa para ouvir (RECORD_AUDIO no Android).
    const r = await ExpoSpeechRecognitionModule.requestMicrophonePermissionsAsync();
    if (!r.granted && !r.canAskAgain) await Linking.openSettings();
  } catch {
    // Sem como pedir agora: a pessoa pode permitir em Ajustes do aparelho.
  }
}

const styles = StyleSheet.create({
  web: { flex: 1, backgroundColor: '#FFFFFF' },
  hidden: { opacity: 0 },
  loading: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
});
