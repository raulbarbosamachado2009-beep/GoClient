import qrcode from 'qrcode-generator';
import { useMemo } from 'react';
import Svg, { Path } from 'react-native-svg';

/** Código QR de verdade (lido por câmeras), desenhado em SVG. */
export function QrCode({
  value,
  size,
  color = '#000000',
}: {
  value: string;
  size: number;
  color?: string;
}) {
  const { d, n } = useMemo(() => {
    const qr = qrcode(0, 'M');
    qr.addData(value);
    qr.make();
    const count = qr.getModuleCount();
    let path = '';
    for (let r = 0; r < count; r++)
      for (let c = 0; c < count; c++) if (qr.isDark(r, c)) path += `M${c} ${r}h1v1h-1z`;
    return { d: path, n: count };
  }, [value]);
  return (
    <Svg width={size} height={size} viewBox={`-2 -2 ${n + 4} ${n + 4}`}>
      <Path d={d} fill={color} />
    </Svg>
  );
}
