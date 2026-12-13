import { requireOptionalNativeModule } from 'expo';

/**
 * Recorte da tela (câmera) e dados do aparelho, só no Android. No Preview (web) e em
 * compilações sem o módulo, `DisplayCutout` é null e o app usa as medidas padrão.
 */
export interface CutoutRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface DisplayInfo {
  /** Recortes da tela, em dp (a câmera de furo ou entalhe). */
  rects: CutoutRect[];
  widthDp: number;
  manufacturer: string;
  brand: string;
  model: string;
  sdk: number;
}

interface DisplayCutoutModule {
  info(): DisplayInfo;
}

export const DisplayCutout = requireOptionalNativeModule<DisplayCutoutModule>('DisplayCutout');
