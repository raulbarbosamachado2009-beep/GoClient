/** Nome do arquivo de um bloco na pasta `t/` do mapa sem internet. */
export const tileName = (z: number, x: number, y: number) => `${z}-${x}-${y}.pbf`;

function tileXY(lon: number, lat: number, z: number): [number, number] {
  const n = 2 ** z;
  const s = Math.sin((lat * Math.PI) / 180);
  const x = Math.floor(((lon + 180) / 360) * n);
  const y = Math.floor((0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n);
  return [Math.max(0, Math.min(n - 1, x)), Math.max(0, Math.min(n - 1, y))];
}

/**
 * Blocos (níveis 0 a `maxzoom`) do quadrado em volta de `center` ([lon, lat]) com `radiusKm`
 * para cada lado. Os níveis baixos vêm primeiro (o mapa de longe fica pronto logo).
 */
export function regionTiles(
  center: [number, number],
  radiusKm: number,
  maxzoom = 14,
): [number, number, number][] {
  const [lon, lat] = center;
  const dLat = radiusKm / 111.32;
  const dLon = radiusKm / (111.32 * Math.cos((lat * Math.PI) / 180));
  const out: [number, number, number][] = [];
  for (let z = 0; z <= maxzoom; z++) {
    const [x0, y0] = tileXY(lon - dLon, lat + dLat, z);
    const [x1, y1] = tileXY(lon + dLon, lat - dLat, z);
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) out.push([z, x, y]);
  }
  return out;
}
