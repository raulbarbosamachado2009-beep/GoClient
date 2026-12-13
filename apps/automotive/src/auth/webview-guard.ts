import { Linking } from 'react-native';

/**
 * Trava dos WebViews (Kyte e WhatsApp Web). Os dois guardam a sessão da conta e recebem scripts
 * nossos; WhatsApp ainda tem microfone e câmera liberados. Sem trava, um link dentro de uma
 * mensagem ou do Kyte poderia abrir uma página qualquer ali dentro, com acesso à sessão, ao
 * microfone e ao canal de mensagens do app. Por isso:
 * - só endereços da lista abrem no WebView; qualquer outro link vai para o navegador do celular;
 * - o app só confia em mensagens vindas de páginas da lista.
 */
type Kind = 'kyte' | 'whatsapp';

const HOSTS: Record<Kind, string[]> = {
  kyte: [
    'kyteapp.com',
    // Entrar com Google, Facebook ou Apple na tela de login do Kyte.
    'accounts.google.com',
    'www.facebook.com',
    'appleid.apple.com',
  ],
  whatsapp: ['whatsapp.com', 'whatsapp.net'],
};

function hostOf(url: string): { protocol: string; host: string } | null {
  const m = /^([a-z][a-z0-9+.-]*):\/\/(?:[^/?#@]*@)?([^/?#:]*)/i.exec(url.trim());
  if (!m?.[1] || m[2] == null) return null;
  return { protocol: m[1].toLowerCase(), host: m[2].toLowerCase() };
}

/** O endereço é de uma página em que o app confia (HTTPS e domínio da lista)? */
export function isTrustedUrl(kind: Kind, url: string | undefined): boolean {
  if (!url) return false;
  if (url === 'about:blank') return true;
  const u = hostOf(url);
  if (!u || u.protocol !== 'https') return false;
  return HOSTS[kind].some((d) => u.host === d || u.host.endsWith(`.${d}`));
}

/** `onShouldStartLoadWithRequest` do WebView: deixa passar só o que é de confiança. */
export function guardNavigation(kind: Kind) {
  return (req: { url: string }): boolean => {
    if (isTrustedUrl(kind, req.url)) return true;
    // Sub-recursos (blob:, data: usados pela própria página) não são navegação do usuário.
    if (/^(blob|data|about):/i.test(req.url)) return true;
    if (/^https?:\/\//i.test(req.url)) void Linking.openURL(req.url).catch(() => {});
    return false;
  };
}
