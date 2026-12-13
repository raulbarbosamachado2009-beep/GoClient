import { Platform } from 'react-native';

/**
 * Chaves das integrações, embutidas na compilação a partir de variáveis de ambiente
 * (ver app.config.js). Sem chave, cada integração fica em modo de demonstração.
 *
 * As variáveis precisam ser lidas exatamente como `process.env.EXPO_PUBLIC_…` para o
 * Expo conseguir substituí-las na compilação.
 */
/** Chave da NVIDIA (modelos de IA na nuvem para a Havena; plano gratuito). */
export const NVIDIA_API_KEY = process.env.EXPO_PUBLIC_NVIDIA_API_KEY ?? '';
/** Chave do OpenRouteService (rotas, endereços e ordem das paradas; plano gratuito). */
export const ORS_API_KEY = process.env.EXPO_PUBLIC_ORS_API_KEY ?? '';

/**
 * Normalmente as chaves **não** vão dentro do app (o APK é público e dá para extraí-las): o app
 * logado fala com o servidor (Supabase), que guarda a chave e repassa o pedido. Só as
 * compilações de teste (debug/**, nunca publicadas) ainda embutem a chave, porque não têm login.
 */
export const MAPS_VIA_SERVER = ORS_API_KEY.length === 0;
export const BRAIN_VIA_SERVER = NVIDIA_API_KEY.length === 0;

/** As integrações reais só existem no app instalado, Android ou iPhone (a Prévia é demonstração). */
const installed = Platform.OS === 'android' || Platform.OS === 'ios';
/** Mapa real: OpenFreeMap (desenho, sem chave) + OpenRouteService (rotas, pelo servidor). */
export const MAPS_ENABLED = installed;
/** A IA da Havena: pelo servidor no app Android (com login) ou com a chave embutida no teste. */
export const BRAIN_ENABLED = installed ? true : NVIDIA_API_KEY.length > 0;

/** Compilação do APK (Ajustes → Sobre); vazio fora do GitHub Actions. */
export const BUILD_NUMBER = process.env.EXPO_PUBLIC_BUILD_NUMBER ?? '';
export const BUILD_COMMIT = (process.env.EXPO_PUBLIC_BUILD_COMMIT ?? '').slice(0, 7);
