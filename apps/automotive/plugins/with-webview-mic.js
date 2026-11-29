/**
 * Áudio no WhatsApp Web (28/11/2026): a WebView do Android (Chromium) só grava o microfone
 * de uma página se o app tiver, além de RECORD_AUDIO, a permissão MODIFY_AUDIO_SETTINGS.
 * Sem ela a gravação falha ("não foi possível acessar o microfone") mesmo com o microfone
 * permitido. MODIFY_AUDIO_SETTINGS é "normal": não abre pop-up, vem junto com a instalação.
 */
const { AndroidConfig, withAndroidManifest } = require('expo/config-plugins');

const PERMISSIONS = ['android.permission.RECORD_AUDIO', 'android.permission.MODIFY_AUDIO_SETTINGS'];

module.exports = function withWebViewMic(config) {
  return withAndroidManifest(config, (c) => {
    AndroidConfig.Permissions.ensurePermissions(c.modResults, PERMISSIONS);
    return c;
  });
};
