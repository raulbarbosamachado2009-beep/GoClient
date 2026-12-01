import { describe, expect, it, vi } from 'vitest';

const abort = vi.fn();
vi.mock('expo-speech-recognition', () => ({ ExpoSpeechRecognitionModule: { abort } }));

const { mic } = await import('./mic');

describe('microfone compartilhado', () => {
  it('a gravação do WhatsApp tira o microfone do Lucas e devolve depois', () => {
    expect(mic.claim('wake')).toBe('same');
    expect(mic.claim('web')).toBe('switched');
    expect(abort).toHaveBeenCalledTimes(1);
    // Enquanto o WhatsApp grava, a ativação não reabre o microfone.
    expect(mic.claim('wake')).toBe('denied');
    mic.release('web');
    expect(mic.owner()).toBeNull();
    expect(mic.claim('wake')).toBe('same');
    mic.release('wake');
  });

  it('a conversa com o Lucas aberta também cede para a gravação', () => {
    mic.claim('session');
    expect(mic.claim('web')).toBe('switched');
    expect(mic.owner()).toBe('web');
    mic.release('web');
  });

  it('abrir o Lucas sempre pega o microfone, mesmo com a página do WhatsApp presa nele', () => {
    mic.claim('web');
    expect(mic.claim('session')).toBe('switched');
    expect(mic.owner()).toBe('session');
    // A página soltar depois não tira o microfone do Lucas.
    mic.release('web');
    expect(mic.owner()).toBe('session');
    mic.release('session');
  });

  it('a ativação volta a ouvir se a página não soltar o microfone por muito tempo', async () => {
    const { WEB_STALE_MS } = await import('./mic');
    const t0 = Date.now();
    mic.claim('web', t0);
    expect(mic.claim('wake', t0 + 60_000)).toBe('denied');
    expect(mic.claim('wake', t0 + WEB_STALE_MS + 1)).toBe('switched');
    mic.release('wake');
  });
});
