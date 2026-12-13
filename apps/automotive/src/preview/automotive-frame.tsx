import { automotive } from '@goclient/design-tokens';
import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Platform, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DisplayCutout, type DisplayInfo } from '../../modules/display-cutout';
import { DeviceProvider, detectDevice, deviceFromCutout, mediumBottom } from '../layout/device';
import { FormFactorProvider, PHONE_WIDTH, SystemInsetsProvider } from '../layout/form-factor';
import { preventWebZoom } from './no-zoom';

const { width: BASE_W, height: BASE_H } = automotive.viewport;

/** Escala aplicada à moldura (1 = tamanho de referência). Gestos usam para compensar. */
const FrameScaleContext = createContext(1);
/**
 * Altura mínima (dp) da área de baixo que indica a barra de 3 botões do Android (~48 dp);
 * a de gestos fica entre 16 e 24 dp.
 */
const NAV_BUTTONS_MIN = 36;

export const useFrameScale = () => useContext(FrameScaleContext);

/**
 * Em pé (celular), a referência é 720 de largura (ver layout/form-factor.tsx).
 *
 * O app é desenhado para uma tela de referência de 1600×900. Em qualquer aparelho (celular,
 * multimídia com outra densidade, navegador) ele é montado nesse tamanho e reduzido por igual
 * para caber na área útil. Se a tela for mais larga (celular) ou mais alta (tablet) que 16:9,
 * a área de desenho cresce nessa direção em vez de deixar barras pretas.
 */
export function AutomotiveFrame({
  children,
  background,
}: {
  children: ReactNode;
  background: string;
}) {
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const web = Platform.OS === 'web';

  // Tela inteira, de ponta a ponta (o Android desenha o app por baixo das barras do sistema).
  // Só fica de fora o que o app não pode cobrir:
  //  - barra de navegação de 3 botões (voltar/início/abas): o app termina acima dela;
  //  - laterais com entalhe ou botões (celular deitado), onde ficaria a barra lateral.
  // Com navegação por gestos o app vai até a borda de baixo; só os controles se afastam
  // da área do gesto (ver SystemInsets).
  const navButtons = !web && insets.bottom >= NAV_BUTTONS_MIN;
  const left = web ? 0 : insets.left;
  const right = web ? 0 : insets.right;
  const top = 0;
  const bottom = navButtons ? insets.bottom : 0;
  const availW = Math.max(1, window.width - left - right);
  const availH = Math.max(1, window.height - top - bottom);

  // Em pé (mais alta que larga) vira a versão de celular: 720 de largura de referência.
  const phone = availH > availW;
  // Nunca maior que o tamanho de referência; menor quando a tela é menor.
  const scale = phone
    ? Math.min(availW / PHONE_WIDTH, 1)
    : Math.min(availW / BASE_W, availH / BASE_H, 1);
  const width = availW / scale;
  // Navegador: sem zoom ao tocar num campo de texto (nem com dois toques).
  const scaleRef = useRef(scale);
  scaleRef.current = scale;
  useEffect(() => (web ? preventWebZoom(() => scaleRef.current) : undefined), [web]);
  const height = availH / scale;
  // O Android só entrega o recorte da tela depois que a janela existe: lê ao montar e de novo
  // logo em seguida (e quando a área de cima muda, ao girar).
  const [cutout, setCutout] = useState<DisplayInfo | null>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: a área de cima mudou (girou): lê de novo.
  useEffect(() => {
    const native = DisplayCutout;
    if (!native) return;
    const read = () => {
      try {
        setCutout(native.info());
      } catch {}
    };
    read();
    const t = setTimeout(read, 600);
    return () => clearTimeout(t);
  }, [insets.top]);
  // Aparelho (ilha, entalhe ou comum): ver layout/device.tsx. No navegador é simulado.
  const device = useMemo(() => {
    const search = web ? (globalThis as { location?: { search: string } }).location?.search : '';
    const param = search ? new URLSearchParams(search).get('aparelho') : null;
    // Android: mede a câmera de verdade (a ilha do app não pode ficar atrás dela).
    if (cutout) {
      const measured = deviceFromCutout(cutout.rects, cutout.widthDp, insets.top);
      if (measured) return measured;
    }
    return detectDevice(Platform.OS, insets.top, param);
  }, [web, insets.top, cutout]);
  const system = useMemo(
    () => ({
      // Em pé, o navegador simula a área de status do aparelho (a ilha fica nela).
      // Em pé, as páginas começam abaixo da ilha média (ver mediumBottom): na ilha de
      // verdade isso cabe na área de status; nos outros aparelhos a área de cima cresce.
      top: phone
        ? Math.max(
            web ? device.statusH : insets.top,
            device.kind === 'island' ? 0 : mediumBottom(device),
          ) / scale
        : web
          ? 0
          : insets.top / scale,
      bottom: web || navButtons ? 0 : insets.bottom / scale,
    }),
    [web, phone, device, navButtons, insets.top, insets.bottom, scale],
  );

  return (
    <View style={{ flex: 1, backgroundColor: web ? '#0B0B0C' : background, overflow: 'hidden' }}>
      <View
        testID="automotive-frame"
        style={
          web
            ? // Navegador: `zoom` em vez de `transform: scale`. Com a escala por transformação,
              // o Safari redesenha a tela inteira a cada quadro de qualquer animação (a aba do
              // Mapa caía para ~16 fps); com zoom, o conteúdo é desenhado já no tamanho final.
              ({
                position: 'absolute',
                width,
                height,
                left: 0,
                top: 0,
                zoom: scale,
                backgroundColor: background,
                overflow: 'hidden',
              } as object)
            : {
                position: 'absolute',
                width,
                height,
                // A escala do React Native é feita em torno do centro: posiciona para que o
                // centro da área de desenho caia no centro da área útil.
                left: left + (availW - width) / 2,
                top: top + (availH - height) / 2,
                backgroundColor: background,
                transform: [{ scale }],
                overflow: 'hidden',
              }
        }
      >
        <FormFactorProvider value={phone ? 'phone' : 'car'}>
          <DeviceProvider value={device}>
            <SystemInsetsProvider value={system}>
              <FrameScaleContext.Provider value={scale}>{children}</FrameScaleContext.Provider>
            </SystemInsetsProvider>
          </DeviceProvider>
        </FormFactorProvider>
      </View>
    </View>
  );
}
