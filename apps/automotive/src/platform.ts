import { Platform } from 'react-native';

/**
 * O app instalado no celular ou na multimídia (Android ou iPhone), em oposição à Prévia no
 * navegador. As funções que só dependem de "ser o app de verdade" (mapa, WebViews, arquivos)
 * usam isto, e não `Platform.OS === 'android'`, para valerem também no iPhone.
 */
export const IS_APP = Platform.OS === 'android' || Platform.OS === 'ios';
