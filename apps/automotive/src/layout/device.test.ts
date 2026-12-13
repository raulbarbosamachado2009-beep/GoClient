import { describe, expect, it } from 'vitest';
import { deviceFromCutout } from './device';

const W = 393;
describe('deviceFromCutout', () => {
  it('câmera de furo no meio vira ilha no mesmo lugar, com vão do tamanho da câmera', () => {
    const d = deviceFromCutout([{ left: 186, top: 10, right: 207, bottom: 31 }], W, 32);
    expect(d?.kind).toBe('island');
    expect(d?.pillW).toBe(37);
    // A câmera fica no meio da altura da ilha.
    expect((d?.pillTop ?? 0) + (d?.pillH ?? 0) / 2).toBeGreaterThan(19);
  });
  it('câmera no canto não mexe na ilha flutuante', () => {
    expect(deviceFromCutout([{ left: 20, top: 8, right: 40, bottom: 28 }], W, 32)?.kind).toBe(
      'plain',
    );
  });
  it('entalhe largo vira entalhe', () => {
    expect(deviceFromCutout([{ left: 120, top: 0, right: 270, bottom: 30 }], W, 32)?.kind).toBe(
      'notch',
    );
  });
  it('sem recorte devolve null (usa o padrão)', () => {
    expect(deviceFromCutout([], W, 24)).toBeNull();
  });
});
