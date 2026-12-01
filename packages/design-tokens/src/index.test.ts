import { describe, expect, it } from 'vitest';
import { automotive, colors, lightColors, mobile, toCssVariables, typography } from './index';

describe('design tokens', () => {
  it('gera variáveis CSS a partir dos tokens', () => {
    const css = toCssVariables();
    expect(css).toContain('--gc-color-accent: #0A84FF;');
    expect(css).toContain('--gc-color-text-secondary: #98989F;');
    expect(css).toContain('--gc-space-4: 16px;');
  });

  it('segue a escala do iOS e tem as mesmas cores nos dois modos', () => {
    expect(typography.body.fontSize).toBe(17);
    expect(typography.largeTitle.fontSize).toBe(34);
    expect(Object.keys(lightColors).sort()).toEqual(Object.keys(colors).sort());
  });

  it('Automotive usa alvos de toque e texto maiores que o Mobile', () => {
    expect(automotive.minTouchTarget).toBeGreaterThan(mobile.minTouchTarget);
    expect(automotive.typography.body.fontSize).toBeGreaterThan(typography.body.fontSize);
  });
});
