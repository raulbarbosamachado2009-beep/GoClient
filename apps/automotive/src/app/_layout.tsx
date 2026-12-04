import { automotiveScale, ScaleProvider } from '@goclient/native';
import { useFonts } from 'expo-font';
import { NavigationBar } from 'expo-navigation-bar';
import { Stack, usePathname } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { Platform } from 'react-native';
import { fontAssets } from '../fonts';
import { useSystemInsets } from '../layout/form-factor';
import { MapWarmup } from '../map/live-map';
import { AutomotiveFrame } from '../preview/automotive-frame';
import { PrototypeProvider } from '../prototype/state';
import { ThemeProvider, useColors } from '../theme';

// Nenhuma barra de rolagem visível no app (pedido de 02/12/2026). No aparelho, cada lista
// desliga o indicador (showsVerticalScrollIndicator); na Web (Preview), este CSS.
if (Platform.OS === 'web' && typeof document !== 'undefined') {
  const css = document.createElement('style');
  css.textContent =
    '*{scrollbar-width:none!important;-ms-overflow-style:none}*::-webkit-scrollbar{display:none!important;width:0!important;height:0!important}';
  document.head.appendChild(css);
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts(fontAssets);
  return (
    <ScaleProvider scale={automotiveScale}>
      <ThemeProvider>
        <PrototypeProvider>
          <StatusBar hidden />
          <Frame>
            {fontsLoaded ? (
              <>
                <Routes />
                <MapWarmup />
              </>
            ) : null}
          </Frame>
        </PrototypeProvider>
      </ThemeProvider>
    </ScaleProvider>
  );
}

/**
 * O onboarding é sempre escuro: enquanto ele abre, o fundo já é preto (antes aparecia um
 * quadro cinza-claro por um instante, que dava a impressão de tela bugada, 02/12/2026).
 */
function useBackground() {
  const c = useColors();
  const path = usePathname();
  if (path === '/onboarding' || path.startsWith('/onboarding/login')) return c.background;
  return path === '/' || path.startsWith('/onboarding') ? '#000000' : c.background;
}

function Frame({ children }: { children: ReactNode }) {
  const c = useColors();
  const bg = useBackground();
  return (
    <>
      {/* Botões do Android no tom do app (escuro no tema escuro). */}
      <NavigationBar style={c.mode === 'dark' ? 'dark' : 'light'} />
      <AutomotiveFrame background={bg}>{children}</AutomotiveFrame>
    </>
  );
}

function Routes() {
  const c = useColors();
  const bg = useBackground();
  // Telas soltas (boas-vindas, permissões, login, diagnóstico): descem da câmera/entalhe.
  // O app principal cuida disso por conta própria (fundos até a borda).
  const top = useSystemInsets().top;
  // O login tem fundo próprio até a borda e desce da câmera por conta própria.
  const path = usePathname();
  const own = path === '/onboarding' || path.startsWith('/onboarding/login');
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        // A transição entre páginas é a do próprio app (ui/motion.tsx: usePageTransition);
        // a da pilha somaria outra por cima (ficava lenta).
        animation: 'none',
        // Sem gesto de deslizar para voltar: evita toques acidentais no carro.
        gestureEnabled: false,
        contentStyle: { backgroundColor: bg, paddingTop: own ? 0 : top },
      }}
    >
      <Stack.Screen name="(main)" options={{ contentStyle: { backgroundColor: c.background } }} />
    </Stack>
  );
}
