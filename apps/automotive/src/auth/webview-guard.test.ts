import { describe, expect, it, vi } from 'vitest';

vi.mock('react-native', () => ({ Linking: { openURL: vi.fn(async () => {}) } }));
const { isTrustedUrl, guardNavigation } = await import('./webview-guard');

describe('trava dos WebViews', () => {
  it('Kyte e WhatsApp só abrem os próprios domínios, em HTTPS', () => {
    expect(isTrustedUrl('kyte', 'https://web.kyteapp.com/sell')).toBe(true);
    expect(isTrustedUrl('whatsapp', 'https://web.whatsapp.com/')).toBe(true);
    expect(isTrustedUrl('whatsapp', 'https://web.kyteapp.com/')).toBe(false);
    expect(isTrustedUrl('kyte', 'http://web.kyteapp.com/')).toBe(false);
  });
  it('não se deixa enganar por domínios parecidos ou por usuário@host', () => {
    expect(isTrustedUrl('kyte', 'https://kyteapp.com.evil.com/')).toBe(false);
    expect(isTrustedUrl('kyte', 'https://evilkyteapp.com/')).toBe(false);
    expect(isTrustedUrl('kyte', 'https://web.kyteapp.com@evil.com/')).toBe(false);
    expect(isTrustedUrl('whatsapp', 'https://web.whatsapp.com.evil.com/')).toBe(false);
    expect(isTrustedUrl('whatsapp', 'javascript:alert(1)')).toBe(false);
    expect(isTrustedUrl('whatsapp', undefined)).toBe(false);
  });
  it('bloqueia a navegação para fora e libera a de dentro', () => {
    const go = guardNavigation('whatsapp');
    expect(go({ url: 'https://web.whatsapp.com/' })).toBe(true);
    expect(go({ url: 'https://evil.example/phish' })).toBe(false);
  });
});
