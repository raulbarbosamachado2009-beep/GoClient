/**
 * Módulos nativos que o expo-router traz como dependência opcional, mas que o app não usa
 * (nenhum código do pacote JS do app chega neles; conferido em 28/11/2026 com o mapa do
 * pacote Android). Ficam fora do APK para ele ficar menor e abrir mais rápido.
 * Se um dia o app usar animações do Reanimated ou gestos do Gesture Handler, tire daqui.
 */
const off = { platforms: { android: null, ios: null } };

module.exports = {
  dependencies: {
    'react-native-reanimated': off,
    'react-native-worklets': off,
    'react-native-gesture-handler': off,
  },
};
