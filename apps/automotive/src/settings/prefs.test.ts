import { describe, expect, it, vi } from 'vitest';

vi.mock('expo-secure-store', () => ({
  getItemAsync: vi.fn(async () => null),
  setItemAsync: vi.fn(async () => {}),
}));
vi.mock('react-native', () => ({ Platform: { OS: 'web' } }));

const { createPref, readingMs } = await import('./prefs');

describe('createPref', () => {
  it('guarda o valor e avisa quem acompanha', () => {
    const p = createPref('teste', true);
    const seen: boolean[] = [];
    const off = p.subscribe(() => seen.push(p.get()));
    p.set(false);
    p.set(false);
    p.set(true);
    off();
    p.set(false);
    expect(seen).toEqual([false, true]);
    expect(p.get()).toBe(false);
  });
});

describe('readingMs', () => {
  it('fica entre 1,2 s e 6 s', () => {
    expect(readingMs('Ok')).toBe(1200);
    expect(readingMs('x'.repeat(45))).toBe(3000);
    expect(readingMs('x'.repeat(500))).toBe(6000);
  });
});
