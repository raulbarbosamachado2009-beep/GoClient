import { describe, expect, it, vi } from 'vitest';

vi.mock('expo-secure-store', () => ({
  getItemAsync: vi.fn(async () => null),
  setItemAsync: vi.fn(async () => {}),
}));
vi.mock('react-native', () => ({ Platform: { OS: 'web' } }));

const { navAnnounces } = await import('./prefs');

describe('níveis de aviso da navegação', () => {
  it('desligado não fala nada, nem a chegada', () => {
    for (const p of ['far', 'near', 'now', 'arrive'] as const)
      expect(navAnnounces(0, p)).toBe(false);
  });
  it('cada nível acrescenta avisos', () => {
    expect(navAnnounces(1, 'arrive')).toBe(true);
    expect(navAnnounces(1, 'now')).toBe(false);
    expect(navAnnounces(2, 'now')).toBe(true);
    expect(navAnnounces(2, 'near')).toBe(false);
    expect(navAnnounces(3, 'near')).toBe(true);
    expect(navAnnounces(3, 'far')).toBe(false);
    expect(navAnnounces(4, 'far')).toBe(true);
  });
});
