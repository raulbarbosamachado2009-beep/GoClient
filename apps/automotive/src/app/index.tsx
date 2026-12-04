import { Redirect } from 'expo-router';
import { View } from 'react-native';
import { useSession } from '../auth/session';

/**
 * Tela inicial: com a conta já aberta, direto para o Mapa; já viu a apresentação, só o login;
 * primeira vez no aparelho, a apresentação (pedido de 03/12/2026: o onboarding aparece uma vez).
 */
export default function Index() {
  const s = useSession();
  if (!s.ready) return <View style={{ flex: 1, backgroundColor: '#000000' }} />;
  if (s.email) return <Redirect href="/mapa" />;
  return <Redirect href={s.onboarded ? '/onboarding/login' : '/onboarding'} />;
}
