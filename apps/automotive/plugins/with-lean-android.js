/**
 * APK enxuto (pedido do usuário em 28/11/2026: app leve, ~35 MB, rodando liso numa
 * multimídia de 4 GB). Só mexe em como o APK é empacotado; nada muda no que o app faz.
 *
 * - R8 ligado (encolhe o código Java/Kotlin e tira o que nenhuma parte usa). Antes ficava
 *   desligado porque quebrava o WorkManager do react-native-maps, que saiu do app (nunca
 *   foi usado: o mapa é o MapLibre dentro da WebView).
 * - Recursos não usados saem (shrinkResources).
 * - Bibliotecas nativas (.so) compactadas dentro do APK: o arquivo fica bem menor; o
 *   Android descompacta uma vez ao instalar.
 */
const { withGradleProperties } = require('expo/config-plugins');

const PROPS = {
  'android.enableMinifyInReleaseBuilds': 'true',
  'android.enableShrinkResourcesInReleaseBuilds': 'true',
  'expo.useLegacyPackaging': 'true',
};

module.exports = function withLeanAndroid(config) {
  return withGradleProperties(config, (c) => {
    for (const [key, value] of Object.entries(PROPS)) {
      const item = c.modResults.find((p) => p.type === 'property' && p.key === key);
      if (item) item.value = value;
      else c.modResults.push({ type: 'property', key, value });
    }
    return c;
  });
};
